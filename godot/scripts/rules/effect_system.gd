extends RefCounted
class_name EffectSystem

## Resolve habilidades por id conhecido + padrões de texto (protótipo).

var match_ctrl: MatchController

func _init(p_match: MatchController = null) -> void:
	match_ctrl = p_match

func state() -> MatchState:
	return match_ctrl.state

# --- Entrada em campo ---

func on_enter_field(card: CardInstance) -> void:
	match card.def.id:
		"guardiao_dos_ecos__eco_menor":
			_enter_damage_enemy(card, 50, "Eco Menor")
			return
		"guardiao_dos_ecos__runa_memoria_viva":
			_revive_common(card)
			return
		"fragmentos_do_tempo__filho_do_relicario":
			_revive_common(card)
			return
	if card.def.tipo != AetheriaEnums.CardType.CRIATURA:
		return
	if card.def.habilidade == "" or card.def.habilidade == "Nenhuma.":
		return
	if _apply_enter_text(card):
		return
	# Ainda sem padrão reconhecido
	var h: String = card.def.habilidade
	if h.findn("entra em campo") >= 0 or h.findn("Quando esta") >= 0:
		state().note_stub(card.def.id, h)

func on_summon_ability(card: CardInstance) -> void:
	if card.def.id == "guardiao_dos_ecos__arquivista_runico":
		for c in state().get_player(card.controller).all_creatures():
			c.temp_atk += 50
		state().add_log("Arquivista Rúnico: +50 ATQ aliados até fim do turno.")

func apply_evolution_extras(creature: CardInstance) -> void:
	var t: String = creature.def.evolucao_texto
	if t.is_empty():
		return
	if t.findn("Transbordo") >= 0:
		creature.has_transbordo = true
		state().add_log("Extra evolução: Transbordo.")
	if t.findn("ataque extra") >= 0 or t.findn("1 vez extra") >= 0 or t.findn("atacar 1 vez extra") >= 0:
		creature.attacks_allowed_this_turn = 2
		creature.attacked_this_turn = false
		state().add_log("Extra evolução: pode atacar 1 vez extra neste turno.")
	if t.findn("Ímpeto") >= 0 or t.findn("Impeto") >= 0:
		creature.has_impeto = true
	# Escudo imediato em si / aliadas
	var sh: RegExMatch = _re("(?i)Escudo\\s+(\\d+)").search(t)
	if sh and t.findn("aliadas") >= 0:
		var amt: int = int(sh.get_string(1))
		for c: CardInstance in state().get_player(creature.controller).all_creatures():
			c.add_shield(amt, 2)
		state().add_log("Extra evolução: Escudo %d em aliadas." % amt)
	elif sh and (t.findn("Escudo ao entrar sobe") >= 0 or t.findn("Escudo") >= 0):
		# reforço na própria
		creature.add_shield(int(sh.get_string(1)), 2)
		state().add_log("Extra evolução: Escudo %s." % sh.get_string(1))
	state().add_log("Texto evolução: %s" % t)

func on_artifact_enter(card: CardInstance) -> void:
	var h: String = card.def.habilidade
	if h == "" or h == "Nenhuma.":
		return
	# Escudo permanente / ao ativar em 1 criatura
	var sh: int = _extract_shield_amount(h)
	if sh > 0 and (h.findn("equipada") >= 0 or h.findn("permanente") >= 0 or h.findn("escolha ao ativar") >= 0):
		var allies: Array[CardInstance] = state().get_player(card.controller).all_creatures()
		if allies.is_empty():
			state().add_log("%s: sem criatura para Escudo." % card.def.nome)
			return
		if allies.size() == 1:
			allies[0].add_shield(sh, 99)
			state().add_log("%s: Escudo %d em %s." % [card.def.nome, sh, allies[0].def.nome])
		else:
			_pick_ally("Escolha criatura para Escudo %d (%s)" % [sh, card.def.nome], func(t: CardInstance):
				if t:
					t.add_shield(sh, 99)
					state().add_log("%s: Escudo %d em %s." % [card.def.nome, sh, t.def.nome])
			)
		return
	# Passivos / 1× turno — não stubam se forem só passivos reconhecíveis
	if h.findn("Uma vez por turno") >= 0 or h.findn("No início do seu turno") >= 0 \
			or h.findn("Enquanto") >= 0 or h.findn("suas criaturas") >= 0:
		state().add_log("%s em campo (efeito contínuo/ativado)." % card.def.nome)
		return
	state().note_stub(card.def.id, h)

func on_kill(killer: CardInstance, _dead: CardInstance) -> void:
	if killer == null:
		return
	var h: String = killer.def.habilidade
	var evo: String = killer.def.evolucao_texto
	var lose: int = _extract_lose_nucleos(h)
	if killer.evolved and evo.findn("perde 200 Núcleos") >= 0:
		lose = 200
	elif killer.evolved and evo.findn("perde 2 Núcleos") >= 0:
		lose = 200
	if lose > 0:
		var opp: PlayerState = state().get_opponent(killer.controller)
		opp.nucleos -= lose
		state().add_log("%s: oponente −%d Núcleos → %d." % [killer.def.nome, lose, opp.nucleos])
		state().check_victory()
	var heal_n: int = _extract_heal_nucleos(h)
	if heal_n > 0:
		_heal_nucleos(state().get_player(killer.controller), heal_n, killer.def.nome)
	# Primordial / escudo ao destruir
	if killer.def.id == "guardiao_dos_ecos__primordial_do_arquivo":
		var shield: int = 500 if killer.evolved else 300
		state().get_player(killer.controller).add_player_shield(shield, 2)
		state().add_log("Primordial do Arquivo: Escudo %d nos Núcleos." % shield)
	# Escudo nos Núcleos se destruir (Suspiro Final etc.) — tratado no feitiço
	if h.findn("Ao destruir criatura") >= 0 or h.findn("Ao destruir") >= 0:
		var m: RegExMatch = _re("(?i)Escudo\\s+(\\d+)\\s+nos\\s+N[uú]cleos").search(h)
		if m:
			var amt: int = int(m.get_string(1))
			state().get_player(killer.controller).add_player_shield(amt, 2)
			state().add_log("%s: Escudo %d nos Núcleos." % [killer.def.nome, amt])
		var atk_m: RegExMatch = _re("(?i)\\+(\\d+)\\s+ATQ").search(h)
		if atk_m and h.findn("Ao destruir") >= 0:
			killer.temp_atk += int(atk_m.get_string(1))
			state().add_log("%s: +%s ATQ até fim do turno." % [killer.def.nome, atk_m.get_string(1)])

func on_ally_destroyed(owner: PlayerState, _dead: CardInstance) -> void:
	for art: CardInstance in owner.all_artifacts():
		var h: String = art.def.habilidade
		if art.def.id == "guardiao_dos_ecos__selo_do_arquivo" or h.findn("criatura sua é destruída") >= 0:
			var m: RegExMatch = _re("(?i)Escudo\\s+(\\d+)\\s+nos\\s+N[uú]cleos").search(h)
			var amt: int = 200 if m == null else int(m.get_string(1))
			owner.add_player_shield(amt, 2)
			state().add_log("%s: Escudo %d nos Núcleos." % [art.def.nome, amt])

func on_start_turn(player: PlayerState) -> void:
	for art: CardInstance in player.all_artifacts():
		if art.def.id == "guardiao_dos_ecos__reliquia_eco":
			var creatures: Array[CardInstance] = player.all_creatures()
			if not creatures.is_empty():
				creatures[0].temp_atk += 50
				state().add_log("Relíquia Eco: +50 ATQ em %s." % creatures[0].def.nome)
			continue
		var h: String = art.def.habilidade
		if h.findn("No início do seu turno") < 0:
			continue
		var sh: RegExMatch = _re("(?i)Escudo\\s+(\\d+)\\s+nos\\s+N[uú]cleos").search(h)
		if sh:
			player.add_player_shield(int(sh.get_string(1)), 1)
			state().add_log("%s: Escudo %s nos Núcleos." % [art.def.nome, sh.get_string(1)])
		var dmg: RegExMatch = _re("(?i)cause\\s+(\\d+)\\s+de\\s+dano\\s+aos\\s+N[uú]cleos").search(h)
		if dmg and h.findn("ou cause") >= 0:
			# Prefer heal DEF if damaged allies exist; else core damage
			var healed := false
			for c: CardInstance in player.all_creatures():
				var mx: int = c.get_defense_max(state())
				if c.current_def < mx:
					_heal(c, 300)
					healed = true
			if not healed:
				var opp: PlayerState = state().get_opponent(player.id)
				var rem: int = opp.absorb_player_shields(int(dmg.get_string(1)))
				opp.nucleos -= rem
				state().add_log("%s: %d aos Núcleos inimigos → %d." % [art.def.nome, rem, opp.nucleos])
				state().check_victory()
		elif h.findn("restaure") >= 0 or h.findn("cure") >= 0:
			for c: CardInstance in player.all_creatures():
				_heal(c, 200)

func on_attack_declare(attacker: CardInstance) -> void:
	if attacker.def.id == "guardiao_dos_ecos__eco_ressonante":
		attacker.next_attack_double = true
		state().add_log("Eco Ressonante: próximo ataque ×2.")
		return
	var h: String = attacker.def.habilidade
	if h.findn("dobro de dano") >= 0 or h.findn("Duplica o dano") >= 0:
		attacker.next_attack_double = true
		state().add_log("%s: ataque ×2." % attacker.def.nome)
	# alvo perde N DEF
	var m: RegExMatch = _re("(?i)perde\\s+(\\d+)\\s+DEF").search(h)
	if m and (h.findn("Ao atacar") >= 0 or h.findn("ao atacar") >= 0 or h.findn("Quando esta criatura ataca") >= 0):
		attacker.set_meta("on_attack_def_debuff", int(m.get_string(1)))

func apply_attack_target_debuff(attacker: CardInstance, target: CardInstance) -> void:
	if attacker == null or target == null:
		return
	if attacker.has_meta("on_attack_def_debuff"):
		var n: int = int(attacker.get_meta("on_attack_def_debuff"))
		target.temp_def -= n
		var mx: int = target.get_defense_max(state())
		if target.current_def > mx:
			target.current_def = mx
		state().add_log("%s: %s −%d DEF até fim do turno." % [attacker.def.nome, target.def.nome, n])
		attacker.remove_meta("on_attack_def_debuff")

# --- Feitiços ---

func needs_ally_target(card_id: String) -> bool:
	var def: CardDefinition = match_ctrl.catalog.try_get(card_id) if match_ctrl.catalog else null
	if def == null:
		return card_id in [
			"guardiao_dos_ecos__pulso_de_runa", "guardiao_dos_ecos__reflexo_curativo"
		]
	return _text_needs_ally(def.habilidade)

func needs_enemy_target(card_id: String) -> bool:
	var def: CardDefinition = match_ctrl.catalog.try_get(card_id) if match_ctrl.catalog else null
	if def == null:
		return false
	return _text_needs_enemy(def.habilidade)

func try_resolve_normal_spell(spell: CardInstance, target: CardInstance) -> bool:
	var player: PlayerState = state().get_player(spell.controller)
	match spell.def.id:
		"guardiao_dos_ecos__pulso_de_runa":
			if target == null:
				return false
			target.add_shield(100, 2)
			state().add_log("Pulso de Runa: Escudo 100 em %s." % target.def.nome)
			return true
		"guardiao_dos_ecos__fragmento_selado":
			_debuff_enemy_def(player, 50)
			return true
		"guardiao_dos_ecos__reflexo_curativo":
			if target == null:
				return false
			_heal(target, 100)
			return true
		"guardiao_dos_ecos__cantico_do_alba":
			for c: CardInstance in player.all_creatures():
				c.temp_atk += 200
				if state().temporal_phase == AetheriaEnums.TemporalPhase.MANHA:
					c.temp_vel += 1
			state().add_log("Cântico do Alba: +200 ATQ aliados.")
			return true
		"guardiao_dos_ecos__arquivo_selado":
			for c: CardInstance in player.all_creatures():
				c.add_shield(700, 2)
			state().add_log("Arquivo Selado: Escudo 700 em aliadas.")
			return true
	if _apply_spell_text(spell, target):
		return true
	state().note_stub(spell.def.id, spell.def.habilidade)
	return true

func try_resolve_response(spell: CardInstance, pending: MatchState.PendingAction, optional_target: CardInstance) -> bool:
	match spell.def.id:
		"guardiao_dos_ecos__indice_protetor":
			if pending == null or pending.type != AetheriaEnums.PendingActionType.ATTACK:
				state().add_log("Índice Protetor: sem ataque para Interromper.")
				return false
			if pending.source_card and pending.source_card.effects_uninterruptible(state()):
				state().add_log("Índice Protetor: não Interrompível (Eclipse).")
				return false
			pending.interrupted = true
			state().add_log("Índice Protetor: Interrompe o ataque!")
			if pending.target_creature:
				pending.target_creature.add_shield(300, 2)
				state().add_log("Escudo 300 em %s." % pending.target_creature.def.nome)
			return true
		"guardiao_dos_ecos__guardiao_arquivo":
			if pending and pending.type == AetheriaEnums.PendingActionType.NORMAL_SPELL:
				pending.interrupted = true
				state().add_log("Guardião Arquivo: Interrompe Feitiço Normal.")
				return true
			var tgt: CardInstance = optional_target
			if tgt == null:
				for c: CardInstance in state().get_player(spell.controller).all_creatures():
					if c.current_def < c.get_defense_max(state()):
						tgt = c
						break
			if tgt:
				_heal(tgt, 1200)
				return true
			state().add_log("Guardião Arquivo: sem efeito aplicável.")
			return true
	return _apply_response_text(spell, pending, optional_target)

func try_once_per_turn(card: CardInstance) -> bool:
	if card.used_once_per_turn:
		return false
	var player: PlayerState = state().get_player(card.controller)
	match card.def.id:
		"guardiao_dos_ecos__arquivista_runico":
			if not card.evolved:
				return false
			match_ctrl.draw_cards(player, 1)
			card.used_once_per_turn = true
			state().add_log("Arquivista Rúnico (evoluído): compra 1.")
			return true
		"guardiao_dos_ecos__guardiao_do_indice":
			var allies: int = 0
			for c: CardInstance in player.all_creatures():
				if c != card and c.def.baralho == "Guardião dos Ecos":
					allies += 1
			if allies < 1:
				state().add_log("Guardião do Índice: precisa de outro do baralho.")
				return false
			var draws: int = 1
			if card.evolved:
				var count: int = 0
				for c: CardInstance in player.all_creatures():
					if c.def.baralho == "Guardião dos Ecos":
						count += 1
				if count >= 2:
					draws = 2
			match_ctrl.draw_cards(player, draws)
			card.used_once_per_turn = true
			state().add_log("Guardião do Índice: compra %d." % draws)
			return true
		"guardiao_dos_ecos__nucleo_guardiao":
			if not player.try_spend_energy(1):
				return false
			match_ctrl.draw_cards(player, 1)
			card.used_once_per_turn = true
			state().add_log("Núcleo Guardião: −1 Energia, compra 1.")
			return true
	# Genérico: artefato "Uma vez por turno"
	if card.def.tipo == AetheriaEnums.CardType.ARTEFATO:
		return _activate_artifact_once(card, player)
	return false

# --- Texto: enter ---

func _apply_enter_text(card: CardInstance) -> bool:
	var h: String = card.def.habilidade
	var handled := false
	# Escudo em si
	if (h.findn("ela ganha") >= 0 or h.findn("ganha") >= 0) and h.findn("Escudo") >= 0 \
			and h.findn("aliada") < 0 and h.findn("todas") < 0:
		var sh: int = _extract_shield_amount(h)
		if sh > 0:
			var turns: int = 2
			if card.evolved and card.def.evolucao_texto.findn("Escudo") >= 0:
				var up: RegExMatch = _re("(?i)Escudo[^0-9]*(\\d+)").search(card.def.evolucao_texto)
				if up:
					sh = int(up.get_string(1))
			card.add_shield(sh, turns)
			state().add_log("%s: Escudo %d (%d turnos)." % [card.def.nome, sh, turns])
			handled = true
	# Escudo em todas aliadas
	if h.findn("todas as suas criaturas") >= 0 and h.findn("Escudo") >= 0:
		var sh2: int = _extract_shield_amount(h)
		if sh2 > 0:
			for c: CardInstance in state().get_player(card.controller).all_creatures():
				c.add_shield(sh2, 2)
			state().add_log("%s: Escudo %d em aliadas." % [card.def.nome, sh2])
			handled = true
	# Escudo em 1 aliada
	elif h.findn("Escudo") >= 0 and (h.findn("1 criatura aliada") >= 0 or h.findn("em 1 criatura") >= 0):
		var sh3: int = _extract_shield_amount(h)
		if sh3 > 0:
			_shield_ally_auto_or_pick(card, sh3)
			handled = true
	# Dano a 1 inimiga
	var dmg: RegExMatch = _re("(?i)cause\\s+(\\d+)\\s+de\\s+dano\\s+a\\s+1\\s+criatura").search(h)
	if dmg:
		_enter_damage_enemy(card, int(dmg.get_string(1)), card.def.nome)
		handled = true
	# Cura DEF
	var heal: RegExMatch = _re("(?i)cure\\s*\\+?(\\d+)\\s*DEF").search(h)
	if heal == null:
		heal = _re("(?i)restaure\\s+at[eé]\\s+(\\d+)\\s+de\\s+DEF").search(h)
	if heal:
		_heal_ally_auto_or_pick(card, int(heal.get_string(1)))
		handled = true
	# Dano aos Núcleos
	var core: RegExMatch = _re("(?i)cause\\s+(\\d+)\\s+(?:de\\s+dano\\s+)?(?:às|aos)\\s+N[uú]cleos").search(h)
	if core:
		var opp: PlayerState = state().get_opponent(card.controller)
		var rem: int = opp.absorb_player_shields(int(core.get_string(1)))
		opp.nucleos -= rem
		state().add_log("%s: %d aos Núcleos → %d." % [card.def.nome, rem, opp.nucleos])
		state().check_victory()
		handled = true
	# Recuperar Núcleos
	var gain: RegExMatch = _re("(?i)recuperar\\s+(\\d+)\\s+N[uú]cleos").search(h)
	if gain:
		# escolha recuperate vs destroy spell — se texto tem "OU", auto recupera núcleos
		if h.findn("OU") >= 0 or h.findn("ou") >= 0:
			_heal_nucleos(state().get_player(card.controller), int(gain.get_string(1)), card.def.nome)
			handled = true
	# Inimigas perdem DEF
	var deb: RegExMatch = _re("(?i)criaturas inimigas perdem\\s+(\\d+)\\s+DEF").search(h)
	if deb:
		_debuff_enemy_def(state().get_player(card.controller), int(deb.get_string(1)))
		handled = true
	# Revive comum (texto)
	if h.findn("Relicário") >= 0 and h.findn("Comum") >= 0 and h.findn("invoque") >= 0:
		_revive_common(card)
		handled = true
	return handled

func _apply_spell_text(spell: CardInstance, target: CardInstance) -> bool:
	var h: String = spell.def.habilidade
	var player: PlayerState = state().get_player(spell.controller)
	var handled := false
	# +ATQ aliados
	var atk: RegExMatch = _re("(?i)\\+(\\d+)\\s+ATQ").search(h)
	if atk and (h.findn("aliados") >= 0 or h.findn("suas criaturas") >= 0 or h.findn("Aumenta o ataque") >= 0):
		var n: int = int(atk.get_string(1))
		for c: CardInstance in player.all_creatures():
			c.temp_atk += n
		state().add_log("%s: +%d ATQ aliados." % [spell.def.nome, n])
		handled = true
	# −DEF inimigas (todas)
	var deb_all: RegExMatch = _re("(?i)(?:inimigas|inimigos).*?(\\d+)\\s+DEF").search(h)
	if deb_all == null:
		deb_all = _re("(?i)perdem\\s+(\\d+)\\s+DEF").search(h)
	if deb_all and h.findn("1 criatura") < 0:
		_debuff_enemy_def(player, int(deb_all.get_string(1)))
		handled = true
	# −DEF 1 inimiga
	if target and target.controller != player.id:
		var deb1: RegExMatch = _re("(?i)perde\\s+(\\d+)\\s+DEF").search(h)
		if deb1 or h.findn("perde") >= 0 and h.findn("DEF") >= 0:
			var n2: int = int(deb1.get_string(1)) if deb1 else _extract_int(h, 50)
			target.temp_def -= n2
			var mx: int = target.get_defense_max(state())
			if target.current_def > mx:
				target.current_def = mx
			state().add_log("%s: %s −%d DEF." % [spell.def.nome, target.def.nome, n2])
			handled = true
		var dmg1: RegExMatch = _re("(?i)cause\\s+(\\d+)\\s+de\\s+dano").search(h)
		if dmg1:
			CombatResolver.deal_effect_damage(state(), target, int(dmg1.get_string(1)), spell.def.nome)
			if target.current_def <= 0 and h.findn("Escudo") >= 0 and h.findn("Núcleos") >= 0:
				var sm: RegExMatch = _re("(?i)Escudo\\s+(\\d+)\\s+nos\\s+N[uú]cleos").search(h)
				if sm:
					player.add_player_shield(int(sm.get_string(1)), 2)
					state().add_log("%s: Escudo %s nos Núcleos." % [spell.def.nome, sm.get_string(1)])
			handled = true
	# Escudo aliada / todas
	if h.findn("Escudo") >= 0:
		var sh: int = _extract_shield_amount(h)
		if sh > 0:
			if h.findn("todas") >= 0:
				for c: CardInstance in player.all_creatures():
					c.add_shield(sh, 2)
				state().add_log("%s: Escudo %d em aliadas." % [spell.def.nome, sh])
				handled = true
			elif target and target.controller == player.id:
				target.add_shield(sh, 2)
				state().add_log("%s: Escudo %d em %s." % [spell.def.nome, sh, target.def.nome])
				handled = true
			elif h.findn("Núcleos") >= 0:
				player.add_player_shield(sh, 1 if h.findn("fim do turno") >= 0 else 2)
				state().add_log("%s: Escudo %d nos Núcleos." % [spell.def.nome, sh])
				handled = true
	# Cura DEF
	if target and (h.findn("restaure") >= 0 or h.findn("cure") >= 0) and h.findn("DEF") >= 0:
		var hm: RegExMatch = _re("(?i)(\\d+)").search(h)
		if hm:
			_heal(target, int(hm.get_string(1)))
			handled = true
	# Cure Núcleos
	var cn: int = _extract_heal_nucleos(h)
	if cn > 0:
		_heal_nucleos(player, cn, spell.def.nome)
		handled = true
	# Destrói artefato inimigo
	if h.findn("Destrua 1 Artefato") >= 0 or h.findn("destruir 1 Artefato") >= 0:
		var opp: PlayerState = state().get_opponent(player.id)
		for i in range(2):
			if opp.support[i] != null:
				var art: CardInstance = opp.support[i]
				opp.support[i] = null
				opp.reliquary.append(art)
				state().add_log("%s destrói artefato %s." % [spell.def.nome, art.def.nome])
				handled = true
				break
	# +ATQ se destruiu artefato / buff
	if handled and atk and h.findn("Artefato") >= 0:
		var n3: int = int(atk.get_string(1))
		for c: CardInstance in player.all_creatures():
			c.temp_atk += n3
		state().add_log("%s: +%d ATQ aliados." % [spell.def.nome, n3])
	# Destrói criatura com DEF <= N
	var kill: RegExMatch = _re("(?i)DEF atual\\s*<=\\s*(\\d+)").search(h)
	if kill:
		var lim: int = int(kill.get_string(1))
		if target and target.current_def <= lim:
			CombatResolver.deal_effect_damage(state(), target, target.current_def + target.total_shield(), spell.def.nome)
			handled = true
		else:
			# auto: menor DEF elegível
			for c: CardInstance in state().get_opponent(player.id).all_creatures():
				if c.current_def <= lim:
					CombatResolver.deal_effect_damage(state(), c, c.current_def + c.total_shield(), spell.def.nome)
					handled = true
					break
	return handled

func _apply_response_text(spell: CardInstance, pending: MatchState.PendingAction, optional_target: CardInstance) -> bool:
	var h: String = spell.def.habilidade
	var player: PlayerState = state().get_player(spell.controller)
	var did := false
	if spell.def.has_interrompe() and pending:
		if pending.source_card and pending.source_card.effects_uninterruptible(state()):
			state().add_log("%s: alvo não Interrompível." % spell.def.nome)
			return false
		# Resposta só ataque a núcleos?
		if h.findn("ataque a Núcleos") >= 0 or h.findn("ataque aos Núcleos") >= 0:
			if pending.type != AetheriaEnums.PendingActionType.ATTACK or not pending.target_cores:
				state().add_log("%s: só contra ataque aos Núcleos." % spell.def.nome)
				return false
		if h.findn("invocação") >= 0 and pending.type != AetheriaEnums.PendingActionType.SUMMON:
			state().add_log("%s: sem invocação para Interromper." % spell.def.nome)
			return false
		if h.findn("Feitiço") >= 0 and h.findn("Interrompe 1 Feitiço") >= 0:
			if pending.type != AetheriaEnums.PendingActionType.NORMAL_SPELL:
				if h.findn("ataque") < 0 and h.findn("invocação") < 0:
					state().add_log("%s: sem Feitiço para Interromper." % spell.def.nome)
					return false
		pending.interrupted = true
		state().add_log("%s: Interrompe!" % spell.def.nome)
		did = true
		# oponente/invocador perde núcleos
		var lose: int = _extract_lose_nucleos(h)
		if lose > 0 and pending.actor != player.id:
			var victim: PlayerState = state().get_player(pending.actor)
			victim.nucleos -= lose
			state().add_log("%s: −%d Núcleos → %d." % [victim.name, lose, victim.nucleos])
			state().check_victory()
		# dano no atacante
		var ad: RegExMatch = _re("(?i)atacante sofre\\s+(\\d+)").search(h)
		if ad and pending.source_card:
			CombatResolver.deal_effect_damage(state(), pending.source_card, int(ad.get_string(1)), spell.def.nome)
		# ataque perde N dano — approximate by temp_atk reduction
		var lose_atk: RegExMatch = _re("(?i)perde\\s+(\\d+)\\s+de\\s+dano").search(h)
		if lose_atk and pending.source_card and not pending.interrupted:
			pending.source_card.temp_atk -= int(lose_atk.get_string(1))
	# Escudo em aliada
	if h.findn("Escudo") >= 0:
		var sh: int = _extract_shield_amount(h)
		if sh > 0:
			if h.findn("Núcleos") >= 0:
				player.add_player_shield(sh, 1)
				state().add_log("%s: Escudo %d nos Núcleos." % [spell.def.nome, sh])
				did = true
			else:
				var tgt: CardInstance = optional_target
				if tgt == null and pending and pending.target_creature and pending.target_creature.controller == player.id:
					tgt = pending.target_creature
				if tgt == null:
					var allies: Array[CardInstance] = player.all_creatures()
					if not allies.is_empty():
						tgt = allies[0]
				if tgt:
					tgt.add_shield(sh, 2)
					state().add_log("%s: Escudo %d em %s." % [spell.def.nome, sh, tgt.def.nome])
					did = true
	var cn: int = _extract_heal_nucleos(h)
	if cn > 0:
		_heal_nucleos(player, cn, spell.def.nome)
		did = true
	if h.findn("Compre 1") >= 0 or h.findn("compre 1") >= 0:
		match_ctrl.draw_cards(player, 1)
		did = true
	if not did:
		state().note_stub(spell.def.id, h)
		return spell.def.has_interrompe() # interrupt already applied counts as success
	return true

func _activate_artifact_once(card: CardInstance, player: PlayerState) -> bool:
	var h: String = card.def.habilidade
	if h.findn("Uma vez por turno") < 0 and h.findn("Uma vez por jogo") < 0:
		return false
	# +ATQ a 1 criatura
	var atk: RegExMatch = _re("(?i)\\+(\\d+)\\s+ATQ").search(h)
	if atk:
		var n: int = int(atk.get_string(1))
		var allies: Array[CardInstance] = player.all_creatures()
		if allies.is_empty():
			return false
		var tgt: CardInstance = allies[0]
		for c in allies:
			if c.get_attack(state()) > tgt.get_attack(state()):
				tgt = c
		tgt.temp_atk += n
		card.used_once_per_turn = true
		state().add_log("%s: +%d ATQ em %s." % [card.def.nome, n, tgt.def.nome])
		return true
	# próximo ataque ×2
	if h.findn("duplicado") >= 0 or h.findn("dobro") >= 0:
		var allies2: Array[CardInstance] = player.all_creatures()
		if allies2.is_empty():
			return false
		allies2[0].next_attack_double = true
		card.used_once_per_turn = true
		state().add_log("%s: próximo ataque de %s ×2." % [card.def.nome, allies2[0].def.nome])
		return true
	# Escudo em 1
	var sh: int = _extract_shield_amount(h)
	if sh > 0:
		var allies3: Array[CardInstance] = player.all_creatures()
		if allies3.is_empty():
			return false
		allies3[0].add_shield(sh, 2)
		card.used_once_per_turn = true
		state().add_log("%s: Escudo %d em %s." % [card.def.nome, sh, allies3[0].def.nome])
		return true
	# Esperança Eterna — once per game low núcleos
	if h.findn("Uma vez por jogo") >= 0 and h.findn("Núcleos") >= 0:
		if player.nucleos <= 500:
			player.nucleos = mini(2000, 1000)
			card.used_once_per_turn = true # reuse flag as once
			state().add_log("%s: Núcleos → %d." % [card.def.nome, player.nucleos])
			return true
		state().add_log("%s: condição de Núcleos não atendida." % card.def.nome)
		return false
	# Transbordo neste turno
	if h.findn("Transbordo") >= 0:
		var allies4: Array[CardInstance] = player.all_creatures()
		if allies4.is_empty():
			return false
		allies4[0].next_attack_transbordo = true
		card.used_once_per_turn = true
		state().add_log("%s: %s ganha Transbordo neste ataque." % [card.def.nome, allies4[0].def.nome])
		return true
	return false

# --- helpers ---

func _revive_common(source: CardInstance) -> void:
	var player: PlayerState = state().get_player(source.controller)
	var slot: int = player.first_free_creature_slot()
	if slot < 0:
		state().add_log("%s: sem zona livre." % source.def.nome)
		return
	var pick: CardInstance = null
	for i in range(player.reliquary.size() - 1, -1, -1):
		var c: CardInstance = player.reliquary[i]
		if c.def.tipo == AetheriaEnums.CardType.CRIATURA and c.def.classe == AetheriaEnums.CardClass.COMUM:
			pick = c
			player.reliquary.remove_at(i)
			break
	if pick == null:
		state().add_log("%s: nenhuma Comum no Relicário." % source.def.nome)
		return
	pick.controller = source.controller
	pick.current_def = pick.get_defense_max(state())
	pick.summoned_this_turn = true
	pick.has_impeto = source.evolved
	pick.clear_temp()
	player.creatures[slot] = pick
	state().add_log("%s: revive %s em C%d." % [source.def.nome, pick.def.nome, slot + 1])

func _enter_damage_enemy(card: CardInstance, amount: int, label: String) -> void:
	var enemies: Array[CardInstance] = state().get_opponent(card.controller).all_creatures()
	if enemies.is_empty():
		state().add_log("%s: sem criatura inimiga." % label)
	elif enemies.size() == 1:
		CombatResolver.deal_effect_damage(state(), enemies[0], amount, label)
	else:
		match_ctrl.request_enemy_target("%s: escolha criatura inimiga (%d dano)" % [label, amount], func(t: CardInstance):
			if t:
				CombatResolver.deal_effect_damage(state(), t, amount, label)
		)

func _shield_ally_auto_or_pick(source: CardInstance, amount: int) -> void:
	var allies: Array[CardInstance] = state().get_player(source.controller).all_creatures()
	# prefer other than self if multiple
	var opts: Array[CardInstance] = []
	for c in allies:
		if c != source:
			opts.append(c)
	if opts.is_empty():
		opts = allies
	if opts.is_empty():
		return
	if opts.size() == 1:
		opts[0].add_shield(amount, 2)
		state().add_log("%s: Escudo %d em %s." % [source.def.nome, amount, opts[0].def.nome])
	else:
		_pick_ally("Escolha aliada para Escudo %d" % amount, func(t: CardInstance):
			if t:
				t.add_shield(amount, 2)
				state().add_log("%s: Escudo %d em %s." % [source.def.nome, amount, t.def.nome])
		)

func _heal_ally_auto_or_pick(source: CardInstance, amount: int) -> void:
	var allies: Array[CardInstance] = state().get_player(source.controller).all_creatures()
	var injured: Array[CardInstance] = []
	for c in allies:
		if c.current_def < c.get_defense_max(state()):
			injured.append(c)
	if injured.is_empty():
		state().add_log("%s: ninguém com DEF perdida." % source.def.nome)
		return
	if injured.size() == 1:
		_heal(injured[0], amount)
	else:
		_pick_ally("Escolha aliada para curar %d" % amount, func(t: CardInstance):
			if t:
				_heal(t, amount)
		)

func _pick_ally(prompt: String, cb: Callable) -> void:
	# Reusa fluxo de alvo: se IA, pega a mais ferida
	if match_ctrl.is_ai_turn_to_act():
		var p: PlayerState = state().active()
		var best: CardInstance = null
		for c in p.all_creatures():
			if best == null or c.current_def < best.current_def:
				best = c
		cb.call(best)
		return
	state().add_log(prompt)
	match_ctrl.request_ally_target(cb)

func _debuff_enemy_def(player: PlayerState, amount: int) -> void:
	for c: CardInstance in state().get_opponent(player.id).all_creatures():
		c.temp_def -= amount
		var mx: int = c.get_defense_max(state())
		if c.current_def > mx:
			c.current_def = maxi(0, mx)
	state().add_log("Inimigas −%d DEF até fim do turno." % amount)

func _heal(c: CardInstance, amount: int) -> void:
	var mx: int = c.get_defense_max(state())
	var before: int = c.current_def
	c.current_def = mini(mx, c.current_def + amount)
	state().add_log("Cura %s: %d → %d (máx %d)." % [c.def.nome, before, c.current_def, mx])

func _heal_nucleos(p: PlayerState, amount: int, label: String) -> void:
	var before: int = p.nucleos
	p.nucleos = mini(2000, p.nucleos + amount)
	state().add_log("%s: Núcleos %d → %d." % [label, before, p.nucleos])

func _text_needs_ally(h: String) -> bool:
	if h.findn("1 criatura aliada") >= 0:
		return true
	if h.findn("Escolha 1 criatura aliada") >= 0:
		return true
	if h.findn("restaure") >= 0 and h.findn("DEF") >= 0 and h.findn("todas") < 0:
		return true
	if h.findn("cure") >= 0 and h.findn("DEF") >= 0 and h.findn("todas") < 0 and h.findn("Núcleos") < 0:
		return true
	if h.findn("Escudo") >= 0 and h.findn("1 criatura") >= 0 and h.findn("inimiga") < 0 and h.findn("Núcleos") < 0:
		return true
	return false

func _text_needs_enemy(h: String) -> bool:
	if h.findn("1 criatura inimiga") >= 0:
		return true
	if h.findn("Escolha 1 criatura inimiga") >= 0:
		return true
	if h.findn("Destrua 1 criatura inimiga") >= 0:
		return true
	return false

func _extract_shield_amount(h: String) -> int:
	var m: RegExMatch = _re("(?i)Escudo\\s+(\\d+)").search(h)
	if m:
		return int(m.get_string(1))
	m = _re("(?i)ganha\\s+(\\d+)\\s+de\\s+Escudo").search(h)
	if m:
		return int(m.get_string(1))
	return -1

func _extract_lose_nucleos(h: String) -> int:
	var m: RegExMatch = _re("(?i)perde\\s+(\\d+)\\s+N[uú]cleos?").search(h)
	if m:
		return int(m.get_string(1))
	return -1

func _extract_heal_nucleos(h: String) -> int:
	var m: RegExMatch = _re("(?i)(?:Cure|cure|recuperar)\\s*\\+?(\\d+)\\s+N[uú]cleos?").search(h)
	if m:
		return int(m.get_string(1))
	return -1

func _extract_int(h: String, fallback: int) -> int:
	var m: RegExMatch = _re("(\\d+)").search(h)
	return int(m.get_string(1)) if m else fallback

func _re(pattern: String) -> RegEx:
	var r := RegEx.new()
	r.compile(pattern)
	return r
