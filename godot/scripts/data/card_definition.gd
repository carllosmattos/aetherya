extends RefCounted
class_name CardDefinition

var id: String = ""
var nome: String = ""
var baralho: String = ""
var tipo: int = AetheriaEnums.CardType.CRIATURA
var classe: int = AetheriaEnums.CardClass.COMUM
var afinidade: int = AetheriaEnums.Afinidade.MANHA
var timing: int = AetheriaEnums.SpellTiming.NORMAL
var lore: String = ""
var habilidade: String = ""
var evolucao_categoria: int = AetheriaEnums.EvolucaoCategoria.NENHUMA
var evolucao_texto: String = ""
var fusao_permite: bool = false
var fusao_texto: String = ""
var ataque: int = 0
var defesa: int = 0
var velocidade: int = 0
var custo: int = 1
var cor_borda: String = "#888888"

func is_response() -> bool:
	return timing == AetheriaEnums.SpellTiming.RESPOSTA

func has_evolucao() -> bool:
	return evolucao_categoria != AetheriaEnums.EvolucaoCategoria.NENHUMA

func has_keyword(kw: String) -> bool:
	return habilidade.to_lower().find(kw.to_lower()) >= 0

func fusion_kind() -> int:
	if not fusao_permite and (fusao_texto.is_empty() or fusao_texto.findn("Não") >= 0):
		return AetheriaEnums.FusionKind.NONE
	return AetheriaEnums.fusion_kind_from_text(fusao_texto)

func has_impeto_base() -> bool:
	## Ímpeto incondicional (não "Ímpeto se/na/no …").
	var h: String = habilidade
	if h.findn("Ímpeto se") >= 0 or h.findn("Impeto se") >= 0:
		return false
	if h.findn("Ímpeto na") >= 0 or h.findn("Ímpeto no") >= 0:
		return false
	return has_keyword("Ímpeto") or has_keyword("Impeto")

func has_conditional_impeto() -> bool:
	var h: String = habilidade
	return h.findn("Ímpeto se") >= 0 or h.findn("Ímpeto na") >= 0 or h.findn("Ímpeto no") >= 0 \
		or h.findn("Impeto se") >= 0

func evaluates_impeto(match_state: MatchState, controller_player: PlayerState) -> bool:
	if has_impeto_base():
		return true
	var h: String = habilidade
	if h.findn("Ímpeto se a fase for Manhã") >= 0 or h.findn("Ímpeto se fase for Manhã") >= 0:
		return match_state.temporal_phase == AetheriaEnums.TemporalPhase.MANHA
	if h.findn("Ímpeto se a fase for Eclipse") >= 0 or h.findn("Ímpeto se fase for Eclipse") >= 0:
		return match_state.temporal_phase == AetheriaEnums.TemporalPhase.ECLIPSE
	if h.findn("Ímpeto na Noite ou Eclipse") >= 0:
		return match_state.temporal_phase == AetheriaEnums.TemporalPhase.NOITE \
			or match_state.temporal_phase == AetheriaEnums.TemporalPhase.ECLIPSE
	if h.findn("Ímpeto no Eclipse") >= 0:
		return match_state.temporal_phase == AetheriaEnums.TemporalPhase.ECLIPSE
	if h.findn("Ímpeto se invocada durante Noite") >= 0:
		return match_state.temporal_phase == AetheriaEnums.TemporalPhase.NOITE
	if h.findn("Ímpeto se você controla um Artefato") >= 0:
		return controller_player != null and controller_player.has_any_artifact()
	return false

func has_transbordo_base() -> bool:
	return has_keyword("Transbordo")

func has_interrompe() -> bool:
	return has_keyword("Interrompe")
