extends Node
class_name MatchController

signal state_changed

var catalog: CardCatalog
var state: MatchState
var effects: EffectSystem
var ai: SimpleAI
var ai_player_id: int = AetheriaEnums.PlayerId.P2
var ai_difficulty: int = AetheriaEnums.AiDifficulty.NORMAL
var p1_lore: String = ""
var p2_lore: String = ""
var _rng := RandomNumberGenerator.new()
var _mulligan_indices: Dictionary = {} # int -> true
var _after_response: Callable
var _evolve_after_sacrifice: bool = false
var _fuse_after_sacrifice: bool = false
var _pending_enemy_cb: Callable
var _has_pending_enemy: bool = false
var _pending_ally_cb: Callable
var _has_pending_ally: bool = false
var _ai_busy: bool = false
var _spell_target_enemy: bool = false

func _ready() -> void:
	_rng.randomize()

func notify() -> void:
	state_changed.emit()
	call_deferred("_queue_ai")

func start_pve() -> void:
	var pair: Dictionary = DeckBuilder.pick_pair(_rng)
	_start_match(str(pair["p1"]), str(pair["p2"]))

func restart_same_matchup() -> void:
	if p1_lore == "" or p2_lore == "":
		start_pve()
		return
	_start_match(p1_lore, p2_lore)

func restart_random_cpu() -> void:
	if p1_lore == "":
		start_pve()
		return
	var cpu: String = DeckBuilder.pick_other_lore(p1_lore, _rng)
	_start_match(p1_lore, cpu)

func set_ai_difficulty(diff: int) -> void:
	ai_difficulty = diff
	if ai:
		ai.difficulty = diff
	if state:
		state.add_log("Dificuldade CPU: %s." % AetheriaEnums.difficulty_name(diff))
		notify()

func _start_match(lore1: String, lore2: String) -> void:
	_ai_busy = false
	_evolve_after_sacrifice = false
	_fuse_after_sacrifice = false
	_has_pending_enemy = false
	_has_pending_ally = false
	_spell_target_enemy = false
	_mulligan_indices.clear()

	if catalog == null:
		catalog = CardCatalog.new()
		catalog.load_from_design()
	CardInstance.reset_ids()

	state = MatchState.new()
	state.players.clear()
	state.players.append(PlayerState.new(AetheriaEnums.PlayerId.P1, "Você"))
	state.players.append(PlayerState.new(AetheriaEnums.PlayerId.P2, "CPU"))
	effects = EffectSystem.new(self)
	CombatResolver.effects = effects
	ai = SimpleAI.new(self)
	ai.difficulty = ai_difficulty
	ai_player_id = AetheriaEnums.PlayerId.P2

	p1_lore = lore1
	p2_lore = lore2
	var d1: Array[CardDefinition] = DeckBuilder.build_lore_deck(catalog, p1_lore)
	var d2: Array[CardDefinition] = DeckBuilder.build_lore_deck(catalog, p2_lore)
	_build_deck(state.players[0], d1)
	_build_deck(state.players[1], d2)

	state.players[0].is_first_player = true
	state.active_player = AetheriaEnums.PlayerId.P1
	state.phase = AetheriaEnums.TurnPhase.MULLIGAN
	state.ui_mode = AetheriaEnums.UiMode.SELECT_MULLIGAN
	state.global_turn = 0
	state.update_temporal_phase()

	draw_cards(state.players[0], 5)
	draw_cards(state.players[1], 5)
	state.add_log("=== Aetheria — Você vs CPU ===")
	state.add_log("Dificuldade: %s." % AetheriaEnums.difficulty_name(ai_difficulty))
	state.add_log("Seu baralho: %s (%d). CPU: %s (%d)." % [p1_lore, d1.size(), p2_lore, d2.size()])
	state.add_log("Mulligan: marque cartas ruins e confirme.")
	notify()

## Compat: antigo nome
func start_hotseat_guardiao() -> void:
	start_pve()

func is_ai_turn_to_act() -> bool:
	if state == null or state.game_over or ai == null:
		return false
	# Em Resposta/Intercept a "vez" já é do defensor (pode ser a CPU)
	return state.active_player == ai_player_id

func _queue_ai() -> void:
	if _ai_busy or not is_ai_turn_to_act():
		return
	_ai_busy = true
	_run_ai()

func _run_ai() -> void:
	await get_tree().create_timer(0.45).timeout
	if state == null or state.game_over:
		_ai_busy = false
		return
	if not is_ai_turn_to_act():
		_ai_busy = false
		return
	ai.take_action()
	_ai_busy = false
	# Se ainda for a vez da IA (ex.: batalha em passos), agenda de novo
	if is_ai_turn_to_act() and not state.game_over:
		call_deferred("_queue_ai")

func _build_deck(player: PlayerState, defs: Array[CardDefinition]) -> void:
	player.deck.clear()
	var list: Array[CardDefinition] = defs.duplicate()
	for i in range(list.size() - 1, 0, -1):
		var j: int = _rng.randi_range(0, i)
		var tmp: CardDefinition = list[i]
		list[i] = list[j]
		list[j] = tmp
	for d in list:
		player.deck.append(CardInstance.new(d, player.id))

func draw_cards(player: PlayerState, n: int) -> void:
	for _i in range(n):
		draw_one(player)

func draw_one(player: PlayerState) -> void:
	if player.deck.is_empty():
		player.nucleos -= 200
		state.add_log("%s fadiga: −200 Núcleos (%d)." % [player.name, player.nucleos])
		state.check_victory()
		return
	var top: CardInstance = player.deck.pop_front()
	player.hand.append(top)
	state.add_log("%s compra %s. (mão %d, espólio %d)" % [player.name, top.def.nome, player.hand.size(), player.deck.size()])

# --- Mulligan ---

func is_mulligan_selected(i: int) -> bool:
	return _mulligan_indices.has(i)

func toggle_mulligan(i: int) -> void:
	if state.phase != AetheriaEnums.TurnPhase.MULLIGAN:
		return
	if _mulligan_indices.has(i):
		_mulligan_indices.erase(i)
	else:
		_mulligan_indices[i] = true
	notify()

func confirm_mulligan() -> void:
	if state.phase != AetheriaEnums.TurnPhase.MULLIGAN:
		return
	var player := state.active()
	if not player.mulligan_used and not _mulligan_indices.is_empty():
		var idxs: Array = _mulligan_indices.keys()
		idxs.sort()
		idxs.reverse()
		var returning: Array = []
		for idx in idxs:
			if idx >= 0 and idx < player.hand.size():
				returning.append(player.hand[idx])
				player.hand.remove_at(idx)
		for c in returning:
			player.deck.append(c)
		_shuffle(player.deck)
		draw_cards(player, returning.size())
		player.mulligan_used = true
		state.add_log("%s mulligan: devolveu %d." % [player.name, returning.size()])
	else:
		state.add_log("%s mantém a mão." % player.name)
		player.mulligan_used = true
	_mulligan_indices.clear()

	if player.id == AetheriaEnums.PlayerId.P1:
		state.active_player = AetheriaEnums.PlayerId.P2
		state.add_log("CPU faz mulligan…")
	else:
		state.active_player = AetheriaEnums.PlayerId.P1
		begin_turn()
	notify()

func _shuffle(list: Array) -> void:
	for i in range(list.size() - 1, 0, -1):
		var j := _rng.randi_range(0, i)
		var tmp = list[i]
		list[i] = list[j]
		list[j] = tmp

# --- Turn ---

func begin_turn() -> void:
	if state.game_over:
		return
	var p := state.active()
	p.player_turn_count += 1
	p.summoned_creature_this_turn = false

	for c in p.all_creatures():
		c.reset_attack_flags()
		c.turns_on_board += 1
		c.summoned_this_turn = false
	for a in p.all_artifacts():
		a.used_once_per_turn = false

	state.phase = AetheriaEnums.TurnPhase.START_TURN
	p.energy_marker = mini(5, p.energy_marker + 1)
	p.energy_available = p.energy_marker
	p.response_energy = int(p.energy_marker / 2)
	state.global_turn += 1
	state.update_temporal_phase()
	for c2 in p.all_creatures():
		c2.refresh_impeto(state)
	state.add_log("--- Início %s | Global %d (%s) | Energia %d | Resposta %d ---" % [
		p.name, state.global_turn, AetheriaEnums.temporal_name(state.temporal_phase),
		p.energy_available, p.response_energy
	])
	effects.on_start_turn(p)

	state.phase = AetheriaEnums.TurnPhase.DRAW
	if p.is_first_player and p.player_turn_count == 1:
		state.add_log("%s não compra no 1º turno." % p.name)
	else:
		draw_one(p)

	state.phase = AetheriaEnums.TurnPhase.MAIN
	state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
	state.selected_board = null
	state.selected_hand_index = -1
	notify()

func pass_to_battle() -> void:
	if state.phase != AetheriaEnums.TurnPhase.MAIN or state.game_over:
		return
	state.phase = AetheriaEnums.TurnPhase.BATTLE
	state.ui_mode = AetheriaEnums.UiMode.SELECT_ATTACKER
	state.add_log("%s entra em Batalha." % state.active().name)
	notify()

func end_battle() -> void:
	if state.phase != AetheriaEnums.TurnPhase.BATTLE:
		return
	end_turn()

func end_turn() -> void:
	if state.game_over:
		return
	var p := state.active()
	state.phase = AetheriaEnums.TurnPhase.END_TURN
	for c in p.all_creatures():
		c.clear_temp()
		c.tick_end_shields()
		c.next_attack_double = false
	for c in state.opponent().all_creatures():
		c.clear_temp()
		c.tick_end_shields()
	p.tick_player_shields()
	state.opponent().tick_player_shields()

	if p.hand.size() > 7:
		state.phase = AetheriaEnums.TurnPhase.DISCARD_WINDOW
		state.ui_mode = AetheriaEnums.UiMode.SELECT_DISCARD
		state.add_log("%s: mão %d > 7 — descarte até 7." % [p.name, p.hand.size()])
		notify()
		return
	_finish_end_turn()

func discard_from_hand(hand_index: int) -> void:
	if state.phase != AetheriaEnums.TurnPhase.DISCARD_WINDOW:
		return
	var p := state.active()
	if hand_index < 0 or hand_index >= p.hand.size():
		return
	var card: CardInstance = p.hand[hand_index]
	p.hand.remove_at(hand_index)
	p.reliquary.append(card)
	state.add_log("%s descarta %s." % [p.name, card.def.nome])
	if p.hand.size() <= 7:
		_finish_end_turn()
	else:
		notify()

func _finish_end_turn() -> void:
	state.add_log("Fim do turno de %s." % state.active().name)
	state.active_player = 1 - state.active_player
	begin_turn()

# --- Hand / play ---

func select_hand_card(index: int) -> void:
	if state.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_HAND:
		var p0 := state.active()
		if state.selected_board == null or index < 0 or index >= p0.hand.size():
			return
		var mat: CardInstance = p0.hand[index]
		if int(mat.def.afinidade) != int(state.selected_board.def.afinidade):
			state.add_log("Afinidade diferente.")
			return
		if not p0.try_spend_energy(1):
			state.add_log("Energia insuficiente.")
			return
		p0.hand.remove_at(index)
		p0.reliquary.append(mat)
		state.add_log("Fusão descarta %s da mão." % mat.def.nome)
		_apply_fusion(state.selected_board, 200, 200, true, false)
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		notify()
		return
	if state.game_over:
		return
	var p := state.active()

	if state.phase == AetheriaEnums.TurnPhase.MULLIGAN:
		toggle_mulligan(index)
		return
	if state.phase == AetheriaEnums.TurnPhase.DISCARD_WINDOW:
		discard_from_hand(index)
		return
	if state.phase == AetheriaEnums.TurnPhase.RESPONSE_WINDOW:
		_try_play_response(index)
		return
	if state.phase != AetheriaEnums.TurnPhase.MAIN:
		return
	if index < 0 or index >= p.hand.size():
		return

	var card: CardInstance = p.hand[index]
	state.selected_hand_index = index

	match card.def.tipo:
		AetheriaEnums.CardType.CRIATURA:
			if p.summoned_creature_this_turn:
				state.add_log("Já invocou uma criatura neste turno.")
				return
			if p.energy_available < card.def.custo:
				state.add_log("Energia insuficiente.")
				return
			if p.free_creature_slots() <= 0:
				state.add_log("Campo de invocação cheio.")
				return
			_commit_summon(index, p.first_free_creature_slot())
		AetheriaEnums.CardType.ARTEFATO:
			if p.energy_available < card.def.custo:
				state.add_log("Energia insuficiente.")
				return
			if p.free_support_slots() <= 0:
				state.add_log("Suporte cheio — selecione artefato para sacrificar.")
				state.ui_mode = AetheriaEnums.UiMode.SELECT_SACRIFICE_ARTIFACT
				notify()
				return
			_commit_artifact(index, p.first_free_support_slot())
		AetheriaEnums.CardType.FEITICO:
			if card.def.is_response():
				state.add_log("Feitiço Resposta só na janela de Resposta.")
				return
			if p.energy_available < card.def.custo:
				state.add_log("Energia insuficiente.")
				return
			_begin_normal_spell(index)
	notify()

func _commit_summon(hand_index: int, slot: int) -> void:
	var p := state.active()
	var card: CardInstance = p.hand[hand_index]
	if not p.try_spend_energy(card.def.custo):
		return
	p.hand.remove_at(hand_index)
	card.summoned_this_turn = true
	card.turns_on_board = 0
	card.current_def = card.get_defense_max(state)
	card.refresh_impeto(state)
	p.creatures[slot] = card
	p.summoned_creature_this_turn = true
	state.add_log("%s invoca %s em C%d (−%d Energia)." % [p.name, card.def.nome, slot + 1, card.def.custo])
	effects.on_summon_ability(card)

	var pending := MatchState.PendingAction.new()
	pending.type = AetheriaEnums.PendingActionType.SUMMON
	pending.actor = p.id
	pending.source_card = card
	pending.slot_index = slot
	_open_response(pending, func():
		if state.pending and state.pending.interrupted:
			p.creatures[slot] = null
			p.reliquary.append(card)
			state.add_log("Invocação de %s Interrompida." % card.def.nome)
			state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		else:
			effects.on_enter_field(card)
			if not _has_pending_enemy:
				state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		state.pending = null
		state.phase = AetheriaEnums.TurnPhase.MAIN
		notify()
	)

func _commit_artifact(hand_index: int, slot: int) -> void:
	var p := state.active()
	if hand_index < 0 or hand_index >= p.hand.size():
		return
	var card: CardInstance = p.hand[hand_index]
	if card.def.tipo != AetheriaEnums.CardType.ARTEFATO:
		return
	if not p.try_spend_energy(card.def.custo):
		return
	p.hand.remove_at(hand_index)
	p.support[slot] = card
	state.add_log("%s joga artefato %s em A%d." % [p.name, card.def.nome, slot + 1])
	effects.on_artifact_enter(card)
	notify()

func _begin_normal_spell(hand_index: int) -> void:
	var p := state.active()
	var spell: CardInstance = p.hand[hand_index]
	if effects.needs_ally_target(spell.def.id):
		_spell_target_enemy = false
		state.selected_hand_index = hand_index
		state.ui_mode = AetheriaEnums.UiMode.SELECT_SPELL_TARGET
		state.add_log("%s: escolha criatura aliada." % spell.def.nome)
		notify()
		return
	if effects.needs_enemy_target(spell.def.id):
		_spell_target_enemy = true
		state.selected_hand_index = hand_index
		state.ui_mode = AetheriaEnums.UiMode.SELECT_SPELL_TARGET
		state.add_log("%s: escolha criatura inimiga." % spell.def.nome)
		notify()
		return
	if not p.try_spend_energy(spell.def.custo):
		return
	p.hand.remove_at(hand_index)
	var pending := MatchState.PendingAction.new()
	pending.type = AetheriaEnums.PendingActionType.NORMAL_SPELL
	pending.actor = p.id
	pending.source_card = spell
	_open_response(pending, func():
		if state.pending and state.pending.interrupted:
			p.reliquary.append(spell)
			state.add_log("Feitiço %s Interrompido." % spell.def.nome)
		else:
			effects.try_resolve_normal_spell(spell, null)
			p.reliquary.append(spell)
			state.add_log("%s resolvido → Relicário." % spell.def.nome)
		state.pending = null
		state.phase = AetheriaEnums.TurnPhase.MAIN
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		notify()
	)

func select_spell_target(target: CardInstance) -> void:
	if state.ui_mode != AetheriaEnums.UiMode.SELECT_SPELL_TARGET:
		return
	var p := state.active()
	var hand_index := state.selected_hand_index
	if hand_index < 0 or hand_index >= p.hand.size():
		return
	var spell: CardInstance = p.hand[hand_index]
	if not p.try_spend_energy(spell.def.custo):
		return
	p.hand.remove_at(hand_index)
	_spell_target_enemy = false
	var pending := MatchState.PendingAction.new()
	pending.type = AetheriaEnums.PendingActionType.NORMAL_SPELL
	pending.actor = p.id
	pending.source_card = spell
	pending.target_creature = target
	_open_response(pending, func():
		if state.pending and state.pending.interrupted:
			p.reliquary.append(spell)
			state.add_log("Feitiço %s Interrompido." % spell.def.nome)
		else:
			effects.try_resolve_normal_spell(spell, target)
			p.reliquary.append(spell)
			state.add_log("%s resolvido → Relicário." % spell.def.nome)
		state.pending = null
		state.phase = AetheriaEnums.TurnPhase.MAIN
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		notify()
	)

# --- Battle ---

func select_attacker(attacker: CardInstance) -> void:
	if state.phase != AetheriaEnums.TurnPhase.BATTLE:
		return
	if attacker == null or attacker.controller != state.active_player:
		return
	if not attacker.can_attack_this_turn():
		state.add_log("%s não pode atacar agora." % attacker.def.nome)
		return
	state.selected_board = attacker
	state.ui_mode = AetheriaEnums.UiMode.SELECT_ATTACK_TARGET
	effects.on_attack_declare(attacker)
	state.add_log("Atacante: %s. Escolha alvo ou Núcleos." % attacker.def.nome)
	notify()

func select_attack_target_creature(target: CardInstance) -> void:
	if state.ui_mode != AetheriaEnums.UiMode.SELECT_ATTACK_TARGET:
		return
	var attacker := state.selected_board
	if attacker == null or target == null or target.controller == attacker.controller:
		return
	_declare_attack(attacker, target, false)

func select_attack_cores() -> void:
	if state.ui_mode != AetheriaEnums.UiMode.SELECT_ATTACK_TARGET:
		return
	var attacker := state.selected_board
	if attacker == null:
		return
	_declare_attack(attacker, null, true)

func _declare_attack(attacker: CardInstance, target: CardInstance, cores: bool) -> void:
	var pending := MatchState.PendingAction.new()
	pending.type = AetheriaEnums.PendingActionType.ATTACK
	pending.actor = attacker.controller
	pending.source_card = attacker
	pending.target_creature = target
	pending.target_cores = cores
	_open_response(pending, func():
		var pend := state.pending
		state.pending = null
		if pend and pend.interrupted:
			state.add_log("Ataque de %s Interrompido." % attacker.def.nome)
			state.phase = AetheriaEnums.TurnPhase.BATTLE
			state.ui_mode = AetheriaEnums.UiMode.SELECT_ATTACKER
			state.selected_board = null
			notify()
			return
		if cores:
			_open_intercept(attacker)
		else:
			effects.apply_attack_target_debuff(attacker, target)
			CombatResolver.resolve_creature_attack(state, attacker, target)
			state.phase = AetheriaEnums.TurnPhase.BATTLE
			state.ui_mode = AetheriaEnums.UiMode.SELECT_ATTACKER
			state.selected_board = null
			notify()
	)

func _open_intercept(attacker: CardInstance) -> void:
	var def_player := state.get_opponent(attacker.controller)
	var any := false
	for c in def_player.all_creatures():
		if not c.intercepted_this_turn and c.get_speed(state) >= attacker.get_speed(state):
			any = true
			break
	if not any:
		CombatResolver.resolve_cores_attack(state, attacker)
		state.phase = AetheriaEnums.TurnPhase.BATTLE
		state.ui_mode = AetheriaEnums.UiMode.SELECT_ATTACKER
		state.selected_board = null
		notify()
		return
	state.phase = AetheriaEnums.TurnPhase.INTERCEPT_WINDOW
	state.ui_mode = AetheriaEnums.UiMode.SELECT_INTERCEPT
	state.selected_board = attacker
	state.active_player = def_player.id
	state.add_log("%s: Interceptar (VEL ≥ %d) ou Passar." % [def_player.name, attacker.get_speed(state)])
	notify()

func intercept_with(blocker: CardInstance) -> void:
	if state.phase != AetheriaEnums.TurnPhase.INTERCEPT_WINDOW:
		return
	var attacker := state.selected_board
	if attacker == null or blocker == null or blocker.controller == attacker.controller:
		return
	if blocker.intercepted_this_turn:
		return
	if blocker.get_speed(state) < attacker.get_speed(state):
		state.add_log("VEL insuficiente.")
		return
	blocker.intercepted_this_turn = true
	state.add_log("%s intercepta!" % blocker.def.nome)
	state.active_player = attacker.controller
	effects.apply_attack_target_debuff(attacker, blocker)
	CombatResolver.resolve_creature_attack(state, attacker, blocker)
	state.phase = AetheriaEnums.TurnPhase.BATTLE
	state.ui_mode = AetheriaEnums.UiMode.SELECT_ATTACKER
	state.selected_board = null
	notify()

func pass_intercept() -> void:
	if state.phase != AetheriaEnums.TurnPhase.INTERCEPT_WINDOW:
		return
	var attacker := state.selected_board
	state.active_player = attacker.controller
	CombatResolver.resolve_cores_attack(state, attacker)
	state.phase = AetheriaEnums.TurnPhase.BATTLE
	state.ui_mode = AetheriaEnums.UiMode.SELECT_ATTACKER
	state.selected_board = null
	notify()

# --- Response ---

func _open_response(pending: MatchState.PendingAction, after_pass: Callable) -> void:
	state.pending = pending
	_after_response = after_pass
	var responder := state.get_opponent(pending.actor)
	var has_response := false
	for c in responder.hand:
		if c.def.is_response() and c.def.custo <= responder.response_energy:
			has_response = true
			break
	if not has_response:
		state.add_log("%s sem Resposta jogável — passa." % responder.name)
		_after_response.call()
		return
	state.phase = AetheriaEnums.TurnPhase.RESPONSE_WINDOW
	state.ui_mode = AetheriaEnums.UiMode.SELECT_RESPONSE
	state.active_player = responder.id
	state.add_log("Janela de Resposta — %s (Resp %d)." % [responder.name, responder.response_energy])
	notify()

func _try_play_response(index: int) -> void:
	var p := state.active()
	if index < 0 or index >= p.hand.size():
		return
	var spell: CardInstance = p.hand[index]
	if not spell.def.is_response():
		state.add_log("Só Feitiços Resposta nesta janela.")
		return
	if not p.try_spend_response(spell.def.custo):
		state.add_log("Energia de Resposta insuficiente.")
		return
	p.hand.remove_at(index)
	effects.try_resolve_response(spell, state.pending, state.pending.target_creature if state.pending else null)
	p.reliquary.append(spell)
	state.add_log("%s joga Resposta: %s." % [p.name, spell.def.nome])
	if state.pending:
		state.active_player = state.pending.actor
	var cb := _after_response
	_after_response = Callable()
	cb.call()

func pass_response() -> void:
	if state.phase != AetheriaEnums.TurnPhase.RESPONSE_WINDOW:
		return
	state.add_log("%s passa a Resposta." % state.active().name)
	if state.pending:
		state.active_player = state.pending.actor
	var cb := _after_response
	_after_response = Callable()
	cb.call()

# --- Evolve / Fuse / board clicks ---

func begin_evolve(creature: CardInstance) -> void:
	if state.phase != AetheriaEnums.TurnPhase.MAIN:
		state.add_log("Evoluir só na fase Principal.")
		return
	if creature == null or creature.controller != state.active_player:
		state.add_log("Selecione uma criatura SUA no campo.")
		return
	if creature.evolved:
		state.add_log("%s já evoluiu." % creature.def.nome)
		return
	if not creature.def.has_evolucao():
		state.add_log("%s não tem evolução." % creature.def.nome)
		return
	var p := state.active()
	var cat := creature.def.evolucao_categoria
	if cat == AetheriaEnums.EvolucaoCategoria.FORMA_SUPERIOR:
		if creature.summoned_this_turn or creature.turns_on_board < 1:
			state.add_log("Forma Superior: %s precisa estar no campo desde o turno anterior." % creature.def.nome)
			return
		if p.energy_available < 1:
			state.add_log("Forma Superior: precisa de +1 Energia (tem %d)." % p.energy_available)
			return
		p.try_spend_energy(1)
		_apply_evolution(creature, 200, 200, 1, false)
	elif cat == AetheriaEnums.EvolucaoCategoria.VERSAO_CIBERNETICA:
		if not p.has_any_artifact():
			state.add_log("Versão Cibernética: precisa de 1 Artefato em campo para sacrificar.")
			return
		if p.energy_available < 2:
			state.add_log("Versão Cibernética: precisa de +2 Energia (tem %d)." % p.energy_available)
			return
		state.selected_board = creature
		state.ui_mode = AetheriaEnums.UiMode.SELECT_SACRIFICE_ARTIFACT
		_evolve_after_sacrifice = true
		_fuse_after_sacrifice = false
		state.add_log("Selecione Artefato para sacrificar (Cibernética).")
		notify()
		return
	elif cat == AetheriaEnums.EvolucaoCategoria.MODO_ANCIAO:
		if state.temporal_phase != AetheriaEnums.TemporalPhase.NOITE and state.temporal_phase != AetheriaEnums.TemporalPhase.ECLIPSE:
			state.add_log("Modo Ancião: só Noite/Eclipse (agora: %s)." % AetheriaEnums.temporal_name(state.temporal_phase))
			return
		if p.energy_available < 2:
			state.add_log("Modo Ancião: precisa de +2 Energia (tem %d)." % p.energy_available)
			return
		p.try_spend_energy(2)
		_apply_evolution(creature, 250, 250, 0, true)
	notify()

func can_enter_battle() -> bool:
	if state == null or state.game_over:
		return false
	if state.phase != AetheriaEnums.TurnPhase.MAIN:
		return false
	if is_ai_turn_to_act():
		return false
	# Só faz sentido ir à batalha se houver ao menos 1 ataque legal.
	for c in state.active().all_creatures():
		if c.can_attack_this_turn():
			return true
	return false

func can_evolve_selected() -> bool:
	if state == null or state.game_over:
		return false
	if state.phase != AetheriaEnums.TurnPhase.MAIN:
		return false
	if is_ai_turn_to_act():
		return false
	var creature := state.selected_board
	if creature == null or creature.controller != state.active_player:
		return false
	if creature.def.tipo != AetheriaEnums.CardType.CRIATURA:
		return false
	if creature.evolved or not creature.def.has_evolucao():
		return false
	var p := state.active()
	var cat := creature.def.evolucao_categoria
	match cat:
		AetheriaEnums.EvolucaoCategoria.FORMA_SUPERIOR:
			if creature.summoned_this_turn or creature.turns_on_board < 1:
				return false
			return p.energy_available >= 1
		AetheriaEnums.EvolucaoCategoria.VERSAO_CIBERNETICA:
			return p.energy_available >= 2 and p.has_any_artifact()
		AetheriaEnums.EvolucaoCategoria.MODO_ANCIAO:
			if state.temporal_phase != AetheriaEnums.TemporalPhase.NOITE \
					and state.temporal_phase != AetheriaEnums.TemporalPhase.ECLIPSE:
				return false
			return p.energy_available >= 2
	return false

func can_fuse_selected() -> bool:
	if state == null or state.game_over:
		return false
	if state.phase != AetheriaEnums.TurnPhase.MAIN:
		return false
	if is_ai_turn_to_act():
		return false
	var creature := state.selected_board
	if creature == null or creature.controller != state.active_player:
		return false
	if creature.def.tipo != AetheriaEnums.CardType.CRIATURA:
		return false
	if creature.fused:
		return false
	var kind: int = creature.def.fusion_kind()
	if kind == AetheriaEnums.FusionKind.NONE:
		return false
	var p := state.active()
	match kind:
		AetheriaEnums.FusionKind.ARTIFACT_SAME_DECK:
			return _find_fusion_artifact_index(p, creature.def.baralho) >= 0
		AetheriaEnums.FusionKind.SAME_AFFINITY:
			return p.energy_available >= 1 and _find_affinity_hand_index(p, creature.def.afinidade) >= 0
		AetheriaEnums.FusionKind.LEGENDARY:
			return _count_legendaries(p) >= 2
	return false

func request_evolve_selected() -> void:
	if state.selected_board and state.selected_board.def.tipo == AetheriaEnums.CardType.CRIATURA:
		begin_evolve(state.selected_board)
	else:
		state.add_log("Clique numa criatura sua e depois «Evoluir marcada».")

func request_fuse_selected() -> void:
	if state.phase != AetheriaEnums.TurnPhase.MAIN:
		state.add_log("Fundir só na fase Principal.")
		return
	var creature := state.selected_board
	if creature == null or creature.controller != state.active_player or creature.def.tipo != AetheriaEnums.CardType.CRIATURA:
		state.add_log("Selecione uma criatura SUA para fundir.")
		return
	if creature.fused:
		state.add_log("%s já foi fundida." % creature.def.nome)
		return
	var kind: int = creature.def.fusion_kind()
	if kind == AetheriaEnums.FusionKind.NONE:
		state.add_log("%s: Não se funde." % creature.def.nome)
		return
	var p := state.active()
	match kind:
		AetheriaEnums.FusionKind.ARTIFACT_SAME_DECK:
			if _find_fusion_artifact_index(p, creature.def.baralho) < 0:
				state.add_log("Fusão: precisa de Artefato do baralho «%s»." % creature.def.baralho)
				return
			state.ui_mode = AetheriaEnums.UiMode.SELECT_FUSION_ARTIFACT
			_fuse_after_sacrifice = true
			_evolve_after_sacrifice = false
			state.add_log("Fusão: clique no Artefato do mesmo baralho.")
			notify()
		AetheriaEnums.FusionKind.SAME_AFFINITY:
			if p.energy_available < 1:
				state.add_log("Fusão (afinidade): precisa de 1 Energia.")
				return
			if _find_affinity_hand_index(p, creature.def.afinidade) < 0:
				state.add_log("Fusão: carta na mão com afinidade %s." % _afin_name(creature.def.afinidade))
				return
			state.ui_mode = AetheriaEnums.UiMode.SELECT_FUSION_HAND
			state.add_log("Fusão: clique na carta da mão com a mesma afinidade.")
			notify()
		AetheriaEnums.FusionKind.LEGENDARY:
			if _count_legendaries(p) < 2:
				state.add_log("Fusão: sacrifique outra Lendária sua em campo.")
				return
			state.ui_mode = AetheriaEnums.UiMode.SELECT_FUSION_LEGENDARY
			state.add_log("Fusão: clique na Lendária a sacrificar.")
			notify()

func _afin_name(a: int) -> String:
	match a:
		AetheriaEnums.Afinidade.TARDE: return "Tarde"
		AetheriaEnums.Afinidade.NOITE: return "Noite"
		AetheriaEnums.Afinidade.ECLIPSE: return "Eclipse"
	return "Manhã"

func _find_fusion_artifact_index(p: PlayerState, baralho: String) -> int:
	for i in range(2):
		var a: CardInstance = p.support[i] as CardInstance
		if a and a.def.baralho == baralho:
			return i
	return -1

func _find_affinity_hand_index(p: PlayerState, af: int) -> int:
	for i in range(p.hand.size()):
		if int(p.hand[i].def.afinidade) == af:
			return i
	return -1

func _count_legendaries(p: PlayerState) -> int:
	var n := 0
	for c in p.all_creatures():
		if c.def.classe == AetheriaEnums.CardClass.LENDARIA:
			n += 1
	return n

func _apply_fusion(creature: CardInstance, atk: int, defv: int, grant_impeto: bool, spell_immune: bool) -> void:
	creature.fused = true
	creature.fusion_buff_atk += atk
	creature.fusion_buff_def += defv
	creature.current_def += defv
	if grant_impeto:
		creature.has_impeto = true
	if spell_immune:
		creature.spell_immune_this_turn = true
	state.add_log("%s funde: +%d/+%d%s%s." % [
		creature.def.nome, atk, defv,
		" +Ímpeto" if grant_impeto else "",
		" (imune a Feitiços inimigos neste turno)" if spell_immune else ""
	])

func _apply_evolution(creature: CardInstance, atk: int, defv: int, vel: int, grant_impeto: bool) -> void:
	if creature == null:
		return
	creature.evolved = true
	creature.perm_atk += atk
	creature.perm_def += defv
	creature.perm_vel += vel
	creature.current_def += defv
	if grant_impeto:
		creature.has_impeto = true
	state.add_log("%s evolui: +%d/+%d/+%d%s." % [
		creature.def.nome, atk, defv, vel, " +Ímpeto" if grant_impeto else ""
	])
	effects.apply_evolution_extras(creature)

func on_support_clicked(index: int) -> void:
	var p := state.active()
	if state.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_ARTIFACT:
		if index < 0 or p.support[index] == null or state.selected_board == null:
			return
		var fart: CardInstance = p.support[index]
		if fart.def.baralho != state.selected_board.def.baralho:
			state.add_log("Artefato precisa ser do baralho «%s»." % state.selected_board.def.baralho)
			return
		p.support[index] = null
		p.reliquary.append(fart)
		state.add_log("Fusão sacrifica %s." % fart.def.nome)
		_apply_fusion(state.selected_board, 300, 300, false, false)
		_fuse_after_sacrifice = false
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		notify()
		return
	if state.ui_mode == AetheriaEnums.UiMode.SELECT_SACRIFICE_ARTIFACT:
		if _evolve_after_sacrifice:
			if index < 0 or p.support[index] == null:
				return
			if not p.try_spend_energy(2):
				state.add_log("Energia insuficiente (+2).")
				return
			var sac: CardInstance = p.support[index]
			p.support[index] = null
			p.reliquary.append(sac)
			state.add_log("Sacrifica %s." % sac.def.nome)
			_apply_evolution(state.selected_board, 300, 100, 2, false)
			_evolve_after_sacrifice = false
			state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
			notify()
			return
		if index < 0 or p.support[index] == null:
			return
		var old: CardInstance = p.support[index]
		p.support[index] = null
		p.reliquary.append(old)
		state.add_log("%s sacrifica %s." % [p.name, old.def.nome])
		if state.selected_hand_index >= 0:
			_commit_artifact(state.selected_hand_index, index)
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		notify()
		return

	if state.phase != AetheriaEnums.TurnPhase.MAIN:
		return
	var art: CardInstance = p.support[index] as CardInstance
	if art == null:
		return
	if art.def.id == "guardiao_dos_ecos__espelho_do_indice":
		if art.used_once_per_turn:
			return
		state.selected_board = art
		state.ui_mode = AetheriaEnums.UiMode.SELECT_EVOLVE_BUFF
		state.add_log("Espelho do Índice: escolha criatura para Transbordo.")
		notify()
	else:
		effects.try_once_per_turn(art)
		notify()

func on_creature_clicked(owner: int, slot: int) -> void:
	var player: PlayerState = state.get_player(owner)
	var card: CardInstance = player.creatures[slot] as CardInstance

	if _has_pending_enemy and card != null and owner != state.active_player:
		var cb := _pending_enemy_cb
		_has_pending_enemy = false
		_pending_enemy_cb = Callable()
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		cb.call(card)
		notify()
		return

	if _has_pending_ally and card != null and owner == state.active_player:
		var cb2 := _pending_ally_cb
		_has_pending_ally = false
		_pending_ally_cb = Callable()
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		cb2.call(card)
		notify()
		return

	if state.ui_mode == AetheriaEnums.UiMode.SELECT_SPELL_TARGET and card:
		if _spell_target_enemy and owner != state.active_player:
			select_spell_target(card)
			return
		if not _spell_target_enemy and owner == state.active_player:
			select_spell_target(card)
			return

	if state.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_LEGENDARY and card and owner == state.active_player:
		if state.selected_board == null or card == state.selected_board:
			state.add_log("Escolha outra Lendária para sacrificar.")
			return
		if card.def.classe != AetheriaEnums.CardClass.LENDARIA:
			state.add_log("Precisa ser Lendária.")
			return
		player.creatures[slot] = null
		player.reliquary.append(card)
		state.add_log("Fusão sacrifica %s." % card.def.nome)
		_apply_fusion(state.selected_board, 500, 500, false, true)
		state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		notify()
		return

	if state.ui_mode == AetheriaEnums.UiMode.SELECT_EVOLVE_BUFF and card and owner == state.active_player:
		var art := state.selected_board
		if art and art.def.id == "guardiao_dos_ecos__espelho_do_indice":
			card.next_attack_transbordo = true
			art.used_once_per_turn = true
			state.add_log("Espelho: %s ganha Transbordo no próximo ataque." % card.def.nome)
			state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
			notify()
		return

	if state.phase == AetheriaEnums.TurnPhase.INTERCEPT_WINDOW and card and owner == state.active_player:
		intercept_with(card)
		return

	if state.phase == AetheriaEnums.TurnPhase.BATTLE:
		if state.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACKER and card and owner == state.active_player:
			select_attacker(card)
		elif state.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACK_TARGET and card and owner != state.active_player:
			select_attack_target_creature(card)
		return

	if state.phase == AetheriaEnums.TurnPhase.MAIN and card and owner == state.active_player:
		if not effects.try_once_per_turn(card):
			state.selected_board = card
			var tip := "Use «Evoluir»"
			if card.def.fusion_kind() != AetheriaEnums.FusionKind.NONE and not card.fused:
				tip += " / «Fundir»"
			state.add_log("Selecionado %s. %s se aplicável." % [card.short_label(state), tip])
		notify()

func request_enemy_target(prompt: String, cb: Callable) -> void:
	_pending_enemy_cb = cb
	_has_pending_enemy = true
	state.add_log(prompt)
	state.ui_mode = AetheriaEnums.UiMode.SELECT_SPELL_TARGET
	notify()

func request_ally_target(cb: Callable) -> void:
	_pending_ally_cb = cb
	_has_pending_ally = true
	state.ui_mode = AetheriaEnums.UiMode.SELECT_SPELL_TARGET
	notify()
