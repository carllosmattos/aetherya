extends RefCounted
class_name Shield

var amount: int = 0
var turns_remaining: int = 0
var on_player: bool = false

func _init(p_amount: int = 0, p_turns: int = 0, p_on_player: bool = false) -> void:
	amount = p_amount
	turns_remaining = p_turns
	on_player = p_on_player

func absorb(damage: int) -> int:
	if damage <= 0 or amount <= 0:
		return damage
	var absorbed := mini(amount, damage)
	amount -= absorbed
	return damage - absorbed
