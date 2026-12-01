extends RefCounted
class_name CombatResolver

static var effects: EffectSystem

static func resolve_creature_attack(state: MatchState, attacker: CardInstance, defender: CardInstance) -> void:
	var damage: int = attacker.get_attack(state)
	if attacker.next_attack_double:
		damage *= 2
		attacker.next_attack_double = false
		state.add_log("%s: dano dobrado → %d" % [attacker.def.nome, damage])

	var transbordo: bool = attacker.has_transbordo or attacker.next_attack_transbordo
	attacker.next_attack_transbordo = false

	if attacker.def.id == "guardiao_dos_ecos__vigilante_do_alba" and state.temporal_phase == AetheriaEnums.TemporalPhase.MANHA:
		state.add_log("Vigilante do Alba: +1 VEL neste ataque (Manhã).")
	if attacker.evolved and attacker.def.id == "guardiao_dos_ecos__vigilante_do_alba" and state.temporal_phase == AetheriaEnums.TemporalPhase.MANHA:
		transbordo = true

	state.add_log("%s ataca %s com %d ATQ%s" % [
		attacker.def.nome, defender.def.nome, damage, " (Transbordo)" if transbordo else ""
	])

	var remaining: int = defender.absorb_with_shields(damage)
	var def_before: int = defender.current_def
	defender.current_def -= remaining

	if defender.current_def <= 0:
		var excess: int = -defender.current_def
		state.add_log("%s destruída (DEF %d → 0)." % [defender.def.nome, def_before])
		on_creature_destroyed(state, defender, attacker, excess, transbordo)
	else:
		state.add_log("%s sobrevive com DEF %d" % [defender.def.nome, defender.current_def])

	attacker.mark_attacked()
	state.check_victory()

static func resolve_cores_attack(state: MatchState, attacker: CardInstance) -> void:
	var defender: PlayerState = state.get_opponent(attacker.controller)
	var damage: int = attacker.get_attack(state)
	if attacker.next_attack_double:
		damage *= 2
		attacker.next_attack_double = false
	state.add_log("%s ataca Núcleos de %s com %d" % [attacker.def.nome, defender.name, damage])
	var remaining: int = defender.absorb_player_shields(damage)
	defender.nucleos -= remaining
	state.add_log("%s Núcleos → %d" % [defender.name, defender.nucleos])
	attacker.mark_attacked()
	state.check_victory()

static func deal_effect_damage(state: MatchState, target: CardInstance, damage: int, source: String) -> void:
	if target == null or damage <= 0:
		return
	if target.spell_immune_this_turn:
		state.add_log("%s: %s imune a Feitiços neste turno." % [source, target.def.nome])
		return
	state.add_log("%s: %d dano em %s" % [source, damage, target.def.nome])
	var remaining: int = target.absorb_with_shields(damage)
	target.current_def -= remaining
	if target.current_def <= 0:
		state.add_log("%s destruída por efeito." % target.def.nome)
		on_creature_destroyed(state, target, null, 0, false)
	state.check_victory()

static func on_creature_destroyed(state: MatchState, dead: CardInstance, killer: CardInstance, excess: int, transbordo: bool) -> void:
	var owner: PlayerState = state.get_player(dead.controller)
	if effects:
		effects.on_ally_destroyed(owner, dead)

	owner.remove_creature(dead)
	owner.reliquary.append(dead)

	if effects and killer:
		effects.on_kill(killer, dead)

	if transbordo and excess > 0:
		var rem: int = owner.absorb_player_shields(excess)
		owner.nucleos -= rem
		state.add_log("Transbordo: %d aos Núcleos de %s → %d" % [rem, owner.name, owner.nucleos])

	state.check_victory()
