extends RefCounted
class_name SimpleAI

## IA PvE com dificuldade: Fácil / Normal / Difícil.

var match_ctrl: MatchController
var difficulty: int = AetheriaEnums.AiDifficulty.NORMAL
var rng := RandomNumberGenerator.new()

func _init(p_match: MatchController = null) -> void:
	match_ctrl = p_match
	rng.randomize()

func take_action() -> void:
	if match_ctrl == null or match_ctrl.state == null or match_ctrl.state.game_over:
		return
	var s: MatchState = match_ctrl.state
	match s.phase:
		AetheriaEnums.TurnPhase.MULLIGAN:
			_do_mulligan()
		AetheriaEnums.TurnPhase.MAIN:
			_do_main()
		AetheriaEnums.TurnPhase.BATTLE:
			_do_battle()
		AetheriaEnums.TurnPhase.RESPONSE_WINDOW:
			_do_response()
		AetheriaEnums.TurnPhase.INTERCEPT_WINDOW:
			_do_intercept()
		AetheriaEnums.TurnPhase.DISCARD_WINDOW:
			_do_discard()
		_:
			pass

func _me() -> PlayerState:
	return match_ctrl.state.active()

func _is_easy() -> bool:
	return difficulty == AetheriaEnums.AiDifficulty.EASY

func _is_hard() -> bool:
	return difficulty == AetheriaEnums.AiDifficulty.HARD

func _do_mulligan() -> void:
	var p: PlayerState = _me()
	for i in range(p.hand.size()):
		var c: CardInstance = p.hand[i]
		var thr: int = 5 if _is_easy() else (3 if _is_hard() else 4)
		if c.def.custo >= thr or c.def.is_response():
			if not match_ctrl.is_mulligan_selected(i):
				match_ctrl.toggle_mulligan(i)
	match_ctrl.confirm_mulligan()

func _do_main() -> void:
	var s: MatchState = match_ctrl.state
	var p: PlayerState = _me()
	var safety: int = 0
	var max_plays: int = 4 if _is_easy() else (14 if _is_hard() else 10)
	while safety < max_plays and s.phase == AetheriaEnums.TurnPhase.MAIN and not s.game_over:
		safety += 1
		if s.ui_mode == AetheriaEnums.UiMode.SELECT_SPELL_TARGET \
				or s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_HAND:
			_pick_spell_target()
			continue
		if s.ui_mode == AetheriaEnums.UiMode.SELECT_SACRIFICE_ARTIFACT \
				or s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_ARTIFACT:
			_sacrifice_worst_artifact()
			continue
		if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_LEGENDARY:
			_pick_fusion_legend()
			continue

		var played: bool = false
		var max_cost: int = p.energy_available
		if _is_easy():
			max_cost = maxi(1, int(p.energy_available * 0.6))

		if not p.summoned_creature_this_turn and p.free_creature_slots() > 0:
			var best_i: int = _cheapest_hand_index(p, AetheriaEnums.CardType.CRIATURA, max_cost)
			if best_i >= 0:
				match_ctrl.select_hand_card(best_i)
				played = true
		if not played:
			var art_i: int = _cheapest_hand_index(p, AetheriaEnums.CardType.ARTEFATO, max_cost)
			if art_i >= 0:
				match_ctrl.select_hand_card(art_i)
				played = true
		if not played and not _is_easy():
			var sp_i: int = _best_spell_index(p)
			if sp_i >= 0:
				match_ctrl.select_hand_card(sp_i)
				played = true
		if not played:
			break

	if s.phase == AetheriaEnums.TurnPhase.MAIN and not s.game_over:
		if not _is_easy():
			for c in p.all_creatures():
				if not c.evolved and c.def.has_evolucao() and not c.summoned_this_turn:
					s.selected_board = c
					match_ctrl.request_evolve_selected()
					break
		if _is_hard() and s.phase == AetheriaEnums.TurnPhase.MAIN:
			for c2 in p.all_creatures():
				if not c2.fused and c2.def.fusion_kind() != AetheriaEnums.FusionKind.NONE:
					s.selected_board = c2
					match_ctrl.request_fuse_selected()
					break
		if s.phase == AetheriaEnums.TurnPhase.MAIN:
			match_ctrl.pass_to_battle()

func _pick_fusion_legend() -> void:
	var p: PlayerState = _me()
	var base: CardInstance = match_ctrl.state.selected_board
	for i in range(3):
		var c: CardInstance = p.creatures[i] as CardInstance
		if c and c != base and c.def.classe == AetheriaEnums.CardClass.LENDARIA:
			match_ctrl.on_creature_clicked(p.id, i)
			return
	match_ctrl.state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
	match_ctrl.notify()

func _pick_spell_target() -> void:
	var p: PlayerState = _me()
	var s: MatchState = match_ctrl.state
	if match_ctrl._spell_target_enemy or match_ctrl._has_pending_enemy:
		var opp: PlayerState = s.get_opponent(p.id)
		var enemies: Array[CardInstance] = opp.all_creatures()
		if enemies.is_empty():
			match_ctrl.state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
			match_ctrl.state.selected_hand_index = -1
			match_ctrl._spell_target_enemy = false
			match_ctrl._has_pending_enemy = false
			match_ctrl.notify()
			return
		var weakest: CardInstance = enemies[0]
		for e in enemies:
			if e.current_def < weakest.current_def:
				weakest = e
		for i in range(3):
			if opp.creatures[i] == weakest:
				match_ctrl.on_creature_clicked(opp.id, i)
				return
		return
	if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_HAND and s.selected_board:
		var af: int = s.selected_board.def.afinidade
		for i in range(p.hand.size()):
			if int(p.hand[i].def.afinidade) == af:
				match_ctrl.select_hand_card(i)
				return
		s.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		match_ctrl.notify()
		return
	var allies: Array[CardInstance] = p.all_creatures()
	if allies.is_empty():
		match_ctrl.state.ui_mode = AetheriaEnums.UiMode.SELECT_HAND
		match_ctrl.state.selected_hand_index = -1
		match_ctrl.notify()
		return
	var best: CardInstance = allies[0]
	for c in allies:
		if c.current_def < best.current_def:
			best = c
	for i in range(3):
		if p.creatures[i] == best:
			match_ctrl.on_creature_clicked(p.id, i)
			return

func _sacrifice_worst_artifact() -> void:
	var p: PlayerState = _me()
	for i in range(2):
		if p.support[i] != null:
			match_ctrl.on_support_clicked(i)
			return

func _cheapest_hand_index(p: PlayerState, tipo: int, max_cost: int) -> int:
	var best: int = -1
	var best_cost: int = 999
	for i in range(p.hand.size()):
		var c: CardInstance = p.hand[i]
		if c.def.tipo != tipo:
			continue
		if c.def.is_response():
			continue
		if c.def.custo > max_cost:
			continue
		if c.def.custo < best_cost:
			best_cost = c.def.custo
			best = i
	return best

func _best_spell_index(p: PlayerState) -> int:
	for i in range(p.hand.size()):
		var c: CardInstance = p.hand[i]
		if c.def.tipo != AetheriaEnums.CardType.FEITICO:
			continue
		if c.def.is_response():
			continue
		if c.def.custo > p.energy_available:
			continue
		return i
	return -1

func _do_battle() -> void:
	var s: MatchState = match_ctrl.state
	var p: PlayerState = _me()
	var opp: PlayerState = s.get_opponent(p.id)
	var safety: int = 0
	while safety < 8 and s.phase == AetheriaEnums.TurnPhase.BATTLE and not s.game_over:
		safety += 1
		if s.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACK_TARGET:
			_choose_attack_target(opp)
			continue
		var attacker: CardInstance = null
		var slot: int = -1
		for i in range(3):
			var c: CardInstance = p.creatures[i] as CardInstance
			if c != null and c.can_attack_this_turn():
				attacker = c
				slot = i
				break
		if attacker == null:
			break
		match_ctrl.on_creature_clicked(p.id, slot)
	if s.phase == AetheriaEnums.TurnPhase.BATTLE and not s.game_over:
		match_ctrl.end_battle()

func _choose_attack_target(opp: PlayerState) -> void:
	var enemies: Array[CardInstance] = opp.all_creatures()
	var me: PlayerState = _me()
	if enemies.is_empty():
		match_ctrl.select_attack_cores()
		return
	if _is_hard():
		# Prefer face if leading and has high ATQ attacker
		var atk: CardInstance = match_ctrl.state.selected_board
		if atk and atk.get_attack(match_ctrl.state) >= 400 and me.nucleos >= opp.nucleos:
			match_ctrl.select_attack_cores()
			return
	if _is_easy() and rng.randf() < 0.35:
		match_ctrl.select_attack_cores()
		return
	var best: CardInstance = enemies[0]
	for e in enemies:
		if e.current_def < best.current_def:
			best = e
	for i in range(3):
		if opp.creatures[i] == best:
			match_ctrl.on_creature_clicked(opp.id, i)
			return
	match_ctrl.select_attack_cores()

func _do_response() -> void:
	if _is_easy() and rng.randf() < 0.7:
		match_ctrl.pass_response()
		return
	var s: MatchState = match_ctrl.state
	var p: PlayerState = _me()
	if s.pending and s.pending.type == AetheriaEnums.PendingActionType.ATTACK:
		for i in range(p.hand.size()):
			var c: CardInstance = p.hand[i]
			if c.def.is_response() and c.def.has_interrompe() and c.def.custo <= p.response_energy:
				if _is_hard() or s.pending.target_cores or (s.pending.source_card and s.pending.source_card.get_attack(s) >= 300):
					match_ctrl.select_hand_card(i)
					return
	match_ctrl.pass_response()

func _do_intercept() -> void:
	var s: MatchState = match_ctrl.state
	var attacker: CardInstance = s.selected_board
	var p: PlayerState = _me()
	if attacker == null:
		match_ctrl.pass_intercept()
		return
	var atk: int = attacker.get_attack(s)
	var thr: int = 400 if _is_easy() else (150 if _is_hard() else 200)
	var should: bool = atk >= thr or atk >= p.nucleos
	if _is_easy() and rng.randf() < 0.4:
		should = false
	if not should:
		match_ctrl.pass_intercept()
		return
	var blocker: CardInstance = null
	var slot: int = -1
	for i in range(3):
		var c: CardInstance = p.creatures[i] as CardInstance
		if c == null or c.intercepted_this_turn:
			continue
		if c.get_speed(s) >= attacker.get_speed(s):
			if blocker == null or c.current_def > blocker.current_def:
				blocker = c
				slot = i
	if blocker != null:
		match_ctrl.on_creature_clicked(p.id, slot)
	else:
		match_ctrl.pass_intercept()

func _do_discard() -> void:
	var p: PlayerState = _me()
	var best: int = 0
	var best_cost: int = -1
	for i in range(p.hand.size()):
		if p.hand[i].def.custo > best_cost:
			best_cost = p.hand[i].def.custo
			best = i
	match_ctrl.discard_from_hand(best)
