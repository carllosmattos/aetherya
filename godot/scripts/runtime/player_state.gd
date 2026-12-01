extends RefCounted
class_name PlayerState

var id: int
var name: String
## Escala alinhada ao ATQ das cartas (centenas/milhares). Regras de mesa usavam 20.
var nucleos: int = 2000
var energy_marker: int = 0
var energy_available: int = 0
var response_energy: int = 0

var deck: Array[CardInstance] = []
var hand: Array[CardInstance] = []
var reliquary: Array[CardInstance] = []
## Slots permitem null — Array tipado sem null; usamos Array genérico aqui.
var creatures: Array = [null, null, null]
var support: Array = [null, null]
var player_shields: Array[Shield] = []

var is_first_player: bool = false
var player_turn_count: int = 0
var summoned_creature_this_turn: bool = false
var mulligan_used: bool = false

func _init(p_id: int = 0, p_name: String = "") -> void:
	id = p_id
	name = p_name

func free_creature_slots() -> int:
	var n := 0
	for c in creatures:
		if c == null:
			n += 1
	return n

func free_support_slots() -> int:
	var n := 0
	for a in support:
		if a == null:
			n += 1
	return n

func first_free_creature_slot() -> int:
	for i in range(creatures.size()):
		if creatures[i] == null:
			return i
	return -1

func first_free_support_slot() -> int:
	for i in range(support.size()):
		if support[i] == null:
			return i
	return -1

func all_creatures() -> Array[CardInstance]:
	var out: Array[CardInstance] = []
	for c in creatures:
		if c != null:
			out.append(c as CardInstance)
	return out

func all_artifacts() -> Array[CardInstance]:
	var out: Array[CardInstance] = []
	for a in support:
		if a != null:
			out.append(a as CardInstance)
	return out

func try_spend_energy(cost: int) -> bool:
	if energy_available < cost:
		return false
	energy_available -= cost
	return true

func try_spend_response(cost: int) -> bool:
	if response_energy < cost:
		return false
	response_energy -= cost
	return true

func add_player_shield(amount: int, turns: int) -> void:
	player_shields.append(Shield.new(amount, turns, true))

func absorb_player_shields(damage: int) -> int:
	for s in player_shields:
		damage = s.absorb(damage)
		if damage <= 0:
			break
	var kept: Array[Shield] = []
	for s in player_shields:
		if s.amount > 0:
			kept.append(s)
	player_shields = kept
	return damage

func tick_player_shields() -> void:
	var keep: Array[Shield] = []
	for s in player_shields:
		s.turns_remaining -= 1
		if s.turns_remaining > 0 and s.amount > 0:
			keep.append(s)
	player_shields = keep

func player_shield_total() -> int:
	var t: int = 0
	for s in player_shields:
		t += s.amount
	return t

func remove_creature(card: CardInstance) -> bool:
	for i in range(creatures.size()):
		if creatures[i] == card:
			creatures[i] = null
			return true
	return false

func remove_support(card: CardInstance) -> bool:
	for i in range(support.size()):
		if support[i] == card:
			support[i] = null
			return true
	return false

func has_any_artifact() -> bool:
	for a in support:
		if a != null:
			return true
	return false
