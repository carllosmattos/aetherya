# Prompt — Protótipo Unity Aetheria (só mecânicas, sem arte)

> **Nota:** o protótipo ativo do repo está em **Godot 4** (`../godot/`). Use `PROMPT_GODOT_PROTOTYPE.md` por padrão. Este arquivo permanece como referência Unity.

Copie e cole o bloco abaixo num agente/Cursor com o projeto Unity aberto.  
Anexe/aponta a pasta `unity_design/` deste repositório.

---

## PROMPT (copiar a partir daqui)

Você vai criar um **protótipo jogável de Aetheria** em **Unity** para testar **apenas as mecânicas**.

### Escopo DESTE protótipo

**FAZER**
- Motor de regras completo o bastante para uma partida 1v1 local (hotseat)
- UI **placeholder**: retângulos, textos TMP, botões — **sem sprites de carta, sem foil, sem VFX, sem áudio**
- Carregar o catálogo de `unity_design/cards/all_cards.json` (ou um baralho JSON)
- Seguir as regras em `unity_design/rules/` e a máquina de estados em `unity_design/mechanics/`

**NÃO FAZER agora**
- Arte 8-bit / templates visuais
- Shaders holo/metal/tilt 3D
- Animações de batalha, partículas, SFX
- Online / matchmaking
- Polimento cosmético

Depois criaremos a camada visual (cartas com estilos, efeitos de batalha, áudio).

---

### Regras do jogo (obrigatório respeitar)

Fonte da verdade: `unity_design/rules/livro_de_regras.md` + `resumo_de_mesa.md`.

Resumo operacional:

- **Objetivo:** reduzir **Núcleos do Tempo** do oponente a **0** (começam em **20**).
- **Espólio:** 20 cartas. Até **8** podem ser do baralho **Fragmentos do Tempo** (neutras).
- **Zonas:** 3 Invocação (Criaturas) + 2 Suporte (Artefatos) + Relicário (descarte público) + Mão (máx 7 no Fim).
- **Turno:** Início → Compra → Principal → Batalha → Fim.
- **Energia:** no Início, marcador +1 (máx 5) e **recarrega** a energia disponível para esse valor (não acumula).
- **Energia de Resposta:** `⌊marcador / 2⌋` — só paga Feitiços **Resposta**.
- **Fase do campo (turno global):** 1–3 Manhã, 4–6 Tarde, 7–9 Noite, 10+ Eclipse.
- **Bônus de afinidade** (criatura com afinidade = fase): Manhã +1 VEL; Tarde +100 ATQ; Noite +100 DEF; Eclipse +150/+150 e efeitos não Interrompíveis.
- **Invocação:** máx 1 criatura/turno; criatura invocada não ataca no mesmo turno salvo **Ímpeto**.
- **Combate:** alvo criatura ou Núcleos; interceptação em ataque aos Núcleos se VEL ≥ VEL do atacante; dano = ATQ; Escudo → DEF; sem Transbordo o excesso não passa aos Núcleos.
- **Resposta:** até 1 Feitiço Resposta por janela após invocação, declaração de ataque ou Feitiço Normal.
- **Evolução:** Forma Superior / Versão Cibernética / Modo Ancião (ver `mechanics/keywords.md`).
- **Fadiga:** Espólio vazio na compra → −2 Núcleos.

Checklist: `unity_design/mechanics/engine_checklist.md`.

---

### Dados

- Schema: `unity_design/schema/card_schema.json`
- Cartas: `unity_design/cards/all_cards.json`
- Por baralho: `unity_design/cards/*.json`
- CSV original: `unity_design/cards/baralhos_aetheria.csv`

Campos importantes: `id`, `nome`, `baralho`, `tipo` (Criatura|Feitiço|Artefato), `classe`, `afinidade`, `timing` (Normal|Resposta), `habilidade`, `evolucao`, `fusao`, `ataque`, `defesa`, `velocidade`, `custo`.

Para o protótipo: monte **dois Espólios de 20** a partir de um lore + Fragmentos (respeitando limite de 8 neutras) **ou** ofereça um botão “Deck teste Guardião dos Ecos (20)”.

---

### Arquitetura sugerida (Unity)

Pipeline: **Unity 2022 LTS ou Unity 6**, 2D/URP ok (visual mínimo).

Pastas sugeridas:

```
Assets/Aetheria/
  Data/          # ScriptableObjects / loaders JSON
  Rules/         # TurnManager, CombatResolver, Energy, PhaseClock
  Runtime/       # CardInstance, PlayerState, BoardState, Match
  UI/            # Placeholder HUD (TextMeshPro + Buttons)
  AI/            # Opcional: oponente que só passa / ataca se puder
```

Classes mínimas:

1. `CardDefinition` — dados imutáveis do JSON  
2. `CardInstance` — estado em jogo (stats atuais, escudos, flags)  
3. `PlayerState` — núcleos, energia, resposta, zonas, mão, espólio, relicário  
4. `MatchState` — jogador ativo, fase do turno, turno global, fase temporal  
5. `TurnManager` — máquina de estados  
6. `CombatResolver` — dano / interceptação / destruição  
7. `EffectSystem` — **começar pequeno**: keywords + subset de efeitos por `cardId` ou tags parseadas; o resto mostra o texto e aplica stubs documentados  
8. `MatchUI` — lista mão, campo, botões de fase, log de eventos

UI placeholder:

- Cartas na mão = botão com `nome` + `custo` + tipo  
- Campo = slots nomeados (C1 C2 C3 / A1 A2) com ATQ/DEF/VEL  
- HUD: Núcleos P1/P2, Energia, Resposta, Fase temporal, Fase do turno, Log scrollável  
- Sem imagens de arte (`ui.corBorda` pode colorir a borda do placeholder se quiser)

---

### Efeitos de carta (estratégia pragmática)

Não tente um NLP completo no dia 1.

1. Implementar keywords: Ímpeto, Transbordo, Escudo, Resposta, Interrompe.  
2. Implementar evoluções pelas 3 categorias.  
3. Para habilidades: tabela `cardId → IEffect` para as cartas do **deck de teste** (ex. Guardião dos Ecos 20 cartas).  
4. Cartas sem effect scripted: jogáveis se não tiverem gatilho obrigatório; logar “efeito não scriptado: {texto}”.

Prioridade de script no deck Guardião dos Ecos: Arquivista Rúnico, Eco Menor, cartas com Escudo/Resposta/Transbordo/Ímpeto.

---

### Critérios de “pronto” do protótipo

Uma partida hotseat completa em que:

1. Ambos compram / jogam criaturas  
2. Batalha com interceptação acontece  
3. Um Feitiço Resposta Interrompe um ataque  
4. Uma evolução Forma Superior ocorre  
5. Alguém chega a 0 Núcleos e a partida termina  
6. O log mostra cada passo (sem precisar de arte)

---

### Entregáveis

- Cena `MatchPrototype`  
- Loader JSON  
- README curto em `Assets/Aetheria/README_PROTOTYPE.md` (como jogar o hotseat)  
- Lista do que ficou stub (efeitos não scriptados)

### Fora

Não importe o template HTML. Não implemente foil/metal. Não gere assets de arte.

## FIM DO PROMPT

---

## Como usar

1. Crie/abra um projeto Unity.  
2. Copie a pasta `unity_design/` para dentro do projeto (ex. `Assets/StreamingAssets/aetheria_design/` ou ao lado do repo).  
3. Cole o **PROMPT** acima no Cursor (Agent) com a Unity como contexto.  
4. Jogue o hotseat até validar regras.  
5. Só então peça a fase 2: cartas visuais + finishes + VFX/SFX.
