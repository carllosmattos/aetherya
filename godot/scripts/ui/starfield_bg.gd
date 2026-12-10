extends Control
class_name StarfieldBg

## Fundo cósmico procedural (estrelas + névoa teal) — não usa o JPG do mockup.

var _stars: PackedVector2Array = PackedVector2Array()
var _star_sizes: PackedFloat32Array = PackedFloat32Array()
var _star_alphas: PackedFloat32Array = PackedFloat32Array()

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	_regen()
	resized.connect(_regen)

func _regen() -> void:
	_stars.clear()
	_star_sizes.clear()
	_star_alphas.clear()
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	var area: Vector2 = size
	if area.x < 2.0 or area.y < 2.0:
		area = Vector2(1600, 900)
	for i in range(90):
		_stars.append(Vector2(rng.randf() * area.x, rng.randf() * area.y))
		_star_sizes.append(rng.randf_range(0.8, 2.4))
		_star_alphas.append(rng.randf_range(0.25, 0.9))
	queue_redraw()

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.03, 0.05, 0.07, 1.0))
	# Névoa teal
	var c := size * 0.5
	draw_circle(c + Vector2(-size.x * 0.12, -size.y * 0.05), size.y * 0.42, Color(0.08, 0.32, 0.36, 0.16))
	draw_circle(c + Vector2(size.x * 0.18, size.y * 0.08), size.y * 0.36, Color(0.06, 0.22, 0.30, 0.14))
	draw_circle(c + Vector2(0, size.y * 0.2), size.y * 0.5, Color(0.04, 0.12, 0.16, 0.18))
	for i in range(_stars.size()):
		var a: float = _star_alphas[i]
		draw_circle(_stars[i], _star_sizes[i], Color(0.85, 0.95, 1.0, a))
	# Vinheta
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.0, 0.0, 0.0, 0.22))
