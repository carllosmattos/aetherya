# Prompt — Protótipo Godot 4 Aetheria (só mecânicas, sem arte)

Adaptação de `PROMPT_UNITY_PROTOTYPE.md` para **Godot 4** (GDScript).  
Anexe/aponta a pasta `unity_design/` e o projeto em `godot/`.

---

## PROMPT (copiar a partir daqui)

Você vai criar / manter um **protótipo jogável de Aetheria** em **Godot 4** para testar **apenas as mecânicas**.

### Escopo

**FAZER**
- Motor de regras para partida **1v1 local (hotseat)**
- UI **placeholder**: `Control` / `Button` / `Label` / `RichTextLabel` — sem sprites de carta, foil, VFX, áudio
- Carregar `unity_design/cards/all_cards.json`
- Seguir `unity_design/rules/` e `unity_design/mechanics/`

**NÃO FAZER agora**
- Arte 8-bit, shaders holo/metal, animações, SFX, online

### Regras (obrigatório)

Fonte: `rules/livro_de_regras.md` + `resumo_de_mesa.md` + checklist em `mechanics/engine_checklist.md`.

- Núcleos 20 → 0; Espólio 20; zonas 3+2; mão máx 7
- Turno: Início → Compra → Principal → Batalha → Fim
- Energia + Resposta `⌊marcador/2⌋`; fases Manhã/Tarde/Noite/Eclipse
- Invocação 1/turno; combate; interceptação; Resposta/Interrompe; evolução; fadiga

### Arquitetura sugerida (Godot 4)

```
godot/
  project.godot
  scenes/match_prototype.tscn
  scripts/
    data/        # CardDefinition, CardCatalog
    runtime/     # CardInstance, PlayerState, MatchState, MatchController
    rules/       # CombatResolver, EffectSystem
    ui/          # MatchUI, MatchBootstrap
  README.md
```

- GDScript + `class_name`
- Cena principal com UI montada em código ou `.tscn` mínimo
- Dados: caminho `../unity_design` relativo ao projeto `godot/`

### Critérios de pronto

Hotseat com invocação, batalha, interceptação, Resposta/Interrompe, evolução Forma Superior, vitória por Núcleos ≤ 0, log de eventos.

### Entregáveis

- Cena `match_prototype.tscn`
- Loader JSON
- `godot/README.md` (como abrir e jogar)
- Lista de stubs

## FIM DO PROMPT
