extends RefCounted
class_name CardInstance

static var _next_id: int = 1

var instance_id: int
var def: CardDefinition
var controller: int

var base_atk: int = 0
var base_def: int = 0
var base_vel: int = 0
var current_def: int = 0

var temp_atk: int = 0
var temp_def: int = 0
var temp_vel: int = 0
var perm_atk: int = 0
var perm_def: int = 0
var perm_vel: int = 0

var summoned_this_turn: bool = false
var attacked_this_turn: bool = false
var intercepted_this_turn: bool = false
var evolved: bool = false
var fused: bool = false
var has_impeto: bool = false
var has_transbordo: bool = false
var next_attack_double: bool = false
var next_attack_transbordo: bool = false
var used_once_per_turn: bool = false
var turns_on_board: int = 0
var shields: Array[Shield] = []
var attacks_allowed_this_turn: int = 1
var attacks_done_this_turn: int = 0
var spell_immune_this_turn: bool = false
var fusion_buff_atk: int = 0
var fusion_buff_def: int = 0

func _init(p_def: CardDefinition = null, p_controller: int = 0) -> void:
	instance_id = _next_id
	_next_id += 1
	def = p_def
	controller = p_controller
	if def:
		base_atk = def.ataque
		base_def = def.defesa
		base_vel = def.velocidade
		current_def = def.defesa
		has_impeto = def.has_impeto_base()
		has_transbordo = def.has_transbordo_base()
		attacks_allowed_this_turn = 1
		attacks_done_this_turn = 0

static func reset_ids() -> void:
	_next_id = 1

func affinity_matches(match_state: MatchState) -> bool:
	return int(def.afinidade) == int(match_state.temporal_phase)

func get_attack(match_state: MatchState) -> int:
	var atk: int = base_atk + perm_atk + temp_atk + fusion_buff_atk
	if affinity_matches(match_state):
		if match_state.temporal_phase == AetheriaEnums.TemporalPhase.TARDE:
			atk += 100
		elif match_state.temporal_phase == AetheriaEnums.TemporalPhase.ECLIPSE:
			atk += 150
	atk += _artifact_atk_bonus(match_state)
	return maxi(0, atk)

func get_defense_max(match_state: MatchState) -> int:
	var d: int = base_def + perm_def + temp_def + fusion_buff_def
	if affinity_matches(match_state):
		if match_state.temporal_phase == AetheriaEnums.TemporalPhase.NOITE:
			d += 100
		elif match_state.temporal_phase == AetheriaEnums.TemporalPhase.ECLIPSE:
			d += 150
	d += _artifact_def_bonus(match_state)
	return maxi(0, d)

func refresh_impeto(match_state: MatchState) -> void:
	if def == null:
		return
	if def.has_conditional_impeto():
		var p: PlayerState = match_state.get_player(controller)
		has_impeto = def.evaluates_impeto(match_state, p)

func _artifact_def_bonus(match_state: MatchState) -> int:
	var bonus: int = 0
	var player: PlayerState = match_state.get_player(controller)
	var re := RegEx.new()
	re.compile("(?i)\\+(\\d+)\\s+DEF")
	for art: CardInstance in player.all_artifacts():
		var h: String = art.def.habilidade
		if h.findn("suas criaturas") < 0 and h.findn("Aliados") < 0 and h.findn("Enquanto") < 0:
			continue
		if h.findn("No Eclipse") >= 0 and match_state.temporal_phase != AetheriaEnums.TemporalPhase.ECLIPSE:
			continue
		var m: RegExMatch = re.search(h)
		if m:
			bonus += int(m.get_string(1))
	return bonus

func get_speed(match_state: MatchState) -> int:
	var v: int = base_vel + perm_vel + temp_vel
	if affinity_matches(match_state) and match_state.temporal_phase == AetheriaEnums.TemporalPhase.MANHA:
		v += 1
	return maxi(0, v)

func effects_uninterruptible(match_state: MatchState) -> bool:
	return affinity_matches(match_state) and match_state.temporal_phase == AetheriaEnums.TemporalPhase.ECLIPSE

func _artifact_atk_bonus(match_state: MatchState) -> int:
	var bonus: int = 0
	var player: PlayerState = match_state.get_player(controller)
	var re := RegEx.new()
	re.compile("(?i)\\+(\\d+)\\s+ATQ")
	for art: CardInstance in player.all_artifacts():
		if art.def.id == "guardiao_dos_ecos__cristal_primordial":
			bonus += 200
			continue
		var h: String = art.def.habilidade
		if h.findn("suas criaturas") < 0 and h.findn("Enquanto") < 0:
			continue
		if h.findn("No Eclipse") >= 0 and match_state.temporal_phase != AetheriaEnums.TemporalPhase.ECLIPSE:
			continue
		var m: RegExMatch = re.search(h)
		if m:
			bonus += int(m.get_string(1))
	return bonus

func can_attack_this_turn() -> bool:
	if attacks_done_this_turn >= attacks_allowed_this_turn:
		return false
	if attacked_this_turn and attacks_allowed_this_turn <= 1:
		return false
	if summoned_this_turn and not has_impeto:
		return false
	return true

func mark_attacked() -> void:
	attacks_done_this_turn += 1
	attacked_this_turn = attacks_done_this_turn >= attacks_allowed_this_turn

func reset_attack_flags() -> void:
	attacked_this_turn = false
	intercepted_this_turn = false
	attacks_done_this_turn = 0
	attacks_allowed_this_turn = 1
	spell_immune_this_turn = false
	used_once_per_turn = false

func add_shield(amount: int, turns: int) -> void:
	shields.append(Shield.new(amount, turns, false))

func absorb_with_shields(damage: int) -> int:
	for s in shields:
		damage = s.absorb(damage)
		if damage <= 0:
			break
	var kept: Array[Shield] = []
	for s in shields:
		if s.amount > 0:
			kept.append(s)
	shields = kept
	return damage

func total_shield() -> int:
	var t: int = 0
	for s in shields:
		t += s.amount
	return t

func tick_end_shields() -> void:
	var keep: Array[Shield] = []
	for s in shields:
		s.turns_remaining -= 1
		if s.turns_remaining > 0 and s.amount > 0:
			keep.append(s)
	shields = keep

func clear_temp() -> void:
	temp_atk = 0
	temp_def = 0
	temp_vel = 0

func short_label(match_state: MatchState) -> String:
	if def.tipo == AetheriaEnums.CardType.CRIATURA:
		var extra: String = ""
		if has_impeto:
			extra += " Í"
		if has_transbordo:
			extra += " T"
		if evolved:
			extra += " EV"
		if total_shield() > 0:
			extra += " S%d" % total_shield()
		return "%s [%d/%d/%d] E%d%s" % [def.nome, get_attack(match_state), current_def, get_speed(match_state), def.custo, extra]
	var r: String = " R" if def.is_response() else ""
	return "%s (%s) E%d%s" % [def.nome, _tipo_name(), def.custo, r]

func _tipo_name() -> String:
	match def.tipo:
		AetheriaEnums.CardType.ARTEFATO: return "Artefato"
		AetheriaEnums.CardType.FEITICO: return "Feitiço"
	return "Criatura"
