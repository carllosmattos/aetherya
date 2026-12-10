extends Control
class_name MatchUI

## Mesa TCG estilo mockup: cabe na viewport; ações em ícones com hover.

var match_ctrl: MatchController
## Quando true, o tabuleiro 3D é o fundo — não desenha Starfield 2D opaco.
var use_world_board: bool = false

var _hint: Label
var _hint_panel: PanelContainer
var _p2_nucleos: Label
var _p2_energia: Label
var _p2_resp: Label
var _p2_deck: Label
var _p1_nucleos: Label
var _p1_energia: Label
var _p1_resp: Label
var _p1_deck: Label
var _p2_reliq: Button
var _p1_reliq: Button
var _phase_banner: Label
var _phase_panel: PanelContainer
var _hand_wrap: PanelContainer
var _board: VBoxContainer
var _spacer: Control
var _fx_layer: Control
var _side: VBoxContainer
var _side_wrap: PanelContainer
var _root_row: HBoxContainer
var _margin: MarginContainer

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

var _action_tip: PanelContainer
var _action_tip_label: Label

var _detail: PanelContainer
var _detail_title: Label
var _detail_body: RichTextLabel
var _hover_card: CardInstance = null

var _prev_log_len: int = 0
var _cast_busy: bool = false

## Compacto o bastante para caber em 900p com barra de ícones.
const FIELD_W := 100.0
const FIELD_H := 112.0
const SUPPORT_W := 92.0
const SUPPORT_H := 72.0
const HAND_W := 112.0
const HAND_H := 148.0
const HAND_AREA_H := 168.0
const DETAIL_W := 320.0
const DESIGN_H := 900.0
const SIDE_W := 58.0

var _field_w: float = FIELD_W
var _field_h: float = FIELD_H
var _support_w: float = SUPPORT_W
var _support_h: float = SUPPORT_H
var _hand_w: float = HAND_W
var _hand_h: float = HAND_H
var _hand_area_h: float = HAND_AREA_H
var _layout_scale: float = 1.0

const COL_GOLD := Color(0.88, 0.72, 0.30)
const COL_CYAN := Color(0.40, 0.82, 0.90)
const COL_TEAL := Color(0.22, 0.58, 0.60)
const COL_SIDE := Color(0.05, 0.08, 0.10, 0.92)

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
		if match_ctrl != null and match_ctrl.state != null and absf(prev - _layout_scale) > 0.02:
			refresh()

func _process(_delta: float) -> void:
	if _detail != null and _detail.visible and (_hover_card != null or _hover_reliquary_owner >= 0):
		_place_detail_near_mouse()

func _build() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_PASS
	clip_contents = true

	if use_world_board:
		# Quase transparente — a mesa 3D (imagem 2) é o fundo real.
		var veil := ColorRect.new()
		veil.color = Color(0.01, 0.02, 0.04, 0.05)
		veil.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
		veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(veil)
	else:
		var bg := StarfieldBg.new()
		add_child(bg)

	_fx_layer = Control.new()
	_fx_layer.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_fx_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.z_index = 50
	add_child(_fx_layer)

	_margin = MarginContainer.new()
	_margin.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_margin.add_theme_constant_override("margin_left", 8)
	_margin.add_theme_constant_override("margin_right", 8)
	_margin.add_theme_constant_override("margin_top", 4)
	_margin.add_theme_constant_override("margin_bottom", 4)
	add_child(_margin)

	_root_row = HBoxContainer.new()
	_root_row.size_flags_horizontal = SIZE_EXPAND_FILL
	_root_row.size_flags_vertical = SIZE_EXPAND_FILL
	_root_row.add_theme_constant_override("separation", 8)
	_margin.add_child(_root_row)

	_board = VBoxContainer.new()
	_board.size_flags_horizontal = SIZE_EXPAND_FILL
	_board.size_flags_vertical = SIZE_EXPAND_FILL
	_board.size_flags_stretch_ratio = 1.0
	_board.add_theme_constant_override("separation", 2)
	_root_row.add_child(_board)

	_hint = _label("", 13, COL_GOLD)
	_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.custom_minimum_size = Vector2(0, 24)
	_hint_panel = _framed(_hint, Color(0.06, 0.07, 0.08, 0.72), COL_GOLD)
	_board.add_child(_hint_panel)

	_board.add_child(_make_hud(false))
	_board.add_child(_zone("Suporte"))
	_p2_support = _slot_row()
	_board.add_child(_p2_support)
	_board.add_child(_zone("Criaturas"))
	_p2_creatures = _slot_row()
	_board.add_child(_p2_creatures)

	_phase_banner = _label("", 12, COL_CYAN)
	_phase_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_phase_banner.custom_minimum_size = Vector2(0, 18)
	_phase_panel = _framed(_phase_banner, Color(0.04, 0.08, 0.10, 0.88), COL_TEAL)
	_board.add_child(_phase_panel)

	_board.add_child(_zone("Criaturas"))
	_p1_creatures = _slot_row()
	_board.add_child(_p1_creatures)
	_board.add_child(_zone("Suporte · Artefato"))
	_p1_support = _slot_row()
	_board.add_child(_p1_support)
	_board.add_child(_make_hud(true))

	_spacer = Control.new()
	_spacer.size_flags_vertical = SIZE_EXPAND_FILL
	_spacer.size_flags_stretch_ratio = 0.15
	_board.add_child(_spacer)

	_hand_wrap = PanelContainer.new()
	_hand_wrap.custom_minimum_size = Vector2(0, HAND_AREA_H)
	_hand_wrap.size_flags_horizontal = SIZE_EXPAND_FILL
	_hand_wrap.size_flags_vertical = 0
	var hand_sb := StyleBoxFlat.new()
	hand_sb.bg_color = Color(0.03, 0.06, 0.08, 0.28 if use_world_board else 0.35)
	hand_sb.border_color = Color(COL_TEAL.r, COL_TEAL.g, COL_TEAL.b, 0.35)
	hand_sb.set_border_width_all(1)
	hand_sb.set_corner_radius_all(10)
	hand_sb.content_margin_left = 6
	hand_sb.content_margin_right = 6
	hand_sb.content_margin_top = 6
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
	_hand_row.add_theme_constant_override("separation", 8)
	_hand_row.alignment = BoxContainer.ALIGNMENT_CENTER
	_hand_row.custom_minimum_size = Vector2(0, HAND_H)
	hand_scroll.add_child(_hand_row)

	# Barra estreita de ícones (direita)
	_side = VBoxContainer.new()
	_side.custom_minimum_size = Vector2(SIDE_W, 0)
	_side.size_flags_vertical = SIZE_EXPAND_FILL
	_side.size_flags_horizontal = 0
	_side.add_theme_constant_override("separation", 6)
	_side.alignment = BoxContainer.ALIGNMENT_BEGIN
	_side_wrap = _framed(_side, COL_SIDE, COL_TEAL, false)
	_side_wrap.size_flags_horizontal = 0
	_side_wrap.size_flags_vertical = SIZE_SHRINK_CENTER
	_side_wrap.custom_minimum_size = Vector2(SIDE_W + 16, 0)
	_root_row.add_child(_side_wrap)

	_side.add_child(_zone("···"))
	_btn_mulligan = _icon_action("↺", "Confirmar Mulligan", func(): match_ctrl.confirm_mulligan())
	_btn_battle = _icon_action("⚔", "Ir para Batalha", func(): match_ctrl.pass_to_battle())
	_btn_cores = _icon_action("◎", "Atacar Núcleos", func(): match_ctrl.select_attack_cores())
	_btn_evolve = _icon_action("▲", "Evoluir", func(): match_ctrl.request_evolve_selected())
	_btn_fuse = _icon_action("⊕", "Fundir", func(): match_ctrl.request_fuse_selected())
	_btn_pass_resp = _icon_action("⇢", "Passar Resposta", func(): match_ctrl.pass_response())
	_btn_pass_int = _icon_action("⛨", "Não interceptar", func(): match_ctrl.pass_intercept())
	_btn_end = _icon_action("▶", "Encerrar turno", func():
		if match_ctrl.state.phase == AetheriaEnums.TurnPhase.BATTLE:
			match_ctrl.end_battle()
		elif match_ctrl.state.phase == AetheriaEnums.TurnPhase.MAIN:
			if match_ctrl.can_enter_battle():
				match_ctrl.pass_to_battle()
			else:
				match_ctrl.end_turn()
	, true)

	var sep := Control.new()
	sep.custom_minimum_size = Vector2(0, 8)
	_side.add_child(sep)

	_diff_option = OptionButton.new()
	_diff_option.add_item("F", AetheriaEnums.AiDifficulty.EASY)
	_diff_option.add_item("N", AetheriaEnums.AiDifficulty.NORMAL)
	_diff_option.add_item("D", AetheriaEnums.AiDifficulty.HARD)
	_diff_option.select(AetheriaEnums.AiDifficulty.NORMAL)
	_diff_option.custom_minimum_size = Vector2(SIDE_W - 4, 28)
	_diff_option.tooltip_text = "Dificuldade da CPU"
	_diff_option.item_selected.connect(func(idx: int):
		match_ctrl.set_ai_difficulty(_diff_option.get_item_id(idx))
	)
	_side.add_child(_diff_option)

	_btn_restart = _icon_action("⟳", "Reiniciar partida", func(): match_ctrl.restart_same_matchup())
	_btn_restart_cpu = _icon_action("🎲", "Nova CPU (lore aleatório)", func(): match_ctrl.restart_random_cpu())

	_build_action_tip()
	_build_detail_popup()

	if use_world_board:
		_configure_for_world_board()

func _configure_for_world_board() -> void:
	# A mesa 3D é o visual principal; a UI vira chrome por cima (não divide a tela).
	mouse_filter = Control.MOUSE_FILTER_PASS
	if _margin:
		_margin.mouse_filter = Control.MOUSE_FILTER_PASS
	if _root_row:
		_root_row.mouse_filter = Control.MOUSE_FILTER_PASS
	if _board:
		_board.mouse_filter = Control.MOUSE_FILTER_PASS
	if _spacer:
		_spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_spacer.size_flags_stretch_ratio = 2.5
	if _side_wrap:
		_side_wrap.size_flags_horizontal = 0
		_side_wrap.size_flags_vertical = SIZE_SHRINK_CENTER
		_side_wrap.custom_minimum_size = Vector2(SIDE_W + 16, 0)
		# Mais transparente para a mesa aparecer atrás
		var sb: StyleBox = _side_wrap.get_theme_stylebox("panel")
		if sb is StyleBoxFlat:
			(sb as StyleBoxFlat).bg_color = Color(0.04, 0.06, 0.08, 0.72)
	# Esconde slots 2D do campo (o 3D é a mesa).
	for row in [_p2_support, _p2_creatures, _p1_creatures, _p1_support]:
		if row:
			row.visible = false
			row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for child in _board.get_children():
		if child is Label and child != _hint and child != _phase_banner:
			var t: String = (child as Label).text
			if t.begins_with("Suporte") or t.begins_with("Criaturas"):
				child.visible = false
	# HUD / hint / fase mais translúcidos
	for p in [_hint_panel, _phase_panel]:
		if p == null:
			continue
		var psb: StyleBox = p.get_theme_stylebox("panel")
		if psb is StyleBoxFlat:
			(psb as StyleBoxFlat).bg_color.a = 0.55

func _build_action_tip() -> void:
	_action_tip = PanelContainer.new()
	_action_tip.visible = false
	_action_tip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_action_tip.z_index = 120
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.06, 0.09, 0.11, 0.96)
	sb.border_color = COL_GOLD
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(8)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	sb.shadow_color = Color(0, 0, 0, 0.5)
	sb.shadow_size = 8
	_action_tip.add_theme_stylebox_override("panel", sb)
	_action_tip_label = _label("", 14, Color(0.95, 0.96, 0.9))
	_action_tip_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_action_tip.add_child(_action_tip_label)
	add_child(_action_tip)

func _show_action_tip(btn: Control, title: String) -> void:
	if btn == null or not is_instance_valid(btn):
		return
	_action_tip_label.text = title
	_action_tip.visible = true
	var tip_size: Vector2 = _action_tip.get_combined_minimum_size()
	tip_size.x = maxf(tip_size.x, 150.0)
	tip_size.y = maxf(tip_size.y, 32.0)
	var gp: Vector2 = btn.get_global_rect().position
	var local: Vector2 = gp - global_position
	var x: float = local.x - tip_size.x - 10.0
	var y: float = local.y + (btn.size.y - tip_size.y) * 0.5
	var vp: Vector2 = get_viewport_rect().size
	x = maxf(6.0, x)
	y = clampf(y, 6.0, vp.y - tip_size.y - 6.0)
	_action_tip.position = Vector2(x, y)
	_action_tip.size = tip_size
	_action_tip.modulate.a = 0.0
	_action_tip.scale = Vector2(0.88, 0.88)
	_action_tip.pivot_offset = Vector2(tip_size.x, tip_size.y * 0.5)
	var tw := create_tween()
	tw.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.tween_property(_action_tip, "modulate:a", 1.0, 0.12)
	tw.parallel().tween_property(_action_tip, "scale", Vector2.ONE, 0.12)

func _hide_action_tip() -> void:
	_action_tip.visible = false

func _apply_layout_scale() -> void:
	if _board == null or _hand_wrap == null:
		return
	var h: float = get_viewport_rect().size.y
	var w: float = get_viewport_rect().size.x
	if h <= 1.0:
		return
	# Escala agressiva o bastante para a mesa inteira caber (altura e largura).
	var scale_h: float = (h - 10.0) / DESIGN_H
	var scale_w: float = (w - SIDE_W - 40.0) / 1200.0
	_layout_scale = clampf(minf(scale_h, scale_w), 0.50, 1.0)
	_field_w = FIELD_W * _layout_scale
	_field_h = FIELD_H * _layout_scale
	_support_w = SUPPORT_W * _layout_scale
	_support_h = SUPPORT_H * _layout_scale
	_hand_w = HAND_W * _layout_scale
	_hand_h = HAND_H * _layout_scale
	_hand_area_h = HAND_AREA_H * _layout_scale
	_board.add_theme_constant_override("separation", maxi(1, int(round(2.0 * _layout_scale))))
	if _hint:
		_hint.custom_minimum_size = Vector2(0, 22.0 * _layout_scale)
	if _phase_banner:
		_phase_banner.custom_minimum_size = Vector2(0, 16.0 * _layout_scale)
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
		_hand_row.custom_minimum_size = Vector2(0, _hand_h + 14.0 * _layout_scale)
	if _side_wrap:
		_side_wrap.custom_minimum_size = Vector2(SIDE_W + 12, 0)
	if _side:
		_side.custom_minimum_size = Vector2(SIDE_W, 0)

func _make_hud(is_self: bool) -> PanelContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	row.size_flags_horizontal = SIZE_EXPAND_FILL

	var title := _label("VOCÊ" if is_self else "CPU", 12, COL_GOLD if is_self else Color(1.0, 0.7, 0.7))
	row.add_child(title)

	var stats := HBoxContainer.new()
	stats.size_flags_horizontal = SIZE_EXPAND_FILL
	stats.add_theme_constant_override("separation", 10)
	row.add_child(stats)

	var n := _stat_chip("Núcleos", "0", COL_CYAN)
	var e := _stat_chip("Energia", "0/0", COL_GOLD)
	var r := _stat_chip("Resposta", "0", COL_TEAL)
	var d := _stat_chip("Espólio", "0", Color(0.7, 0.8, 0.85))
	stats.add_child(n.root)
	stats.add_child(e.root)
	stats.add_child(r.root)
	stats.add_child(d.root)

	var reliq := Button.new()
	reliq.text = "Rel\n0"
	reliq.custom_minimum_size = Vector2(52, 36)
	reliq.focus_mode = Control.FOCUS_NONE
	_style_btn(reliq, false)
	var owner_id: int = AetheriaEnums.PlayerId.P1 if is_self else AetheriaEnums.PlayerId.P2
	reliq.mouse_entered.connect(func(): _show_reliquary_detail(owner_id))
	reliq.mouse_exited.connect(func(): _hide_reliquary_detail(owner_id))
	row.add_child(reliq)

	if is_self:
		_p1_nucleos = n.value
		_p1_energia = e.value
		_p1_resp = r.value
		_p1_deck = d.value
		_p1_reliq = reliq
		return _framed(row, Color(0.06, 0.09, 0.10, 0.82), COL_GOLD)
	_p2_nucleos = n.value
	_p2_energia = e.value
	_p2_resp = r.value
	_p2_deck = d.value
	_p2_reliq = reliq
	return _framed(row, Color(0.10, 0.06, 0.07, 0.82), Color(0.75, 0.4, 0.4))

func _stat_chip(title: String, initial: String, accent: Color) -> Dictionary:
	var box := HBoxContainer.new()
	box.add_theme_constant_override("separation", 4)
	var orb := ColorRect.new()
	orb.custom_minimum_size = Vector2(8, 8)
	orb.color = accent
	box.add_child(orb)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 0)
	var t := _label(title, 8, Color(0.65, 0.75, 0.78))
	var v := _label(initial, 12, Color(0.95, 0.96, 0.97))
	col.add_child(t)
	col.add_child(v)
	box.add_child(col)
	return {"root": box, "value": v}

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
		for i in range(p.reliquary.size() - 1, -1, -1):
			var c: CardInstance = p.reliquary[i]
			lines.append("• %s  [%s · E%d]" % [c.def.nome, _tipo_name(c), c.def.custo])
		_detail_body.text = "\n".join(lines)
	_detail.visible = true
	_place_detail_near_mouse()

func _hide_reliquary_detail(owner_id: int) -> void:
	if _hover_reliquary_owner == owner_id:
		_hover_reliquary_owner = -1
		_detail.visible = false

func _build_detail_popup() -> void:
	_detail = PanelContainer.new()
	_detail.visible = false
	_detail.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_detail.z_index = 100
	_detail.custom_minimum_size = Vector2(DETAIL_W, 0)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.07, 0.09, 0.12, 0.97)
	sb.border_color = COL_CYAN
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(12)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	sb.shadow_color = Color(0, 0, 0, 0.55)
	sb.shadow_size = 12
	_detail.add_theme_stylebox_override("panel", sb)
	var v := VBoxContainer.new()
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_detail.add_child(v)
	_detail_title = _label("", 17, COL_GOLD)
	_detail_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_detail_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(_detail_title)
	_detail_body = RichTextLabel.new()
	_detail_body.fit_content = true
	_detail_body.scroll_active = false
	_detail_body.custom_minimum_size = Vector2(DETAIL_W - 24, 0)
	_detail_body.add_theme_font_size_override("normal_font_size", 12)
	_detail_body.add_theme_color_override("default_color", Color(0.88, 0.90, 0.93))
	_detail_body.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(_detail_body)
	add_child(_detail)

func _bind_hover(cv: CardView) -> void:
	if cv.card == null:
		return
	var c: CardInstance = cv.card
	cv.mouse_entered.connect(func():
		_show_card_detail(c)
		_lift(cv, true, false)
	)
	cv.mouse_exited.connect(func():
		_hide_card_detail(c)
		_lift(cv, false, false)
	)

func _bind_hover_hand(cv: CardView) -> void:
	if cv.card == null:
		return
	var c: CardInstance = cv.card
	cv.mouse_entered.connect(func():
		_show_card_detail(c)
		_lift(cv, true, true)
	)
	cv.mouse_exited.connect(func():
		_hide_card_detail(c)
		_lift(cv, false, true)
	)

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
	want.y = maxf(want.y, 140.0)
	var pos: Vector2 = get_local_mouse_position() + Vector2(16, 12)
	if pos.x + want.x > vp.x - 8:
		pos.x = get_local_mouse_position().x - want.x - 12
	if pos.y + want.y > vp.y - 8:
		pos.y = vp.y - want.y - 8
	_detail.position = Vector2(maxf(8, pos.x), maxf(8, pos.y))
	_detail.size = want

func _format_full_card(card: CardInstance) -> String:
	var d: CardDefinition = card.def
	var lines: PackedStringArray = []
	lines.append("Baralho: %s" % d.baralho)
	lines.append("Tipo: %s   |   Classe: %s" % [_tipo_name(card), _classe_name(d.classe)])
	lines.append("Afinidade: %s   |   Timing: %s" % [_afinidade_name(d.afinidade), "Resposta" if d.is_response() else "Normal"])
	lines.append("Custo: %d" % d.custo)
	if d.tipo == AetheriaEnums.CardType.CRIATURA:
		var atk: int = card.get_attack(match_ctrl.state) if match_ctrl.state else d.ataque
		var vel: int = card.get_speed(match_ctrl.state) if match_ctrl.state else d.velocidade
		lines.append("")
		lines.append("ATQ %d   DEF %d   VEL %d" % [atk, card.current_def, vel])
	lines.append("")
	lines.append("Habilidade:")
	lines.append(d.habilidade if d.habilidade != "" else "(nenhuma)")
	if d.has_evolucao():
		lines.append("")
		lines.append("Evolução: %s" % d.evolucao_texto)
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

func _tipo_name(card: CardInstance) -> String:
	match card.def.tipo:
		AetheriaEnums.CardType.ARTEFATO: return "Artefato"
		AetheriaEnums.CardType.FEITICO: return "Feitiço"
	return "Criatura"

func _framed(child: Control, bg: Color, border: Color, expand_h: bool = true) -> PanelContainer:
	var p := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(8)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	p.add_theme_stylebox_override("panel", sb)
	if expand_h:
		p.size_flags_horizontal = SIZE_EXPAND_FILL
	else:
		p.size_flags_horizontal = 0
	p.add_child(child)
	child.size_flags_horizontal = SIZE_EXPAND_FILL if expand_h else 0
	child.size_flags_vertical = SIZE_EXPAND_FILL
	return p

func _label(t: String, size: int, color: Color) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	return l

func _zone(t: String) -> Label:
	return _label(t, 9, Color(0.55, 0.75, 0.78))

func _slot_row() -> HBoxContainer:
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 8)
	row.size_flags_horizontal = SIZE_EXPAND_FILL
	return row

func _icon_action(icon: String, title: String, cb: Callable, primary: bool = false) -> Button:
	var b := Button.new()
	b.text = icon
	b.tooltip_text = title
	b.custom_minimum_size = Vector2(SIDE_W - 6, 40)
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_size_override("font_size", 18)
	_style_btn(b, primary)
	b.pressed.connect(cb)
	b.mouse_entered.connect(func(): _show_action_tip(b, title))
	b.mouse_exited.connect(func(): _hide_action_tip())
	_side.add_child(b)
	return b

func _style_btn(b: Button, primary: bool) -> void:
	var normal := StyleBoxFlat.new()
	normal.bg_color = Color(0.10, 0.18, 0.20, 0.95) if primary else Color(0.07, 0.12, 0.14, 0.92)
	normal.border_color = COL_GOLD if primary else COL_TEAL
	normal.set_border_width_all(2 if primary else 1)
	normal.set_corner_radius_all(8)
	normal.content_margin_left = 4
	normal.content_margin_right = 4
	normal.content_margin_top = 4
	normal.content_margin_bottom = 4
	var hover := normal.duplicate() as StyleBoxFlat
	hover.bg_color = normal.bg_color.lightened(0.1)
	hover.border_color = COL_CYAN
	var pressed := normal.duplicate() as StyleBoxFlat
	pressed.bg_color = normal.bg_color.darkened(0.08)
	var disabled := normal.duplicate() as StyleBoxFlat
	disabled.bg_color = Color(0.08, 0.09, 0.1, 0.45)
	disabled.border_color = Color(0.25, 0.28, 0.3, 0.3)
	b.add_theme_stylebox_override("normal", normal)
	b.add_theme_stylebox_override("hover", hover)
	b.add_theme_stylebox_override("pressed", pressed)
	b.add_theme_stylebox_override("disabled", disabled)
	b.add_theme_stylebox_override("focus", hover)
	var fc := COL_GOLD if primary else Color(0.9, 0.93, 0.95)
	b.add_theme_color_override("font_color", fc)
	b.add_theme_color_override("font_hover_color", Color.WHITE)
	b.add_theme_color_override("font_pressed_color", fc)
	b.add_theme_color_override("font_disabled_color", Color(0.4, 0.42, 0.45))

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
	var lore := ""
	if match_ctrl.p1_lore != "":
		lore = "  ·  %s vs %s" % [match_ctrl.p1_lore, match_ctrl.p2_lore]
	_phase_banner.text = "Global %d  •  %s  •  %s  •  %s%s" % [
		s.global_turn, AetheriaEnums.temporal_name(s.temporal_phase), s.active().name,
		AetheriaEnums.phase_name(s.phase), lore
	]
	if s.winner_text != "":
		_phase_banner.text = s.winner_text
		_pulse(_phase_panel, Color(1.2, 1.05, 0.7))

	_set_hud(p2, false)
	_set_hud(p1, true)
	_fill_creatures(_p2_creatures, p2, false)
	_fill_support(_p2_support, p2)
	_fill_creatures(_p1_creatures, p1, true)
	_fill_support(_p1_support, p1)
	_fill_hand()
	_update_actions(s)
	_react_log_fx()
	if keep_reliq >= 0:
		_show_reliquary_detail(keep_reliq)

func _set_hud(p: PlayerState, is_self: bool) -> void:
	var sh := (" (+%d)" % p.player_shield_total()) if p.player_shield_total() > 0 else ""
	if is_self:
		_p1_nucleos.text = "%d%s" % [p.nucleos, sh]
		_p1_energia.text = "%d/%d" % [p.energy_available, p.energy_marker]
		_p1_resp.text = str(p.response_energy)
		_p1_deck.text = str(p.deck.size())
		_p1_reliq.text = "Rel\n%d" % p.reliquary.size()
	else:
		_p2_nucleos.text = "%d%s" % [p.nucleos, sh]
		_p2_energia.text = "%d/%d" % [p.energy_available, p.energy_marker]
		_p2_resp.text = str(p.response_energy)
		_p2_deck.text = str(p.deck.size())
		_p2_reliq.text = "Rel\n%d" % p.reliquary.size()

func _hint_text(s: MatchState) -> String:
	if s.game_over:
		return s.winner_text
	if match_ctrl.is_ai_turn_to_act():
		return "CPU está jogando…"
	match s.phase:
		AetheriaEnums.TurnPhase.MULLIGAN:
			return "MULLIGAN — marque cartas ruins e confirme."
		AetheriaEnums.TurnPhase.MAIN:
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_SPELL_TARGET:
				return "Escolha o ALVO no campo."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_SACRIFICE_ARTIFACT:
				return "Sacrifique um ARTEFATO seu."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_ARTIFACT:
				return "FUSÃO — artefato do mesmo baralho."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_HAND:
				return "FUSÃO — carta da mão (mesma afinidade)."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_FUSION_LEGENDARY:
				return "FUSÃO — outra Lendária."
			return "PRINCIPAL — jogue cartas, depois «Ir para Batalha»."
		AetheriaEnums.TurnPhase.BATTLE:
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACKER:
				return "BATALHA — escolha atacante."
			if s.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACK_TARGET:
				return "Escolha alvo ou «Atacar Núcleos»."
			return "BATALHA"
		AetheriaEnums.TurnPhase.RESPONSE_WINDOW:
			return "RESPOSTA — jogue Resposta ou passe."
		AetheriaEnums.TurnPhase.INTERCEPT_WINDOW:
			return "INTERCEPTAÇÃO — bloqueie com VEL ≥ atacante, ou passe."
		AetheriaEnums.TurnPhase.DISCARD_WINDOW:
			return "Descarte até 7 na mão."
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
	_btn_end.disabled = not human or (s.phase != AetheriaEnums.TurnPhase.BATTLE and s.phase != AetheriaEnums.TurnPhase.MAIN)
	_btn_restart.disabled = false
	_btn_restart_cpu.disabled = false
	_glow(_btn_mulligan, human and s.phase == AetheriaEnums.TurnPhase.MULLIGAN)
	_glow(_btn_battle, can_battle)
	_glow(_btn_cores, human and s.ui_mode == AetheriaEnums.UiMode.SELECT_ATTACK_TARGET)
	_glow(_btn_evolve, can_evo)
	_glow(_btn_fuse, can_fuse)
	_glow(_btn_pass_resp, human and s.phase == AetheriaEnums.TurnPhase.RESPONSE_WINDOW)
	_glow(_btn_pass_int, human and s.phase == AetheriaEnums.TurnPhase.INTERCEPT_WINDOW)
	_glow(_btn_end, human and not _btn_end.disabled)
	if _diff_option and match_ctrl:
		var want: int = match_ctrl.ai_difficulty
		if _diff_option.get_selected_id() != want:
			for i in range(_diff_option.item_count):
				if _diff_option.get_item_id(i) == want:
					_diff_option.select(i)
					break

func _glow(b: Button, on: bool) -> void:
	b.modulate = Color(1.15, 1.1, 0.85) if on and not b.disabled else Color.WHITE

func _clear(row: HBoxContainer) -> void:
	for c in row.get_children():
		c.queue_free()

func _fill_creatures(row: HBoxContainer, player: PlayerState, is_self: bool) -> void:
	if use_world_board:
		return
	_clear(row)
	for i in range(3):
		var card: CardInstance = player.creatures[i] as CardInstance
		var slot: int = i
		var owner: int = player.id
		var selected: bool = is_self and match_ctrl.state.selected_board == card and card != null
		var cv := CardView.new()
		if card == null:
			cv.setup_empty("C%d" % (i + 1), Vector2(_field_w, _field_h), Color(0.35, 0.55, 0.62, 0.55))
		else:
			cv.setup_card(card, match_ctrl.state, Vector2(_field_w, _field_h), selected, false, _layout_scale)
			_bind_hover(cv)
			_pop_in(cv)
		cv.pressed.connect(func():
			if match_ctrl.is_ai_turn_to_act() and owner == match_ctrl.ai_player_id:
				return
			_pulse(cv, Color(1.25, 1.2, 0.9))
			match_ctrl.on_creature_clicked(owner, slot)
		)
		row.add_child(cv)

func _fill_support(row: HBoxContainer, player: PlayerState) -> void:
	if use_world_board:
		return
	_clear(row)
	for i in range(2):
		var card: CardInstance = player.support[i] as CardInstance
		var slot: int = i
		var owner: int = player.id
		var cv := CardView.new()
		if card == null:
			cv.setup_empty("S%d" % (i + 1), Vector2(_support_w, _support_h), COL_GOLD.darkened(0.25))
		else:
			cv.setup_card(card, match_ctrl.state, Vector2(_support_w, _support_h), false, false, _layout_scale)
			_bind_hover(cv)
			_pop_in(cv)
		cv.pressed.connect(func():
			if match_ctrl.is_ai_turn_to_act():
				return
			if owner == match_ctrl.state.active_player:
				_pulse(cv, Color(1.2, 1.15, 0.85))
				match_ctrl.on_support_clicked(slot)
		)
		row.add_child(cv)

func _fill_hand() -> void:
	_clear(_hand_row)
	var s: MatchState = match_ctrl.state
	var p: PlayerState = s.get_player(AetheriaEnums.PlayerId.P1)
	if s.phase == AetheriaEnums.TurnPhase.RESPONSE_WINDOW or s.phase == AetheriaEnums.TurnPhase.INTERCEPT_WINDOW \
			or s.phase == AetheriaEnums.TurnPhase.DISCARD_WINDOW:
		if s.active_player == AetheriaEnums.PlayerId.P1:
			p = s.active()

	var n: int = p.hand.size()
	var pad: float = 14.0 * _layout_scale
	for i in range(n):
		var card: CardInstance = p.hand[i]
		var idx: int = i
		var selected: bool = s.phase == AetheriaEnums.TurnPhase.MULLIGAN and match_ctrl.is_mulligan_selected(i)
		var wrap := Control.new()
		wrap.custom_minimum_size = Vector2(_hand_w + 4.0, _hand_h + pad)
		var cv := CardView.new()
		cv.setup_card(card, match_ctrl.state, Vector2(_hand_w, _hand_h), selected, true, _layout_scale)
		cv.position = Vector2(2.0, pad)
		var mid: float = (n - 1) * 0.5
		cv.rotation_degrees = clampf((float(i) - mid) * 2.5, -10.0, 10.0)
		cv.pivot_offset = Vector2(_hand_w * 0.5, _hand_h)
		cv.set_meta("rest_y", pad)
		_bind_hover_hand(cv)
		cv.pressed.connect(func():
			if _cast_busy:
				return
			if match_ctrl.is_ai_turn_to_act() and s.active_player != AetheriaEnums.PlayerId.P1:
				return
			_cast_from_hand(cv, func(): match_ctrl.select_hand_card(idx))
		)
		wrap.add_child(cv)
		_hand_row.add_child(wrap)
		_pop_in(cv)

func _lift(b: Control, up: bool, from_hand: bool) -> void:
	if not is_instance_valid(b):
		return
	b.z_index = 8 if up else 0
	var tw := create_tween()
	tw.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	var rest_y: float = float(b.get_meta("rest_y", b.position.y))
	if up:
		tw.tween_property(b, "scale", Vector2(1.07, 1.07), 0.14)
		tw.parallel().tween_property(b, "modulate", Color(1.08, 1.06, 0.95), 0.14)
		if from_hand:
			tw.parallel().tween_property(b, "position:y", rest_y - 14.0 * _layout_scale, 0.14)
	else:
		tw.tween_property(b, "scale", Vector2.ONE, 0.12)
		tw.parallel().tween_property(b, "modulate", Color.WHITE, 0.12)
		if from_hand:
			tw.parallel().tween_property(b, "position:y", rest_y, 0.12)

func _pop_in(b: Control) -> void:
	if not is_instance_valid(b):
		return
	b.scale = Vector2(0.84, 0.84)
	b.modulate.a = 0.0
	var tw := create_tween()
	tw.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(b, "scale", Vector2.ONE, 0.22)
	tw.parallel().tween_property(b, "modulate:a", 1.0, 0.16)

func _pulse(c: Control, tint: Color) -> void:
	if c == null or not is_instance_valid(c):
		return
	var tw := create_tween()
	tw.tween_property(c, "modulate", tint, 0.08)
	tw.tween_property(c, "modulate", Color.WHITE, 0.22)

func _cast_from_hand(from: Control, done: Callable) -> void:
	if _cast_busy or from == null or not is_instance_valid(from):
		done.call()
		return
	_cast_busy = true
	var panel := Panel.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.1, 0.12, 0.16, 0.95)
	sb.border_color = COL_GOLD
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	panel.add_theme_stylebox_override("panel", sb)
	panel.size = from.size
	panel.global_position = from.global_position
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.add_child(panel)
	var target := from.global_position + Vector2(0, -80.0 * _layout_scale)
	var tw := create_tween()
	tw.set_parallel(true)
	tw.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.tween_property(panel, "global_position", target, 0.22)
	tw.tween_property(panel, "scale", Vector2(1.1, 1.1), 0.22)
	tw.tween_property(panel, "modulate:a", 0.0, 0.22)
	tw.chain().tween_callback(func():
		if is_instance_valid(panel):
			panel.queue_free()
		_cast_busy = false
		done.call()
	)

func _react_log_fx() -> void:
	var lines: Array[String] = match_ctrl.state.log_lines
	if lines.size() <= _prev_log_len:
		_prev_log_len = lines.size()
		return
	var start: int = _prev_log_len
	_prev_log_len = lines.size()
	for i in range(start, lines.size()):
		var line: String = lines[i]
		if line.findn("ataca") >= 0:
			_pulse(_phase_panel, Color(1.35, 1.15, 0.75))
			_slash_fx()
		elif line.findn("destru") >= 0:
			_pulse(_board, Color(1.3, 0.75, 0.75))
		elif line.findn("invoca") >= 0 or line.findn("joga artefato") >= 0:
			_pulse(_hint_panel, Color(0.85, 1.2, 1.15))

func _slash_fx() -> void:
	var slash := ColorRect.new()
	slash.color = Color(1.0, 0.85, 0.35, 0.5)
	slash.size = Vector2(200 * _layout_scale, 4)
	slash.pivot_offset = slash.size * 0.5
	slash.rotation_degrees = -28
	slash.position = get_viewport_rect().size * 0.5 - slash.size * 0.5
	slash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.add_child(slash)
	var tw := create_tween()
	tw.tween_property(slash, "modulate:a", 0.0, 0.28)
	tw.parallel().tween_property(slash, "scale", Vector2(1.4, 1.0), 0.28)
	tw.tween_callback(func():
		if is_instance_valid(slash):
			slash.queue_free()
	)
