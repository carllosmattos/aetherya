# Aetheria — Protótipo Godot 4 (só mecânicas)

Hotseat 1v1 local. UI placeholder (botões/labels). Sem arte, foil, VFX ou áudio.

## Abrir

1. Instale **Godot 4.3+** (Forward+/Compatibility ok).
2. Abra a pasta `godot/` como projeto (não a raiz do repo).
3. Rode a cena principal `scenes/match_prototype.tscn` (já é a main scene).

O catálogo embutido fica em `data/all_cards.json` (vai no export Web). Em dev, também aceita `../unity_design/cards/all_cards.json`.

## Como ler a mesa (estilo TCG)

```
[FAIXA AMARELA] = o que fazer AGORA
[P2] oponente em CIMA — criaturas + suporte
[meio] fase do tempo / de quem é a vez
[P1] você embaixo — criaturas + suporte
[MÃO] cartas grandes na base (de quem está jogando no hotseat)
[direita] botões contextuais + histórico
```

Cada criatura mostra **⚔ ATQ / 🛡 DEF / 💨 VEL** e custo **E**.

## Como jogar (hotseat)

| Ação | Como |
| :--- | :--- |
| Mulligan | Clique nas cartas da mão (ficam amarelas) → **Confirmar Mulligan** |
| Jogar | Na Principal, clique na carta na mão |
| Evoluir | Clique na criatura → **Evoluir criatura marcada** |
| Artefato | Clique no slot de suporte |
| Batalha | **Ir para Batalha** → sua criatura → alvo inimigo ou **Atacar Núcleos** |
| Interceptar | Clique numa criatura com VEL suficiente, ou **Não interceptar** |
| Resposta | Jogue Feitiço Resposta da mão ou **Passar** |
| Fim | **Encerrar batalha / turno** |

Siga a **faixa amarela** no topo — ela diz o próximo passo.

### Você vs CPU
- Cada um recebe um **baralho-lore diferente** (20 cartas do catálogo / planilha).
- A CPU joga sozinha (mulligan, invocação, ataque, resposta/interceptação simples).
- Os lores possíveis: Guardião dos Ecos, Tecnorruptura, Selvagens do Vórtice, Ordem da Aurora Eterna, Sombra do Eclipse, Vespera.

## Critérios cobertos

Invocação, combate, interceptação, Resposta/Interrompe (Índice Protetor), evolução Forma Superior, fadiga (−200), mão 7, vitória em Núcleos ≤ 0 (começam em **2000**, escala alinhada ao ATQ), log de eventos no HISTÓRICO.

Stubs: ver `STUBS.md`. Dados/regras: `../unity_design/`.
