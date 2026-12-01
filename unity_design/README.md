# Aetheria — Pacote de Design (engine-agnóstico)

Base oficial de **regras + dados + mecânicas** para implementar Aetheria.  
Protótipo jogável atual: **Godot 4** em `../godot/`.

Este pacote é **só regras + dados + mecânicas**.  
**Sem arte, sem foil, sem VFX/SFX** — isso vem depois.

## Conteúdo

| Pasta / arquivo | Uso |
| :--- | :--- |
| `rules/` | Livro de regras completo + resumo de mesa |
| `mechanics/` | Máquina de estados, combate, keywords (visão engine) |
| `cards/` | Catálogo JSON + CSV fonte (200 cartas) |
| `schema/` | Contrato de dados da carta (JSON / recursos do engine) |
| `PROMPT_GODOT_PROTOTYPE.md` | **Prompt pronto** — protótipo Godot 4 sem arte |
| `PROMPT_UNITY_PROTOTYPE.md` | Prompt legado Unity (opcional) |

## Fluxo recomendado

1. Ler `rules/resumo_de_mesa.md` (visão rápida).
2. Abrir `../godot/` no Godot 4 e jogar o hotseat — ou usar `PROMPT_GODOT_PROTOTYPE.md`.
3. Carregar cartas de `cards/all_cards.json` (ou por baralho).
4. Depois: UI visual 8-bit, finishes, VFX de batalha, áudio.

## Constantes-chave

- Núcleos iniciais: **20**
- Espólio: **20** cartas (até **8** Fragmentos do Tempo)
- Campo: **3** criaturas + **2** suporte
- Mão: compra inicial **5**, limite **7**
- Energia: marcador 0→5 (+1 no Início); não acumula entre turnos
- Energia de Resposta: `⌊marcador / 2⌋`
- Fases: Manhã (1–3) → Tarde (4–6) → Noite (7–9) → Eclipse (10+)

## Baralhos no catálogo

| Baralho | Cartas | Papel |
| :--- | ---: | :--- |
| Guardião dos Ecos | 20 | Lore |
| Tecnorruptura | 20 | Lore |
| Selvagens do Vórtice | 20 | Lore |
| Ordem da Aurora Eterna | 20 | Lore |
| Sombra do Eclipse | 20 | Lore |
| Vespera | 20 | Lore |
| Fragmentos do Tempo | 80 | Neutras |

## Fora de escopo deste pacote

- Templates HTML / CSS de carta (`cards/8bit/frente/template/`)
- Finishes foil / metal (fase visual posterior)
- Geração de arte 8-bit
