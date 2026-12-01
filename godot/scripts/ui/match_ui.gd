extends Control
class_name MatchUI

## Mesa TCG: oponente em cima, você embaixo. Escala vertical para caber na janela.

var match_ctrl: MatchController

var _hint: Label
var _hint_panel: PanelContainer
var _p2_stats: Label
var _p1_stats: Label
var _p2_reliq: Button
var _p1_reliq: Button
var _phase_banner: Label
var _phase_panel: PanelContainer
var _hand_label: Label
var _hand_wrap: PanelContainer
var _log: RichTextLabel
var _log_panel: PanelContainer
var _board: VBoxContainer
var _spacer: Control

var _p2_creatures: HBoxContainer
var _p2_support: HBoxContainer
var _p1_creatures: HBoxContainer
var _p1_support: HBoxContainer
var _hand_row: HBoxContainer
var _hover_reliquary_owner: int = -1

var _btn_mulligan: Button
var _btn_battle: Button
var _btn_cores: Button
var _btn_end: Button
var _btn_pass_resp: Button
var _btn_pass_int: Button
var _btn_evolve: Button
var _btn_fuse: Button
var _btn_restart: Button
var _btn_restart_cpu: Button
var _diff_option: OptionButton

var _detail: PanelContainer
var _detail_title: Label
var _detail_body: RichTextLabel
var _hover_card: CardInstance = null

## Tamanhos de design (cabem em ~900px com escala 1). Escala reduz se a janela for menor.
const FIELD_W := 100.0
const FIELD_H := 100.0
const SUPPORT_H := 62.0
const HAND_W := 118.0
const HAND_H := 158.0
const HAND_AREA_H := 172.0
const DETAIL_W := 340.0
const DESIGN_H := 900.0

var _field_w: float = FIELD_W
var _field_h: float = FIELD_H
var _support_h: float = SUPPORT_H
var _hand_w: float = HAND_W
var _hand_h: float = HAND_H
var _hand_area_h: float = HAND_AREA_H
var _layout_scale: float = 1.0

const COL_CARD_BG := Color(0.96, 0.94, 0.88)
const COL_CARD_TEXT := Color(0.08, 0.09, 0.1)
const COL_EMPTY_BG := Color(0.18, 0.32, 0.26)
const COL_EMPTY_BORDER := Color(0.45, 0.65, 0.55)

func bind(ctrl: MatchController) -> void:
	match_ctrl = ctrl
	match_ctrl.state_changed.connect(refresh)
	_build()
	_apply_layout_scale()
	refresh()

func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED:
		var prev: float = _layout_scale
		_apply_layout_scale()
		# Só reconstrói cartas se a escala mudou de verdade (evita loop no resize).
		if match_ctrl != null and match_ctrl.state != null and absf(prev - _layout_scale) > 0.02:
			refresh()

func _process(_delta: float) -> void:
	if _detail != null and _detail.visible and (_hover_card != null or _hover_reliquary_owner >= 0):
		_place_detail_near_mouse()

func _build() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_PASS
	clip_contents = true

	var bg := ColorRect.new()
	bg.color = Color(0.08, 0.18, 0.14)
	bg.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 8)
	margin.add_theme_constant_override("margin_right", 8)
	margin.add_theme_constant_override("margin_top", 4)
	margin.add_theme_constant_override("margin_bottom", 4)
	add_child(margin)

	var root := HBoxContainer.new()
	root.size_flags_horizontal = SIZE_EXPAND_FILL
	root.size_flags_vertical = SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 8)
	margin.add_child(root)

	_board = VBoxContainer.new()
	_board.size_flags_horizontal = SIZE_EXPAND_FILL
	_board.size_flags_vertical = SIZE_EXPAND_FILL
	_board.size_flags_stretch_ratio = 3.5
	_board.add_theme_constant_override("separation", 2)
	root.add_child(_board)

	_hint = _big_label("", 15, Color(1, 0.95, 0.55))
	_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.custom_minimum_size = Vector2(0, 32)
	_hint_panel = _panel(_hint, Color(0.12, 0.1, 0.05, 0.9))
	_board.add_child(_hint_panel)

	# CPU espelhado: suporte (longe) → criaturas (perto do centro)
	_board.add_child(_make_player_hud(false))
	_board.add_child(_zone_title("CPU — suporte (artefatos)"))
	_p2_support = _slot_row(SUPPORT_H)
	_board.add_child(_p2_support)
	_board.add_child(_zone_title("CPU — criaturas"))
	_p2_creatures = _slot_row(FIELD_H)
	_board.add_child(_p2_creatures)

	_phase_banner = _big_label("", 13, Color(0.85, 0.95, 1))
	_phase_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_phase_banner.custom_minimum_size = Vector2(0, 20)
	_phase_panel = _panel(_phase_banner, Color(0.05, 0.08, 0.14, 0.92))
	_board.add_child(_phase_panel)

	# Você: criaturas (perto do centro) → suporte → mão
	_board.add_child(_zone_title("VOCÊ — criaturas"))
	_p1_creatures = _slot_row(FIELD_H)
	_board.add_child(_p1_creatures)
	_board.add_child(_zone_title("VOCÊ — suporte (artefatos)"))
	_p1_support = _slot_row(SUPPORT_H)
	_board.add_child(_p1_support)
	_board.add_child(_make_player_hud(true))

	# Espaço sobrando (só se a altura permitir)
	_spacer = Control.new()
	_spacer.size_flags_vertical = SIZE_EXPAND_FILL
	_spacer.custom_minimum_size = Vector2(0, 0)
	_board.add_child(_spacer)

	_hand_label = _big_label("SUA MÃO", 12, Color(1, 1, 0.85))
	_board.add_child(_hand_label)

	_hand_wrap = PanelContainer.new()
	_hand_wrap.custom_minimum_size = Vector2(0, HAND_AREA_H)
	_hand_wrap.size_flags_vertical = 0
	_hand_wrap.size_flags_horizontal = SIZE_EXPAND_FILL
	var hand_sb := StyleBoxFlat.new()
	hand_sb.bg_color = Color(0.05, 0.1, 0.08, 0.85)
	hand_sb.set_corner_radius_all(8)
	hand_sb.content_margin_left = 4
	hand_sb.content_margin_right = 4
	hand_sb.content_margin_top = 4
	hand_sb.content_margin_bottom = 4
	_hand_wrap.add_theme_stylebox_override("panel", hand_sb)
	_board.add_child(_hand_wrap)

	var hand_scroll := ScrollContainer.new()
	hand_scroll.size_flags_horizontal = SIZE_EXPAND_FILL
	hand_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	hand_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	hand_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_hand_wrap.add_child(hand_scroll)

	_hand_row = HBoxContainer.new()
	_hand_row.add_theme_constant_override("separation", 6)
	_hand_row.alignment = BoxContainer.ALIGNMENT_CENTER
	_hand_row.custom_minimum_size = Vector2(0, HAND_H)
	hand_scroll.add_child(_hand_row)

	# Lateral
	var side := VBoxContainer.new()
	side.custom_minimum_size = Vector2(300, 0)
	side.size_flags_vertical = SIZE_EXPAND_FILL
	side.size_flags_horizontal = 0
	side.add_theme_constant_override("separation", 5)
	root.add_child(side)

	side.add_child(_zone_title("AÇÕES"))
	_btn_mulligan = _action(side, "Confirmar Mulligan", func(): match_ctrl.confirm_mulligan())
	_btn_battle = _action(side, "Ir para Batalha", func(): match_ctrl.pass_to_battle())
	_btn_cores = _action(side, "Atacar Núcleos", func(): match_ctrl.select_attack_cores())
	_btn_evolve = _action(side, "Evoluir marcada", func(): match_ctrl.request_evolve_selected())
	_btn_fuse = _action(side, "Fundir marcada", func(): match_ctrl.request_fuse_selected())
	_btn_pass_resp = _action(side, "Passar Resposta", func(): match_ctrl.pass_response())
	_btn_pass_int = _action(side, "Não interceptar", func(): match_ctrl.pass_intercept())
	_btn_end = _action(side, "Encerrar batalha/turno", func():
		if match_ctrl.state.phase == AetheriaEnums.TurnPhase.BATTLE:
			match_ctrl.end_battle()
		elif match_ctrl.state.phase == AetheriaEnums.TurnPhase.MAIN:
			# Sem quem ataque: encerra o turno; senão vai à batalha.
			if match_ctrl.can_enter_battle():
				match_ctrl.pass_to_battle()
			else:
				match_ctrl.end_turn()
	)

	side.add_child(_zone_title("PARTIDA"))
	var diff_row := HBoxContainer.new()
	diff_row.add_theme_constant_override("separation", 6)
	var diff_lbl := Label.new()
	diff_lbl.text = "CPU:"
	diff_lbl.add_theme_font_size_override("font_size", 12)
	diff_lbl.add_theme_color_override("font_color", Color(0.85, 0.9, 0.85))
	diff_row.add_child(diff_lbl)
	_diff_option = OptionButton.new()
	_diff_option.add_item("Fácil", AetheriaEnums.AiDifficulty.EASY)
	_diff_option.add_item("Normal", AetheriaEnums.AiDifficulty.NORMAL)
	_diff_option.add_item("Difícil", AetheriaEnums.AiDifficulty.HARD)
	_diff_option.select(AetheriaEnums.AiDifficulty.NORMAL)
	_diff_option.size_flags_horizontal = SIZE_EXPAND_FILL
	_diff_option.item_selected.connect(func(idx: int):
		match_ctrl.set_ai_difficulty(_diff_option.get_item_id(idx))
	)
	diff_row.add_child(_diff_option)
	side.add_child(diff_row)
	_btn_restart = _action(side, "Reiniciar partida", func(): match_ctrl.restart_same_matchup())
	_btn_restart_cpu = _action(side, "Nova CPU (lore aleatório)", func(): match_ctrl.restart_random_cpu())

	var help := Label.new()
	help.text = "Passe o mouse na carta para ver detalhes.\nAzul=criatura · Vermelho=feitiço · Dourado=artefato"
	help.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	help.add_theme_font_size_override("font_size", 11)
	help.add_theme_color_override("font_color", Color(0.75, 0.82, 0.75))
	side.add_child(help)

	side.add_child(_zone_title("HISTÓRICO"))
	_log = RichTextLabel.new()
	_log.size_flags_horizontal = SIZE_EXPAND_FILL
	_log.size_flags_vertical = SIZE_EXPAND_FILL
	_log.scroll_following = true
	_log.fit_content = false
	_log.bbcode_enabled = true
	_log.selection_enabled = true
	_log.add_theme_font_size_override("normal_font_size", 12)
	_log.add_theme_color_override("default_color", Color(0.88, 0.92, 0.86))
	_log_panel = _panel(_log, Color(0.04, 0.07, 0.06, 0.95))
	_log_panel.size_flags_vertical = SIZE_EXPAND_FILL
	_log_panel.size_flags_stretch_ratio = 2.5
	_log_panel.custom_minimum_size = Vector2(0, 120)
	side.add_child(_log_panel)

	_build_detail_popup()

func _apply_layout_scale() -> void:
	if _board == null or _hand_wrap == null:
		return
	var h: float = get_viewport_rect().size.y
	if h <= 1.0:
		return
	# Escala para caber a mesa inteira (janela menor / aba Game do editor).
	_layout_scale = clampf((h - 12.0) / DESIGN_H, 0.55, 1.0)
	_field_w = FIELD_W * _layout_scale
	_field_h = FIELD_H * _layout_scale
	_support_h = SUPPORT_H * _layout_scale
	_hand_w = HAND_W * _layout_scale
	_hand_h = HAND_H * _layout_scale
	_hand_area_h = HAND_AREA_H * _layout_scale

	_board.add_theme_constant_override("separation", maxi(1, int(round(2.0 * _layout_scale))))
	if _hint:
		_hint.custom_minimum_size = Vector2(0, 28.0 * _layout_scale)
		_hint.add_theme_font_size_override("font_size", maxi(11, int(round(15.0 * _layout_scale))))
	if _phase_banner:
		_phase_banner.custom_minimum_size = Vector2(0, 18.0 * _layout_scale)
		_phase_banner.add_theme_font_size_override("font_size", maxi(10, int(round(13.0 * _layout_scale))))
	if _hand_label:
		_hand_label.add_theme_font_size_override("font_size", maxi(10, int(round(12.0 * _layout_scale))))
	if _p2_support:
		_p2_support.custom_minimum_size = Vector2(0, _support_h)
	if _p1_support:
		_p1_support.custom_minimum_size = Vector2(0, _support_h)
	if _p2_creatures:
		_p2_creatures.custom_minimum_size = Vector2(0, _field_h)
	if _p1_creatures:
		_p1_creatures.custom_minimum_size = Vector2(0, _field_h)
	_hand_wrap.custom_minimum_size = Vector2(0, _hand_area_h)
	if _hand_row:
		_hand_row.custom_minimum_size = Vector2(0, _hand_h)
	if _p1_reliq:
		_p1_reliq.custom_minimum_size = Vector2(76.0 * _layout_scale, 42.0 * _layout_scale)
	if _p2_reliq:
		_p2_reliq.custom_minimum_size = Vector2(76.0 * _layout_scale, 42.0 * _layout_scale)
	if _log_panel:
		_log_panel.custom_minimum_size = Vector2(0, 100.0 * _layout_scale)

func _make_player_hud(is_self: bool) -> PanelContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	row.size_flags_horizontal = SIZE_EXPAND_FILL

	var stats := _big_label("", 14, Color(0.75, 0.92, 1) if is_self else Color(1, 0.78, 0.78))
	stats.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	stats.size_flags_horizontal = SIZE_EXPAND_FILL
	row.add_child(stats)

	var reliq := Button.new()
	reliq.text = "Relicário\n0"
	reliq.custom_minimum_size = Vector2(76, 42)
	reliq.add_theme_font_size_override("font_size", 11)
	reliq.focus_mode = Control.FOCUS_NONE
	var owner_id: int = AetheriaEnums.PlayerId.P1 if is_self else AetheriaEnums.PlayerId.P2
	reliq.mouse_entered.connect(func(): _show_reliquary_detail(owner_id))
	reliq.mouse_exited.connect(func(): _hide_reliquary_detail(owner_id))
	row.add_child(reliq)

	if is_self:
		_p1_stats = stats
		_p1_reliq = reliq
		return _panel(row, Color(0.06, 0.12, 0.22, 0.75))
	_p2_stats = stats
	_p2_reliq = reliq
	return _panel(row, Color(0.22, 0.08, 0.08, 0.75))

func _show_reliquary_detail(owner_id: int) -> void:
	if match_ctrl == null or match_ctrl.state == null:
		return
	_hover_reliquary_owner = owner_id
	_hover_card = null
	var p: PlayerState = match_ctrl.state.get_player(owner_id)
	var who: String = "Você" if owner_id == AetheriaEnums.PlayerId.P1 else "CPU"
	_detail_title.text = "Relicário — %s (%d)" % [who, p.reliquary.size()]
	if p.reliquary.is_empty():
		_detail_body.text = "(vazio)"
	else:
		var lines: PackedStringArray = []
		# Mais recentes no topo
		for i in range(p.reliquary.size() - 1, -1, -1):
			var c: CardInstance = p.reliquary[i]
			var tip: String = _tipo(c)
			var extra := ""
			if c.def.tipo == AetheriaEnums.CardType.CRIATURA:
				extra = "  ·  %d/%d/%d" % [c.def.ataque, c.def.defesa, c.def.velocidade]
			lines.append("• %s  [%s · %s · E%d]%s" % [
				c.def.nome, tip, _classe_name(c.def.classe), c.def.custo, extra
			])
		_detail_body.text = "\n".join(lines)
	_detail.visible = true
	_place_detail_near_mouse()

func _hide_reliquary_detail(owner_id: int) -> void:
	if _hover_reliquary_owner == owner_id:
		_hover_reliquary_owner = -1
		_detail.visible = false

func _update_reliquary_buttons() -> void:
	var s: MatchState = match_ctrl.state
	var p1: PlayerState = s.get_player(AetheriaEnums.PlayerId.P1)
	var p2: PlayerState = s.get_player(AetheriaEnums.PlayerId.P2)
	if _p1_reliq:
		_p1_reliq.text = "Relicário\n%d" % p1.reliquary.size()
	if _p2_reliq:
		_p2_reliq.text = "Relicário\n%d" % p2.reliquary.size()

func _build_detail_popup() -> void:
	_detail = PanelContainer.new()
	_detail.visible = false
	_detail.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_detail.z_index = 100
	_detail.custom_minimum_size = Vector2(DETAIL_W, 0)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.98, 0.96, 0.9, 0.98)
	sb.border_color = Color(0.2, 0.35, 0.55)
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(12)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	sb.shadow_color = Color(0, 0, 0, 0.45)
	sb.shadow_size = 10
	_detail.add_theme_stylebox_override("panel", sb)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 6)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_detail.add_child(v)

	_detail_title = Label.new()
	_detail_title.add_theme_font_size_override("font_size", 18)
	_detail_title.add_theme_color_override("font_color", Color(0.08, 0.1, 0.12))
	_detail_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_detail_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(_detail_title)

	_detail_body = RichTextLabel.new()
	_detail_body.bbcode_enabled = false
	_detail_body.fit_content = true
	_detail_body.scroll_active = false
	_detail_body.custom_minimum_size = Vector2(DETAIL_W - 24, 0)
	_detail_body.add_theme_font_size_override("normal_font_size", 13)
	_detail_body.add_theme_color_override("default_color", Color(0.12, 0.14, 0.16))
	_detail_body.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(_detail_body)

	add_child(_detail)

func _bind_hover(b: BaseButton, card: CardInstance) -> void:
	if card == null:
		return
	b.mouse_entered.connect(func(): _show_card_detail(card))
	b.mouse_exited.connect(func(): _hide_card_detail(card))

func _show_card_detail(card: CardInstance) -> void:
	_hover_reliquary_owner = -1
	_hover_card = card
	_detail_title.text = card.def.nome
	_detail_body.text = _format_full_card(card)
	_detail.visible = true
	_place_detail_near_mouse()

func _hide_card_detail(card: CardInstance) -> void:
	if _hover_card == card:
		_hover_card = null
		if _hover_reliquary_owner < 0:
			_detail.visible = false

func _place_detail_near_mouse() -> void:
	var vp: Vector2 = get_viewport_rect().size
	var want: Vector2 = _detail.get_combined_minimum_size()
	want.x = maxf(want.x, DETAIL_W)
	want.y = maxf(want.y, 160.0)
	var pos: Vector2 = get_local_mouse_position() + Vector2(20, 16)
	if pos.x + want.x > vp.x - 8:
		pos.x = get_local_mouse_position().x - want.x - 16
	if pos.y + want.y > vp.y - 8:
		pos.y = vp.y - want.y - 8
	pos.x = maxf(8, pos.x)
	pos.y = maxf(8, pos.y)
	_detail.position = pos
	_detail.size = want

func _format_full_card(card: CardInstance) -> String:
	var d: CardDefinition = card.def
	var lines: PackedStringArray = []
	lines.append("Baralho: %s" % d.baralho)
	lines.append("Tipo: %s   |   Classe: %s" % [_tipo(card), _classe_name(d.classe)])
	lines.append("Afinidade: %s   |   Timing: %s" % [_afinidade_name(d.afinidade), "Resposta" if d.is_response() else "Normal"])
	lines.append("Custo: %d Energia%s" % [d.custo, " de Resposta" if d.is_response() else ""])
	if d.tipo == AetheriaEnums.CardType.CRIATURA:
		var atk: int = card.get_attack(match_ctrl.state) if match_ctrl.state else d.ataque
		var vel: int = card.get_speed(match_ctrl.state) if match_ctrl.state else d.velocidade
		lines.append("")
		lines.append("ATQ %d   DEF %d (máx base %d)   VEL %d" % [atk, card.current_def, d.defesa, vel])
		if card.total_shield() > 0:
			lines.append("Escudo na criatura: %d" % card.total_shield())
		var flags: PackedStringArray = []
		if card.has_impeto or d.has_impeto_base():
			flags.append("Ímpeto")
		if card.has_transbordo or d.has_transbordo_base():
			flags.append("Transbordo")
		if card.evolved:
			flags.append("Evoluída")
		if card.fused:
			flags.append("Fundida")
		if card.summoned_this_turn:
			flags.append("Invocada neste turno")
		if card.def.has_evolucao() and not card.evolved:
			flags.append("Pode evoluir (%s)" % _evo_name(card.def.evolucao_categoria))
		if card.def.fusion_kind() != AetheriaEnums.FusionKind.NONE and not card.fused:
			flags.append("Pode fundir")
		if not flags.is_empty():
			lines.append("Flags: %s" % ", ".join(flags))
	lines.append("")
	lines.append("Habilidade:")
	lines.append(d.habilidade if d.habilidade != "" else "(nenhuma)")
	if d.has_evolucao():
		lines.append("")
		lines.append("Evolução (%s):" % _evo_name(d.evolucao_categoria))
		lines.append(d.evolucao_texto if d.evolucao_texto != "" else "(ver regras)")
	if d.fusao_permite or d.fusao_texto != "":
		lines.append("")
		lines.append("Fusão: %s" % d.fusao_texto)
	if d.lore != "":
		lines.append("")
		lines.append("Lore:")
		lines.append(d.lore)
	return "\n".join(lines)

func _classe_name(c: int) -> String:
	match c:
		AetheriaEnums.CardClass.RARA: return "Rara"
		AetheriaEnums.CardClass.EPICA: return "Épica"
		AetheriaEnums.CardClass.LENDARIA: return "Lendária"
	return "Comum"

func _afinidade_name(a: int) -> String:
	match a:
		AetheriaEnums.Afinidade.TARDE: return "Tarde"
		AetheriaEnums.Afinidade.NOITE: return "Noite"
		AetheriaEnums.Afinidade.ECLIPSE: return "Eclipse"
	return "Manhã"

func _evo_name(e: int) -> String:
	match e:
		AetheriaEnums.EvolucaoCategoria.FORMA_SUPERIOR: return "Forma Superior"
		AetheriaEnums.EvolucaoCategoria.VERSAO_CIBERNETICA: return "Versão Cibernética"
		AetheriaEnums.EvolucaoCategoria.MODO_ANCIAO: return "Modo Ancião"
	return "—"

func _panel(child: Control, color: Color) -> PanelContainer:
	var p := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = color
	sb.border_color = Color(0.35, 0.5, 0.42, 0.55)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(6)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 3
	sb.content_margin_bottom = 3
	p.add_theme_stylebox_override("panel", sb)
	p.size_flags_horizontal = SIZE_EXPAND_FILL
	p.add_child(child)
	child.size_flags_horizontal = SIZE_EXPAND_FILL
	child.size_flags_vertical = SIZE_EXPAND_FILL
	return p

func _big_label(t: String, size: int, color: Color) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	return l

func _zone_title(t: String) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", 10)
	l.add_theme_color_override("font_color", Color(0.7, 0.85, 0.75))
	return l

func _slot_row(min_h: float) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 6)
	row.custom_minimum_size = Vector2(0, min_h)
	row.size_flags_horizontal = SIZE_EXPAND_FILL
	row.size_flags_vertical = 0
	return row

func _action(parent: Control, text: String, cb: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 28)
	b.add_theme_font_size_override("font_size", 12)
	b.pressed.connect(cb)
	parent.add_child(b)
	return b

func refresh() -> void:
	if match_ctrl == null or match_ctrl.state == null:
		return
	_apply_layout_scale()
	var keep_reliq: int = _hover_reliquary_owner
	_hover_card = null
	if _detail and keep_reliq < 0:
		_detail.visible = false
	var s: MatchState = match_ctrl.state
	var p1: PlayerState = s.get_player(AetheriaEnums.PlayerId.P1)
	var p2: PlayerState = s.get_player(AetheriaEnums.PlayerId.P2)

	_hint.text = _hint_text(s)
	var lore_bit := ""
	if match_ctrl.p1_lore != "":
		lore_bit = "  |  Você: %s  vs  CPU: %s" % [match_ctrl.p1_lore, match_ctrl.p2_lore]
	_phase_banner.text = "⏱ %s  |  Turno %d  |  Vez: %s  |  %s%s" % [
		AetheriaEnums.temporal_name(s.temporal_phase), s.global_turn, s.active().name,
		AetheriaEnums.phase_name(s.phase), lore_bit
	]
	if s.winner_text != "":
		_phase_banner.text = "🏆 " + s.winner_text

	_p2_stats.text = _stats_line("CPU", p2)
	_p1_stats.text = _stats_line("Você", p1)
	_update_reliquary_buttons()

	_fill_creatures(_p2_creatures, p2, false)
	_fill_support(_p2_support, p2)
	_fill_creatures(_p1_creatures, p1, true)
	_fill_support(_p1_support, p1)
	_fill_hand()
	_fill_log()
	_update_actions(s)
	if keep_reliq >= 0:
		_show_reliquary_detail(keep_reliq)

func _stats_line(title: String, p: PlayerState) -> String:
	var sh := ("  · Escudo %d" % p.player_shield_total()) if p.player_shield_total() > 0 else ""
	return "%s  ·  Núcleos %d%s  ·  Energia %d/%d  ·  Resposta %d  ·  Espólio %d" % [
		title, p.nucleos, sh, p.energy_available, p.energy_marker, p.response_energy, p.deck.size()
	]

func _hint_text(s: MatchState) -> String:
	if s.game_over:
		return s.winner_text
	if match_ctrl.is_ai_turn_to_act():
		return "CPU está jogando… observe o histórico à direita."
	match s.phase:
		AetheriaEnums.TurnPhase.MULLIGAN:
			return "MULLIGAN — clique nas cartas ruins da mão, depois «Confirmar Mulligan»."
		AetheriaEnums.TurnPhase.MAIN:
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_SPELL_TARGET:
				return "Escolha o ALVO no campo (criatura)."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_SACRIFICE_ARTIFACT:
				return "Clique num ARTEFATO seu para sacrificar (evolução)."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_ARTIFACT:
				return "FUSÃO — clique no Artefato do mesmo baralho."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_HAND:
				return "FUSÃO — clique na carta da mão com a mesma afinidade."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_LEGENDARY:
				return "FUSÃO — clique na outra Lendária para sacrificar."
			return "PRINCIPAL — jogue cartas. Evoluir/Fundir a marcada. Depois «Ir para Batalha»."
		AetheriaEnums.TurnPhase.BATTLE:
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACKER:
				return "BATALHA — clique numa CRIATURA SUA para atacar."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACK_TARGET:
				return "Escolha o ALVO inimigo ou «Atacar Núcleos»."
			return "BATALHA"
		AetheriaEnums.TurnPhase.RESPONSE_WINDOW:
			return "RESPOSTA — jogue Feitiço Resposta ou «Passar Resposta»."
		AetheriaEnums.TurnPhase.INTERCEPT_WINDOW:
			return "INTERCEPTAÇÃO — clique numa criatura com VEL suficiente, ou «Não interceptar»."
		AetheriaEnums.TurnPhase.DISCARD_WINDOW:
			return "Descarte cartas até ficar com 7 na mão."
	return AetheriaEnums.phase_name(s.phase)

func _update_actions(s: MatchState) -> void:
	var human: bool = not match_ctrl.is_ai_turn_to_act()
	_btn_mulligan.disabled = not human or s.phase != AetheriaEnums.TurnPhase.MULLIGAN
	var can_battle: bool = human and match_ctrl.can_enter_battle()
	_btn_battle.disabled = not can_battle
	_btn_cores.disabled = not human or s.ui_mode != AetheriaEnums.UiMode.SELECT_ATTACK_TARGET
	var can_evo: bool = human and match_ctrl.can_evolve_selected()
	var can_fuse: bool = human and match_ctrl.can_fuse_selected()
	_btn_evolve.disabled = not can_evo
	_btn_fuse.disabled = not can_fuse
	_btn_pass_resp.disabled = not human or s.phase != AetheriaEnums.TurnPhase.RESPONSE_WINDOW
	_btn_pass_int.disabled = not human or s.phase != AetheriaEnums.TurnPhase.INTERCEPT_WINDOW
	# Sem atacante: Encerrar na Principal passa o turno (não força batalha vazia).
	_btn_end.disabled = not human or (s.phase != AetheriaEnums.TurnPhase.BATTLE and s.phase != AetheriaEnums.TurnPhase.MAIN)
	_btn_restart.disabled = false
	_btn_restart_cpu.disabled = false
	_highlight(_btn_mulligan, human and s.phase == AetheriaEnums.TurnPhase.MULLIGAN)
	_highlight(_btn_battle, can_battle)
	_highlight(_btn_cores, human and s.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACK_TARGET)
	_highlight(_btn_evolve, can_evo)
	_highlight(_btn_fuse, can_fuse)
	_highlight(_btn_pass_resp, human and s.phase == AetheriaEnums.TurnPhase.RESPONSE_WINDOW)
	_highlight(_btn_pass_int, human and s.phase == AetheriaEnums.TurnPhase.INTERCEPT_WINDOW)
	if _diff_option and match_ctrl:
		var want: int = match_ctrl.ai_difficulty
		if _diff_option.get_selected_id() != want:
			for i in range(_diff_option.item_count):
				if _diff_option.get_item_id(i) == want:
					_diff_option.select(i)
					break

func _highlight(b: Button, on: bool) -> void:
	b.modulate = Color(1.15, 1.1, 0.7) if on and not b.disabled else Color.WHITE

func _clear(row: HBoxContainer) -> void:
	for c in row.get_children():
		c.queue_free()

func _fill_creatures(row: HBoxContainer, player: PlayerState, is_self: bool) -> void:
	_clear(row)
	for i in range(3):
		var card: CardInstance = player.creatures[i] as CardInstance
		var slot: int = i
		var owner: int = player.id
		var selected: bool = is_self and match_ctrl.state.selected_board == card and card != null
		var b: Button = _make_field_card(card, "C%d" % (i + 1), true, selected)
		_bind_hover(b, card)
		b.pressed.connect(func():
			if match_ctrl.is_ai_turn_to_act() and owner == match_ctrl.ai_player_id:
				return
			match_ctrl.on_creature_clicked(owner, slot)
		)
		row.add_child(b)

func _fill_support(row: HBoxContainer, player: PlayerState) -> void:
	_clear(row)
	for i in range(2):
		var card: CardInstance = player.support[i] as CardInstance
		var slot: int = i
		var owner: int = player.id
		var b: Button = _make_field_card(card, "S%d" % (i + 1), false, false)
		b.custom_minimum_size = Vector2(_field_w, _support_h)
		_bind_hover(b, card)
		b.pressed.connect(func():
			if match_ctrl.is_ai_turn_to_act():
				return
			if owner == match_ctrl.state.active_player:
				match_ctrl.on_support_clicked(slot)
		)
		row.add_child(b)

func _fill_hand() -> void:
	_clear(_hand_row)
	var s: MatchState = match_ctrl.state
	# PvE: sempre mostra a mão do jogador humano (P1)
	var p: PlayerState = s.get_player(AetheriaEnums.PlayerId.P1)
	if match_ctrl.is_ai_turn_to_act():
		_hand_label.text = "SUA MÃO (%d) — aguarde a CPU…" % p.hand.size()
	elif s.phase == AetheriaEnums.TurnPhase.MULLIGAN and s.active_player == AetheriaEnums.PlayerId.P1:
		_hand_label.text = "MULLIGAN — clique para marcar, depois confirme (%d cartas)" % p.hand.size()
	else:
		_hand_label.text = "SUA MÃO (%d) — clique para jogar" % p.hand.size()

	# Durante resposta/intercept do humano, a mão ativa é a do humano (active)
	if s.phase == AetheriaEnums.TurnPhase.RESPONSE_WINDOW or s.phase == AetheriaEnums.TurnPhase.INTERCEPT_WINDOW \
			or s.phase == AetheriaEnums.TurnPhase.DISCARD_WINDOW:
		if s.active_player == AetheriaEnums.PlayerId.P1:
			p = s.active()

	for i in range(p.hand.size()):
		var card: CardInstance = p.hand[i]
		var idx: int = i
		var selected: bool = s.phase == AetheriaEnums.TurnPhase.MULLIGAN and match_ctrl.is_mulligan_selected(i)
		var b: Button = _make_hand_card(card, selected)
		_bind_hover(b, card)
		b.pressed.connect(func():
			if match_ctrl.is_ai_turn_to_act() and s.active_player != AetheriaEnums.PlayerId.P1:
				return
			match_ctrl.select_hand_card(idx)
		)
		_hand_row.add_child(b)

func _make_field_card(card: CardInstance, empty_title: String, creature_slot: bool, selected: bool) -> Button:
	var b := Button.new()
	b.custom_minimum_size = Vector2(_field_w, _field_h if creature_slot else _support_h)
	b.size_flags_horizontal = 0
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.add_theme_font_size_override("font_size", maxi(9, int(round(11.0 * _layout_scale))))
	if card == null:
		b.text = "%s\n(vazio)" % empty_title
		_apply_card_style(b, COL_EMPTY_BG, COL_EMPTY_BORDER, Color(0.8, 0.92, 0.85), false)
		return b
	var border: Color = Color(0.95, 0.75, 0.1) if selected else _type_border(card)
	if card.def.tipo == AetheriaEnums.CardType.CRIATURA:
		b.text = "%s\n——\nATQ %d\nDEF %d\nVEL %d\nE%d" % [
			card.def.nome,
			card.get_attack(match_ctrl.state),
			card.current_def,
			card.get_speed(match_ctrl.state),
			card.def.custo,
		]
	else:
		b.text = "%s\n——\n%s\nE%d" % [card.def.nome, _tipo(card), card.def.custo]
	_apply_card_style(b, COL_CARD_BG, border, COL_CARD_TEXT, selected)
	return b

func _make_hand_card(card: CardInstance, mulligan_marked: bool) -> Button:
	var b := Button.new()
	b.custom_minimum_size = Vector2(_hand_w, _hand_h)
	b.size_flags_horizontal = 0
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.add_theme_font_size_override("font_size", maxi(9, int(round(11.0 * _layout_scale))))
	var tipo: String = _tipo(card)
	var resp: String = "\n[RESPOSTA]" if card.def.is_response() else ""
	var stats: String = ""
	if card.def.tipo == AetheriaEnums.CardType.CRIATURA:
		stats = "\nATQ %d\nDEF %d\nVEL %d" % [card.def.ataque, card.def.defesa, card.def.velocidade]
	var hab: String = card.def.habilidade
	var hab_limit: int = 36 if _layout_scale < 0.85 else 50
	if hab.length() > hab_limit:
		hab = hab.substr(0, hab_limit - 1) + "…"
	var mark: String = "★ " if mulligan_marked else ""
	b.text = "%s%s\n%s%s\nCusto %d%s\n——\n%s" % [
		mark, card.def.nome, tipo, resp, card.def.custo, stats, hab
	]
	var border: Color = Color(0.95, 0.75, 0.1) if mulligan_marked else _type_border(card)
	var bg: Color = Color(1.0, 0.96, 0.7) if mulligan_marked else COL_CARD_BG
	_apply_card_style(b, bg, border, COL_CARD_TEXT, mulligan_marked)
	return b

func _apply_card_style(b: Button, bg: Color, border: Color, text: Color, emphasize: bool) -> void:
	var normal := StyleBoxFlat.new()
	normal.bg_color = bg
	normal.border_color = border
	normal.set_border_width_all(4 if emphasize else 3)
	normal.set_corner_radius_all(10)
	normal.content_margin_left = 6
	normal.content_margin_right = 6
	normal.content_margin_top = 6
	normal.content_margin_bottom = 6
	if emphasize:
		normal.shadow_color = Color(0.95, 0.8, 0.2, 0.5)
		normal.shadow_size = 5
	var hover := normal.duplicate() as StyleBoxFlat
	hover.bg_color = bg.lightened(0.06)
	var pressed := normal.duplicate() as StyleBoxFlat
	pressed.bg_color = bg.darkened(0.05)
	b.add_theme_stylebox_override("normal", normal)
	b.add_theme_stylebox_override("hover", hover)
	b.add_theme_stylebox_override("pressed", pressed)
	b.add_theme_stylebox_override("disabled", normal)
	b.add_theme_stylebox_override("focus", hover)
	b.add_theme_color_override("font_color", text)
	b.add_theme_color_override("font_hover_color", text)
	b.add_theme_color_override("font_pressed_color", text)
	b.add_theme_color_override("font_disabled_color", text.darkened(0.25))
	b.add_theme_color_override("font_focus_color", text)

func _type_border(card: CardInstance) -> Color:
	match card.def.tipo:
		AetheriaEnums.CardType.CRIATURA:
			return Color(0.15, 0.45, 0.75)
		AetheriaEnums.CardType.FEITICO:
			return Color(0.65, 0.2, 0.7) if card.def.is_response() else Color(0.75, 0.25, 0.35)
		AetheriaEnums.CardType.ARTEFATO:
			return Color(0.75, 0.55, 0.15)
	return Color(0.4, 0.4, 0.4)

func _tipo(card: CardInstance) -> String:
	match card.def.tipo:
		AetheriaEnums.CardType.ARTEFATO: return "Artefato"
		AetheriaEnums.CardType.FEITICO: return "Feitiço"
	return "Criatura"

func _fill_log() -> void:
	var log_lines: Array[String] = match_ctrl.state.log_lines
	var start: int = maxi(0, log_lines.size() - 80)
	var text := ""
	for i in range(start, log_lines.size()):
		var line: String = log_lines[i]
		# Evita conflito com BBCode (colchetes das mensagens do jogo).
		var escaped: String = line.replace("[", "‹").replace("]", "›")
		if line.findn("Você") >= 0 or line.begins_with("P1"):
			text += "[color=#8fd4ff]%s[/color]\n" % escaped
		elif line.findn("CPU") >= 0 or line.begins_with("P2"):
			text += "[color=#ff9a9a]%s[/color]\n" % escaped
		elif line.begins_with("---") or line.begins_with("==="):
			text += "[color=#ffe08a]%s[/color]\n" % escaped
		else:
			text += "[color=#d8e0d4]%s[/color]\n" % escaped
	_log.text = text
