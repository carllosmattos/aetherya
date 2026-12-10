extends Node3D

## Mundo 3D = tabuleiro construído (layout da referência).
## UI 2D só em overlay — não usa a JPG como mesa.

var _board: BoardTable3D
var _ui: MatchUI
var _ctrl: MatchController

func _ready() -> void:
	_ctrl = MatchController.new()
	_ctrl.name = "MatchController"
	add_child(_ctrl)

	_board = BoardTable3D.new()
	_board.name = "BoardTable3D"
	add_child(_board)
	_board.bind_match(_ctrl)
	_board.slot_clicked.connect(_on_board_slot_clicked)

	var layer := CanvasLayer.new()
	layer.name = "UIOverlay"
	layer.layer = 10
	add_child(layer)

	var host := Control.new()
	host.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	host.mouse_filter = Control.MOUSE_FILTER_PASS
	layer.add_child(host)

	_ui = MatchUI.new()
	_ui.name = "MatchUI"
	_ui.use_world_board = true
	_ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_ui.mouse_filter = Control.MOUSE_FILTER_PASS
	host.add_child(_ui)
	_ui.bind(_ctrl)

	var path := CardCatalog.catalog_path()
	if path.is_empty():
		push_error("Catálogo de cartas não encontrado.")
		_show_fatal("Catálogo ausente.")
		return

	_ctrl.start_pve()

func _on_board_slot_clicked(owner_id: int, kind: String, index: int) -> void:
	if _ctrl == null or _ctrl.state == null:
		return
	if _ctrl.is_ai_turn_to_act() and owner_id == _ctrl.ai_player_id and kind != "reliquary":
		return
	match kind:
		"creature":
			_ctrl.on_creature_clicked(owner_id, index)
		"support":
			if owner_id == _ctrl.state.active_player:
				_ctrl.on_support_clicked(index)

func _show_fatal(msg: String) -> void:
	var layer := CanvasLayer.new()
	layer.layer = 100
	add_child(layer)
	var l := Label.new()
	l.text = msg
	l.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	layer.add_child(l)
