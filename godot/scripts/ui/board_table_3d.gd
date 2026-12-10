extends Node3D
class_name BoardTable3D

## Tabuleiro CONSTRUÍDO (não é a JPG do conceito).
## Layout da referência: mesa ornada, 3+2 slots/lado, Relicário, Espólio, ampulheta central.

signal slot_clicked(owner_id: int, kind: String, index: int)

var _camera: Camera3D
var _hourglass: Node3D
var _hourglass_busy: bool = false
var _slot_markers: Dictionary = {}
var _card_tokens: Dictionary = {}
var _last_active: int = -1
var _match_ctrl: MatchController

const COL_STONE := Color(0.09, 0.10, 0.12)
const COL_STONE_DARK := Color(0.05, 0.06, 0.08)
const COL_GOLD := Color(0.78, 0.62, 0.28)
const COL_CYAN := Color(0.25, 0.78, 0.92)
const COL_SLOT := Color(0.07, 0.12, 0.16)

func _ready() -> void:
	_build_environment()
	_build_table()
	_build_energy_lines()
	_build_corner_orbs()
	_build_hourglass()
	_build_slots()
	_build_camera()
	_build_lights()

func bind_match(ctrl: MatchController) -> void:
	if ctrl == null:
		return
	_match_ctrl = ctrl
	ctrl.state_changed.connect(func(): _on_match_changed(ctrl))
	_on_match_changed(ctrl)

func play_turn_flip() -> void:
	if _hourglass == null or _hourglass_busy:
		return
	_hourglass_busy = true
	var tw := create_tween()
	tw.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	var start_r: float = _hourglass.rotation_degrees.z
	tw.tween_property(_hourglass, "rotation_degrees:z", start_r + 180.0, 0.6)
	tw.parallel().tween_property(_hourglass, "position:y", 1.05, 0.3)
	tw.chain().tween_property(_hourglass, "position:y", 0.72, 0.3)
	tw.tween_callback(func(): _hourglass_busy = false)

func _on_match_changed(ctrl: MatchController) -> void:
	if ctrl.state == null:
		return
	var active: int = ctrl.state.active_player
	if _last_active >= 0 and active != _last_active:
		play_turn_flip()
	_last_active = active
	_sync_cards(ctrl)

func _key(owner_id: int, kind: String, index: int) -> String:
	return "%d_%s_%d" % [owner_id, kind, index]

func _mat(color: Color, emission: Color = Color.BLACK, emit_energy: float = 0.0, metallic: float = 0.35, rough: float = 0.45) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.metallic = metallic
	m.roughness = rough
	if emit_energy > 0.0:
		m.emission_enabled = true
		m.emission = emission
		m.emission_energy_multiplier = emit_energy
	return m

func _box(
	size: Vector3,
	color: Color,
	pos: Vector3,
	parent: Node = null,
	emission: Color = Color.BLACK,
	emit_e: float = 0.0,
	metallic: float = 0.35,
	rough: float = 0.45
) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	mi.material_override = _mat(color, emission, emit_e, metallic, rough)
	mi.position = pos
	(parent if parent else self).add_child(mi)
	return mi

func _build_environment() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.01, 0.025, 0.045)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.4, 0.5, 0.6)
	e.ambient_light_energy = 0.7
	e.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	e.glow_enabled = false
	env.environment = e
	add_child(env)

	var rng := RandomNumberGenerator.new()
	rng.seed = 42
	for i in range(50):
		var star := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = rng.randf_range(0.02, 0.05)
		sm.height = sm.radius * 2.0
		star.mesh = sm
		var smat := StandardMaterial3D.new()
		smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		smat.albedo_color = Color(0.85, 0.92, 1.0, rng.randf_range(0.4, 1.0))
		star.material_override = smat
		star.position = Vector3(rng.randf_range(-22, 22), rng.randf_range(-2, 16), rng.randf_range(-28, -8))
		add_child(star)

	# Planetas distantes (discos simples)
	_planet(Vector3(-10, 6, -18), 1.8, Color(0.35, 0.2, 0.15))
	_planet(Vector3(12, 4, -20), 1.2, Color(0.15, 0.25, 0.4))

func _planet(pos: Vector3, radius: float, color: Color) -> void:
	var p := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = radius
	sm.height = radius * 2.0
	p.mesh = sm
	p.material_override = _mat(color, color.lightened(0.2), 0.15, 0.1, 0.8)
	p.position = pos
	add_child(p)

func _build_table() -> void:
	# Laje principal
	_box(Vector3(10.0, 0.55, 10.0), COL_STONE, Vector3(0, -0.2, 0), self, Color(0.05, 0.08, 0.1), 0.05)
	# Topo um pouco mais claro
	_box(Vector3(9.7, 0.08, 9.7), Color(0.12, 0.13, 0.15), Vector3(0, 0.1, 0))
	# Moldura ouro
	_box(Vector3(10.2, 0.12, 0.18), COL_GOLD, Vector3(0, 0.12, -5.05), self, COL_GOLD, 0.25, 0.85)
	_box(Vector3(10.2, 0.12, 0.18), COL_GOLD, Vector3(0, 0.12, 5.05), self, COL_GOLD, 0.25, 0.85)
	_box(Vector3(0.18, 0.12, 10.2), COL_GOLD, Vector3(-5.05, 0.12, 0), self, COL_GOLD, 0.25, 0.85)
	_box(Vector3(0.18, 0.12, 10.2), COL_GOLD, Vector3(5.05, 0.12, 0), self, COL_GOLD, 0.25, 0.85)
	# Cantos
	for c in [Vector3(-4.7, 0.2, -4.7), Vector3(4.7, 0.2, -4.7), Vector3(-4.7, 0.2, 4.7), Vector3(4.7, 0.2, 4.7)]:
		_box(Vector3(0.55, 0.22, 0.55), COL_GOLD, c, self, COL_GOLD, 0.35, 0.9)

func _build_energy_lines() -> void:
	# Cruz ciano no centro (como a referência)
	_box(Vector3(9.2, 0.04, 0.1), COL_CYAN, Vector3(0, 0.16, 0), self, COL_CYAN, 1.6, 0.1)
	_box(Vector3(0.1, 0.04, 9.2), COL_CYAN, Vector3(0, 0.16, 0), self, COL_CYAN, 1.6, 0.1)
	# Anel central
	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.55
	tm.outer_radius = 0.72
	ring.mesh = tm
	ring.material_override = _mat(COL_CYAN, COL_CYAN, 1.8, 0.2, 0.25)
	ring.rotation_degrees = Vector3(90, 0, 0)
	ring.position = Vector3(0, 0.18, 0)
	add_child(ring)

func _build_corner_orbs() -> void:
	for p in [
		Vector3(-4.6, 0.45, 0), Vector3(4.6, 0.45, 0),
		Vector3(0, 0.45, -4.6), Vector3(0, 0.45, 4.6)
	]:
		var orb := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.16
		sm.height = 0.32
		orb.mesh = sm
		orb.material_override = _mat(COL_CYAN, COL_CYAN, 2.2, 0.1, 0.2)
		orb.position = p
		add_child(orb)

func _build_hourglass() -> void:
	_hourglass = Node3D.new()
	_hourglass.name = "Hourglass"
	_hourglass.position = Vector3(0, 0.72, 0)
	add_child(_hourglass)

	var glow := _mat(COL_CYAN, COL_CYAN, 2.4, 0.15, 0.2)
	var gold := _mat(COL_GOLD, COL_GOLD, 0.4, 0.9, 0.25)

	var top := MeshInstance3D.new()
	var c1 := CylinderMesh.new()
	c1.top_radius = 0.03
	c1.bottom_radius = 0.32
	c1.height = 0.5
	top.mesh = c1
	top.material_override = glow
	top.position = Vector3(0, 0.3, 0)
	_hourglass.add_child(top)

	var bot := MeshInstance3D.new()
	var c2 := CylinderMesh.new()
	c2.top_radius = 0.32
	c2.bottom_radius = 0.03
	c2.height = 0.5
	bot.mesh = c2
	bot.material_override = glow
	bot.position = Vector3(0, -0.3, 0)
	_hourglass.add_child(bot)

	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.2
	tm.outer_radius = 0.3
	ring.mesh = tm
	ring.material_override = gold
	ring.rotation_degrees = Vector3(90, 0, 0)
	_hourglass.add_child(ring)

	var light := OmniLight3D.new()
	light.light_color = COL_CYAN
	light.light_energy = 2.0
	light.omni_range = 4.0
	light.position = Vector3(0, 0.5, 0)
	_hourglass.add_child(light)

func _build_camera() -> void:
	_camera = Camera3D.new()
	_camera.name = "BoardCamera"
	_camera.position = Vector3(0.0, 10.2, 9.4)
	_camera.look_at(Vector3(0.0, 0.1, 0.0))
	_camera.fov = 35.0
	_camera.current = true
	add_child(_camera)

func _build_lights() -> void:
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, 28, 0)
	sun.light_energy = 1.05
	sun.light_color = Color(0.9, 0.95, 1.0)
	add_child(sun)
	var fill := OmniLight3D.new()
	fill.position = Vector3(0, 5.0, 3.0)
	fill.light_color = Color(0.4, 0.75, 0.95)
	fill.light_energy = 1.3
	fill.omni_range = 14.0
	add_child(fill)

func _build_slots() -> void:
	var p1 := AetheriaEnums.PlayerId.P1
	var p2 := AetheriaEnums.PlayerId.P2
	# Você (+Z)
	_make_card_slot(p1, "creature", 0, Vector3(-2.15, 0.18, 1.65))
	_make_card_slot(p1, "creature", 1, Vector3(0.0, 0.18, 1.65))
	_make_card_slot(p1, "creature", 2, Vector3(2.15, 0.18, 1.65))
	_make_card_slot(p1, "support", 0, Vector3(-1.25, 0.18, 3.35), true)
	_make_card_slot(p1, "support", 1, Vector3(1.25, 0.18, 3.35), true)
	_make_pile(p1, "reliquary", Vector3(-4.25, 0.2, 2.4), "RELICÁRIO")
	_make_pile(p1, "spoil", Vector3(4.25, 0.2, 2.4), "ESPÓLIO")
	# CPU (-Z)
	_make_card_slot(p2, "creature", 0, Vector3(-2.15, 0.18, -1.65))
	_make_card_slot(p2, "creature", 1, Vector3(0.0, 0.18, -1.65))
	_make_card_slot(p2, "creature", 2, Vector3(2.15, 0.18, -1.65))
	_make_card_slot(p2, "support", 0, Vector3(-1.25, 0.18, -3.35), true)
	_make_card_slot(p2, "support", 1, Vector3(1.25, 0.18, -3.35), true)
	_make_pile(p2, "reliquary", Vector3(-4.25, 0.2, -2.4), "RELICÁRIO")
	_make_pile(p2, "spoil", Vector3(4.25, 0.2, -2.4), "ESPÓLIO")

func _make_card_slot(owner_id: int, kind: String, index: int, pos: Vector3, support: bool = false) -> void:
	var key := _key(owner_id, kind, index)
	var marker := Marker3D.new()
	marker.name = key
	marker.position = pos
	add_child(marker)
	_slot_markers[key] = marker

	var w: float = 1.15 if not support else 1.0
	var d: float = 1.55 if not support else 1.25
	# Recesso
	_box(Vector3(w, 0.06, d), COL_SLOT, Vector3(0, 0.0, 0), marker, COL_CYAN, 0.15)
	# Borda ouro
	_box(Vector3(w + 0.12, 0.05, 0.06), COL_GOLD, Vector3(0, 0.04, -d * 0.5), marker, COL_GOLD, 0.3, 0.85)
	_box(Vector3(w + 0.12, 0.05, 0.06), COL_GOLD, Vector3(0, 0.04, d * 0.5), marker, COL_GOLD, 0.3, 0.85)
	_box(Vector3(0.06, 0.05, d), COL_GOLD, Vector3(-w * 0.5, 0.04, 0), marker, COL_GOLD, 0.3, 0.85)
	_box(Vector3(0.06, 0.05, d), COL_GOLD, Vector3(w * 0.5, 0.04, 0), marker, COL_GOLD, 0.3, 0.85)

	var tag := Label3D.new()
	tag.text = ("C%d" % (index + 1)) if kind == "creature" else ("S%d" % (index + 1))
	tag.font_size = 48
	tag.position = Vector3(0, 0.08, 0)
	tag.modulate = Color(0.55, 0.75, 0.85, 0.55)
	tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	marker.add_child(tag)

	var area := Area3D.new()
	area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(w, 0.35, d)
	col.shape = shape
	area.add_child(col)
	area.position = Vector3(0, 0.12, 0)
	var oid := owner_id
	var k := kind
	var idx := index
	area.input_event.connect(func(_c, event, _p, _n, _i):
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			slot_clicked.emit(oid, k, idx)
	)
	marker.add_child(area)

func _make_pile(owner_id: int, kind: String, pos: Vector3, title: String) -> void:
	var key := _key(owner_id, kind, 0)
	var marker := Marker3D.new()
	marker.name = key
	marker.position = pos
	add_child(marker)
	_slot_markers[key] = marker

	_box(Vector3(1.0, 0.15, 1.35), COL_STONE_DARK, Vector3(0, 0.05, 0), marker)
	_box(Vector3(1.1, 0.06, 1.45), COL_GOLD, Vector3(0, 0.0, 0), marker, COL_GOLD, 0.35, 0.85)

	var lab := Label3D.new()
	lab.text = title
	lab.font_size = 36
	lab.position = Vector3(0, 0.45, 0)
	lab.modulate = COL_GOLD
	lab.outline_size = 4
	lab.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	marker.add_child(lab)

	var area := Area3D.new()
	area.input_ray_pickable = true
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = Vector3(1.15, 0.4, 1.5)
	col.shape = shape
	area.add_child(col)
	var oid := owner_id
	var k := kind
	area.input_event.connect(func(_c, event, _p, _n, _i):
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			slot_clicked.emit(oid, k, 0)
	)
	marker.add_child(area)

func _sync_cards(ctrl: MatchController) -> void:
	var s: MatchState = ctrl.state
	for owner_id in [AetheriaEnums.PlayerId.P1, AetheriaEnums.PlayerId.P2]:
		var p: PlayerState = s.get_player(owner_id)
		for i in range(3):
			_set_token(owner_id, "creature", i, p.creatures[i] as CardInstance, s)
		for i in range(2):
			_set_token(owner_id, "support", i, p.support[i] as CardInstance, s)
		_set_pile_count(owner_id, "reliquary", p.reliquary.size())
		_set_pile_count(owner_id, "spoil", p.deck.size())

func _set_token(owner_id: int, kind: String, index: int, card: CardInstance, state: MatchState) -> void:
	var key := _key(owner_id, kind, index)
	var marker: Marker3D = _slot_markers.get(key) as Marker3D
	if marker == null:
		return
	if _card_tokens.has(key):
		var old: Node = _card_tokens[key]
		if is_instance_valid(old):
			old.queue_free()
		_card_tokens.erase(key)
	if card == null:
		return
	var token := Node3D.new()
	marker.add_child(token)
	_card_tokens[key] = token

	var body := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = Vector3(1.0, 0.05, 1.35) if kind == "creature" else Vector3(0.9, 0.05, 1.1)
	body.mesh = box
	var col := Color(0.12, 0.22, 0.3)
	match card.def.tipo:
		AetheriaEnums.CardType.ARTEFATO:
			col = Color(0.28, 0.22, 0.1)
		AetheriaEnums.CardType.FEITICO:
			col = Color(0.28, 0.12, 0.2)
	body.material_override = _mat(col, col.lightened(0.15), 0.35)
	body.position = Vector3(0, 0.1, 0)
	token.add_child(body)

	var lab := Label3D.new()
	lab.position = Vector3(0, 0.2, 0)
	lab.font_size = 40
	lab.modulate = Color(0.95, 0.93, 0.85)
	lab.outline_size = 5
	lab.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	if card.def.tipo == AetheriaEnums.CardType.CRIATURA:
		lab.text = "%s\n%d / %d / %d" % [card.def.nome, card.get_attack(state), card.current_def, card.get_speed(state)]
	else:
		lab.text = "%s\nE%d" % [card.def.nome, card.def.custo]
	token.add_child(lab)

func _set_pile_count(owner_id: int, kind: String, count: int) -> void:
	var key := _key(owner_id, kind, 0) + "_count"
	var marker: Marker3D = _slot_markers.get(_key(owner_id, kind, 0)) as Marker3D
	if marker == null:
		return
	if _card_tokens.has(key):
		var old: Node = _card_tokens[key]
		if is_instance_valid(old):
			old.queue_free()
		_card_tokens.erase(key)
	var lab := Label3D.new()
	lab.text = str(count)
	lab.font_size = 56
	lab.position = Vector3(0, 0.7, 0)
	lab.modulate = Color(0.9, 0.95, 1.0)
	lab.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	marker.add_child(lab)
	_card_tokens[key] = lab
