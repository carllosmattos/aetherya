extends Control

## Entrada: Você vs CPU, baralhos-lore distintos do catálogo.

func _ready() -> void:
	var ctrl := MatchController.new()
	ctrl.name = "MatchController"
	add_child(ctrl)

	var ui := MatchUI.new()
	ui.name = "MatchUI"
	ui.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	add_child(ui)
	ui.bind(ctrl)

	var path := CardCatalog.catalog_path()
	if path.is_empty():
		push_error("Catálogo de cartas não encontrado.")
		_show_fatal("Catálogo ausente.\nColoque all_cards.json em res://data/\nou unity_design/cards/ ao lado de godot/.")
		return

	ctrl.start_pve()

func _show_fatal(msg: String) -> void:
	var l := Label.new()
	l.text = msg
	l.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	add_child(l)
