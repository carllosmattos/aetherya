extends RefCounted
class_name CardCatalog

var _by_id: Dictionary = {} # String -> CardDefinition
var _all: Array[CardDefinition] = []
var _by_deck: Dictionary = {} # String -> Array[CardDefinition]

const EMBEDDED_CATALOG := "res://data/all_cards.json"

static func design_root() -> String:
	var project_dir := ProjectSettings.globalize_path("res://").rstrip("/\\")
	return project_dir.path_join("..").path_join("unity_design").simplify_path()

## Caminho do catálogo: embutido (export Web/desktop) ou unity_design ao lado (dev).
static func catalog_path() -> String:
	if FileAccess.file_exists(EMBEDDED_CATALOG):
		return EMBEDDED_CATALOG
	var external := design_root().path_join("cards").path_join("all_cards.json")
	if FileAccess.file_exists(external):
		return external
	return ""

func count() -> int:
	return _all.size()

func try_get(id: String) -> CardDefinition:
	return _by_id.get(id, null)

func get_card(id: String) -> CardDefinition:
	assert(_by_id.has(id), "Carta não encontrada: " + id)
	return _by_id[id]

func get_deck(baralho: String) -> Array[CardDefinition]:
	var out: Array[CardDefinition] = []
	if not _by_deck.has(baralho):
		return out
	for item in _by_deck[baralho]:
		out.append(item as CardDefinition)
	return out

func load_from_design() -> void:
	_by_id.clear()
	_all.clear()
	_by_deck.clear()
	var path := catalog_path()
	assert(not path.is_empty() and FileAccess.file_exists(path), "Catálogo não encontrado (res://data/all_cards.json).")
	var raw := FileAccess.get_file_as_string(path)
	var data = JSON.parse_string(raw)
	assert(data is Array, "all_cards.json deve ser um array")
	for item in data:
		if item is Dictionary:
			var def: CardDefinition = from_dict(item)
			_add(def)
	print("[Aetheria] Catálogo: %d cartas em %s" % [_all.size(), path])

func _add(def: CardDefinition) -> void:
	_by_id[def.id] = def
	_all.append(def)
	if not _by_deck.has(def.baralho):
		_by_deck[def.baralho] = []
	_by_deck[def.baralho].append(def)

static func from_dict(d: Dictionary) -> CardDefinition:
	var def := CardDefinition.new()
	def.id = str(d.get("id", ""))
	def.nome = str(d.get("nome", ""))
	def.baralho = str(d.get("baralho", ""))
	def.tipo = _parse_tipo(str(d.get("tipo", "Criatura")))
	def.classe = _parse_classe(str(d.get("classe", "Comum")))
	def.afinidade = _parse_afinidade(str(d.get("afinidade", "Manhã")))
	def.timing = AetheriaEnums.SpellTiming.RESPOSTA if str(d.get("timing", "")) == "Resposta" else AetheriaEnums.SpellTiming.NORMAL
	def.lore = str(d.get("lore", ""))
	def.habilidade = str(d.get("habilidade", ""))
	var evo = d.get("evolucao", null)
	if evo is Dictionary:
		def.evolucao_categoria = _parse_evolucao(str(evo.get("categoria", "")))
		def.evolucao_texto = str(evo.get("texto", ""))
	var fusao = d.get("fusao", null)
	if fusao is Dictionary:
		def.fusao_permite = bool(fusao.get("permite", false))
		def.fusao_texto = str(fusao.get("texto", ""))
	def.ataque = int(d.get("ataque", 0) if d.get("ataque", null) != null else 0)
	def.defesa = int(d.get("defesa", 0) if d.get("defesa", null) != null else 0)
	def.velocidade = int(d.get("velocidade", 0) if d.get("velocidade", null) != null else 0)
	def.custo = int(d.get("custo", 1))
	var ui = d.get("ui", null)
	if ui is Dictionary:
		def.cor_borda = str(ui.get("corBorda", "#888888"))
	return def

static func _parse_tipo(s: String) -> int:
	if s == "Artefato":
		return AetheriaEnums.CardType.ARTEFATO
	if s == "Feitiço" or s == "Feitico":
		return AetheriaEnums.CardType.FEITICO
	return AetheriaEnums.CardType.CRIATURA

static func _parse_classe(s: String) -> int:
	if s == "Rara":
		return AetheriaEnums.CardClass.RARA
	if s.begins_with("Ép") or s.begins_with("Ep"):
		return AetheriaEnums.CardClass.EPICA
	if s.begins_with("Lend"):
		return AetheriaEnums.CardClass.LENDARIA
	return AetheriaEnums.CardClass.COMUM

static func _parse_afinidade(s: String) -> int:
	if s == "Tarde":
		return AetheriaEnums.Afinidade.TARDE
	if s == "Noite":
		return AetheriaEnums.Afinidade.NOITE
	if s == "Eclipse":
		return AetheriaEnums.Afinidade.ECLIPSE
	return AetheriaEnums.Afinidade.MANHA

static func _parse_evolucao(s: String) -> int:
	if s.is_empty():
		return AetheriaEnums.EvolucaoCategoria.NENHUMA
	if s.findn("Forma Superior") >= 0:
		return AetheriaEnums.EvolucaoCategoria.FORMA_SUPERIOR
	if s.findn("Cibern") >= 0:
		return AetheriaEnums.EvolucaoCategoria.VERSAO_CIBERNETICA
	if s.findn("Anci") >= 0:
		return AetheriaEnums.EvolucaoCategoria.MODO_ANCIAO
	return AetheriaEnums.EvolucaoCategoria.NENHUMA
