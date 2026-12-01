extends RefCounted
class_name MatchState

class PendingAction:
	var type: int = AetheriaEnums.PendingActionType.NONE
	var actor: int = 0
	var source_card: CardInstance = null
	var target_creature: CardInstance = null
	var target_cores: bool = false
	var slot_index: int = -1
	var interrupted: bool = false

var players: Array[PlayerState] = []
var active_player: int = AetheriaEnums.PlayerId.P1
var phase: int = AetheriaEnums.TurnPhase.SETUP
var global_turn: int = 0
var temporal_phase: int = AetheriaEnums.TemporalPhase.MANHA
var game_over: bool = false
var winner_text: String = ""
var pending: PendingAction = null
var log_lines: Array[String] = []
var stubbed: Dictionary = {} # id -> true

var ui_mode: int = AetheriaEnums.UiMode.NONE
var selected_hand_index: int = -1
var selected_board: CardInstance = null

func get_player(pid: int) -> PlayerState:
	return players[pid]

func active() -> PlayerState:
	return players[active_player]

func opponent() -> PlayerState:
	return players[1 - active_player]

func get_opponent(pid: int) -> PlayerState:
	return players[1 - pid]

func add_log(msg: String) -> void:
	log_lines.append(msg)
	if log_lines.size() > 400:
		log_lines.pop_front()
	print("[Aetheria] ", msg)

func note_stub(card_id: String, text: String) -> void:
	stubbed[card_id] = true
	add_log("efeito não scriptado: %s" % text)

func update_temporal_phase() -> void:
	if global_turn <= 3:
		temporal_phase = AetheriaEnums.TemporalPhase.MANHA
	elif global_turn <= 6:
		temporal_phase = AetheriaEnums.TemporalPhase.TARDE
	elif global_turn <= 9:
		temporal_phase = AetheriaEnums.TemporalPhase.NOITE
	else:
		temporal_phase = AetheriaEnums.TemporalPhase.ECLIPSE

func check_victory() -> void:
	if game_over:
		return
	var p1_dead: bool = players[0].nucleos <= 0
	var p2_dead: bool = players[1].nucleos <= 0
	if p1_dead and p2_dead:
		game_over = true
		phase = AetheriaEnums.TurnPhase.GAME_OVER
		winner_text = "Empate — ambos os Núcleos chegaram a 0."
		add_log(winner_text)
	elif p1_dead:
		game_over = true
		phase = AetheriaEnums.TurnPhase.GAME_OVER
		winner_text = "P2 venceu!"
		add_log(winner_text)
	elif p2_dead:
		game_over = true
		phase = AetheriaEnums.TurnPhase.GAME_OVER
		winner_text = "P1 venceu!"
		add_log(winner_text)
