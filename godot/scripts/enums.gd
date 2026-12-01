extends Object
class_name AetheriaEnums

enum CardType { CRIATURA, FEITICO, ARTEFATO }
enum CardClass { COMUM, RARA, EPICA, LENDARIA }
enum Afinidade { MANHA, TARDE, NOITE, ECLIPSE }
enum SpellTiming { NORMAL, RESPOSTA }
enum EvolucaoCategoria { NENHUMA, FORMA_SUPERIOR, VERSAO_CIBERNETICA, MODO_ANCIAO }
enum FusionKind { NONE, ARTIFACT_SAME_DECK, SAME_AFFINITY, LEGENDARY }
enum AiDifficulty { EASY, NORMAL, HARD }
enum TemporalPhase { MANHA, TARDE, NOITE, ECLIPSE }
enum TurnPhase {
	SETUP, MULLIGAN, START_TURN, DRAW, MAIN, BATTLE, END_TURN,
	RESPONSE_WINDOW, INTERCEPT_WINDOW, DISCARD_WINDOW, GAME_OVER
}
enum PlayerId { P1, P2 }
enum PendingActionType { NONE, ATTACK, SUMMON, NORMAL_SPELL }
enum UiMode {
	NONE, SELECT_HAND, SELECT_ATTACKER, SELECT_ATTACK_TARGET,
	SELECT_SPELL_TARGET, SELECT_SACRIFICE_ARTIFACT, SELECT_INTERCEPT,
	SELECT_RESPONSE, SELECT_DISCARD, SELECT_MULLIGAN, SELECT_EVOLVE_BUFF,
	SELECT_FUSION_ARTIFACT, SELECT_FUSION_HAND, SELECT_FUSION_LEGENDARY
}

static func difficulty_name(d: AiDifficulty) -> String:
	match d:
		AiDifficulty.EASY: return "Fácil"
		AiDifficulty.HARD: return "Difícil"
	return "Normal"

static func fusion_kind_from_text(texto: String) -> FusionKind:
	if texto.is_empty() or texto.findn("Não se funde") >= 0 or texto.findn("Nao se funde") >= 0:
		return FusionKind.NONE
	if texto.findn("artefato") >= 0:
		return FusionKind.ARTIFACT_SAME_DECK
	if texto.findn("afinidade") >= 0:
		return FusionKind.SAME_AFFINITY
	if texto.findn("lendár") >= 0 or texto.findn("lendaria") >= 0:
		return FusionKind.LEGENDARY
	return FusionKind.NONE

static func temporal_name(p: TemporalPhase) -> String:
	match p:
		TemporalPhase.MANHA: return "Manhã"
		TemporalPhase.TARDE: return "Tarde"
		TemporalPhase.NOITE: return "Noite"
		TemporalPhase.ECLIPSE: return "Eclipse"
	return "?"

static func phase_name(p: TurnPhase) -> String:
	match p:
		TurnPhase.MULLIGAN: return "Mulligan"
		TurnPhase.MAIN: return "Principal"
		TurnPhase.BATTLE: return "Batalha"
		TurnPhase.RESPONSE_WINDOW: return "Resposta"
		TurnPhase.INTERCEPT_WINDOW: return "Interceptação"
		TurnPhase.DISCARD_WINDOW: return "Descarte"
		TurnPhase.GAME_OVER: return "Fim"
		TurnPhase.START_TURN: return "Início"
		TurnPhase.DRAW: return "Compra"
		TurnPhase.END_TURN: return "FimTurno"
	return str(p)
