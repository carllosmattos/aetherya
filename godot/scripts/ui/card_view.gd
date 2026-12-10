extends PanelContainer
class_name CardView

## Carta visual no estilo do mockup: nome, arte, stats, tipo/custo.

signal pressed

var card: CardInstance = null
var _art: ColorRect
var _glyph: Label
var _name: Label
var _stats: Label
var _meta: Label
var _selected: bool = false
var _is_hand: bool = false

const COL_BG := Color(0.09, 0.11, 0.15, 0.97)
const COL_EMPTY := Color(0.06, 0.08, 0.11, 0.45)
const COL_TEXT := Color(0.93, 0.94, 0.96)
const COL_GOLD := Color(0.88, 0.72, 0.30)
const COL_CYAN := Color(0.40, 0.82, 0.90)
const COL_TEAL := Color(0.22, 0.58, 0.60)

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	gui_input.connect(_on_gui_input)

func setup_empty(slot_label: String, size: Vector2, border: Color) -> void:
	card = null
	_selected = false
	custom_minimum_size = size
	_build_shell(border, false, true)
	_name.text = slot_label
	_name.add_theme_color_override("font_color", Color(0.55, 0.7, 0.75))
	_glyph.text = "· · ·"
	_glyph.add_theme_color_override("font_color", Color(0.4, 0.55, 0.58))
	_art.color = Color(0.07, 0.10, 0.13, 0.7)
	_stats.text = ""
	_meta.text = ""

func setup_card(
	c: CardInstance,
	state: MatchState,
	size: Vector2,
	selected: bool,
	hand_mode: bool,
	font_scale: float = 1.0
) -> void:
	card = c
	_selected = selected
	_is_hand = hand_mode
	custom_minimum_size = size
	var border: Color = _border_for(c, selected)
	_build_shell(border, selected, false)

	_name.text = c.def.nome
	_name.add_theme_font_size_override("font_size", maxi(9, int(round((11.0 if hand_mode else 10.0) * font_scale))))
	_name.add_theme_color_override("font_color", COL_GOLD if selected else COL_TEXT)

	_art.color = _art_color(c)
	_glyph.text = _glyph_for(c)
	_glyph.add_theme_font_size_override("font_size", maxi(18, int(round((36.0 if hand_mode else 26.0) * font_scale))))
	_glyph.add_theme_color_override("font_color", Color(1, 1, 1, 0.92))

	if c.def.tipo == AetheriaEnums.CardType.CRIATURA:
		var atk: int = c.get_attack(state) if state and not hand_mode else c.def.ataque
		var defv: int = c.current_def if state and not hand_mode else c.def.defesa
		var vel: int = c.get_speed(state) if state and not hand_mode else c.def.velocidade
		_stats.text = "ATQ %d\nDEF %d\nVEL %d" % [atk, defv, vel]
	else:
		_stats.text = _tipo(c)
		if hand_mode and c.def.is_response():
			_stats.text += "\nRESP"

	_stats.add_theme_font_size_override("font_size", maxi(8, int(round((10.0 if hand_mode else 9.0) * font_scale))))
	_meta.text = "%s  ·  E%d" % [_tipo(c), c.def.custo]
	_meta.add_theme_font_size_override("font_size", maxi(8, int(round(9.0 * font_scale))))
	_meta.add_theme_color_override("font_color", Color(0.7, 0.82, 0.85))

func _build_shell(border: Color, selected: bool, empty: bool) -> void:
	while get_child_count() > 0:
		var ch: Node = get_child(0)
		remove_child(ch)
		ch.free()

	var sb := StyleBoxFlat.new()
	sb.bg_color = COL_EMPTY if empty else COL_BG
	sb.border_color = border
	sb.set_border_width_all(3 if selected else 2)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 5
	sb.content_margin_bottom = 5
	sb.shadow_color = Color(border.r, border.g, border.b, 0.45 if selected else 0.25)
	sb.shadow_size = 10 if selected else 4
	add_theme_stylebox_override("panel", sb)

	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 3)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	_name = Label.new()
	_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_name.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_name.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_name.add_theme_font_size_override("font_size", 10)
	_name.add_theme_color_override("font_color", COL_TEXT)
	root.add_child(_name)

	var mid := HBoxContainer.new()
	mid.size_flags_vertical = Control.SIZE_EXPAND_FILL
	mid.add_theme_constant_override("separation", 4)
	mid.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(mid)

	var art_wrap := Control.new()
	art_wrap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	art_wrap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	art_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	art_wrap.clip_contents = true
	mid.add_child(art_wrap)

	_art = ColorRect.new()
	_art.color = Color(0.12, 0.2, 0.24)
	_art.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_art.mouse_filter = Control.MOUSE_FILTER_IGNORE
	art_wrap.add_child(_art)

	_glyph = Label.new()
	_glyph.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_glyph.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_glyph.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_glyph.mouse_filter = Control.MOUSE_FILTER_IGNORE
	art_wrap.add_child(_glyph)

	_stats = Label.new()
	_stats.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_stats.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_stats.add_theme_color_override("font_color", COL_CYAN)
	_stats.custom_minimum_size = Vector2(42, 0)
	mid.add_child(_stats)

	_meta = Label.new()
	_meta.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_meta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(_meta)

func _on_gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		pressed.emit()
		accept_event()

func _border_for(c: CardInstance, selected: bool) -> Color:
	if selected:
		return COL_GOLD
	match c.def.tipo:
		AetheriaEnums.CardType.CRIATURA:
			return COL_CYAN
		AetheriaEnums.CardType.ARTEFATO:
			return COL_GOLD
		AetheriaEnums.CardType.FEITICO:
			return Color(0.78, 0.38, 0.85) if c.def.is_response() else Color(0.85, 0.38, 0.48)
	return COL_TEAL

func _art_color(c: CardInstance) -> Color:
	match c.def.tipo:
		AetheriaEnums.CardType.CRIATURA:
			return Color(0.12, 0.28, 0.36, 1)
		AetheriaEnums.CardType.ARTEFATO:
			return Color(0.28, 0.22, 0.10, 1)
		AetheriaEnums.CardType.FEITICO:
			return Color(0.28, 0.12, 0.22, 1) if c.def.is_response() else Color(0.30, 0.12, 0.14, 1)
	return Color(0.15, 0.18, 0.2)

func _glyph_for(c: CardInstance) -> String:
	# Placeholder tipográfico até haver arte por carta.
	match c.def.tipo:
		AetheriaEnums.CardType.CRIATURA:
			return "⚔"
		AetheriaEnums.CardType.ARTEFATO:
			return "◆"
		AetheriaEnums.CardType.FEITICO:
			return "✧" if c.def.is_response() else "✦"
	return "?"

func _tipo(c: CardInstance) -> String:
	match c.def.tipo:
		AetheriaEnums.CardType.ARTEFATO: return "Artefato"
		AetheriaEnums.CardType.FEITICO: return "Feitiço"
	return "Criatura"
