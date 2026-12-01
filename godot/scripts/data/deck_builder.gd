extends RefCounted
class_name DeckBuilder

## Monta Espólios de 20 a partir dos baralhos-lore do catálogo (já balanceados na planilha).
## Cada jogador recebe um lore diferente para haver identidade e matchup.

const LORES: PackedStringArray = [
	"Guardião dos Ecos",
	"Tecnorruptura",
	"Selvagens do Vórtice",
	"Ordem da Aurora Eterna",
	"Sombra do Eclipse",
	"Vespera",
]

static func pick_pair(rng: RandomNumberGenerator) -> Dictionary:
	var a: int = rng.randi_range(0, LORES.size() - 1)
	var b: int = rng.randi_range(0, LORES.size() - 2)
	if b >= a:
		b += 1
	return {"p1": LORES[a], "p2": LORES[b]}

static func pick_other_lore(exclude: String, rng: RandomNumberGenerator) -> String:
	var opts: PackedStringArray = []
	for l in LORES:
		if l != exclude:
			opts.append(l)
	if opts.is_empty():
		return exclude
	return opts[rng.randi_range(0, opts.size() - 1)]

static func build_lore_deck(catalog: CardCatalog, lore_name: String) -> Array[CardDefinition]:
	var defs: Array[CardDefinition] = catalog.get_deck(lore_name)
	# Os JSON por lore já têm 20 cartas com curva/relação interna.
	if defs.size() > 20:
		defs = defs.slice(0, 20)
	return defs
