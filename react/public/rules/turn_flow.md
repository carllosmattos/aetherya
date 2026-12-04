# Fluxo de turno — máquina de estados (Unity)

## Estados sugeridos

```
Setup → Mulligan → (loop)
  StartTurn → Draw → Main → Battle → EndTurn → (outro jogador) → …
→ GameOver
```

## Setup

1. Cada jogador: Espólio 20 embaralhado, Núcleos = 20, marcador Energia = 0, Energia disponível = 0, Energia Resposta = 0.
2. Compra 5.
3. Mulligan opcional **1×**: devolver N ao fundo, embaralhar, comprar N.
4. Define 1º jogador. Fase do campo = **Manhã**. Turno global = 0 (sobe no primeiro Início).

## StartTurn (Início)

Ordem estrita:

1. `energyMarker = min(5, energyMarker + 1)`
2. `energyAvailable = energyMarker` (recarrega; não acumula)
3. `responseEnergy = floor(energyMarker / 2)` (substitui a anterior)
4. `globalTurn += 1` → atualiza fase (Manhã/Tarde/Noite/Eclipse)
5. Dispara triggers “no início do turno”
6. Aplica/atualiza bônus de afinidade em criaturas

## Draw (Compra)

- Se `isFirstPlayer && playerTurnCount == 1`: pular compra.
- Senão: se Espólio vazio → `nucleos -= 2` (fadiga), sem compra; senão compra 1.

## Main (Principal)

Ações legais (enquanto energia/zonas permitirem):

- Invocar **1** Criatura (custo Energia do Tempo; zona livre; sem atacar neste turno salvo Ímpeto)
- Jogar Artefato (máx 2 suporte; se cheio, sacrificar 1 antes)
- Jogar Feitiço **Normal** (paga Energia do Tempo → Relicário ao resolver)
- Evoluir (1× por criatura, condições da categoria)
- Fundir (se fusão permitida + materiais)

Após invocação / Feitiço Normal: abrir **janela de Resposta** para o oponente (§9).

## Battle

Para cada criatura elegível (não “invocada neste turno” sem Ímpeto; ainda não atacou):

1. Declarar alvo: Criatura inimiga **ou** Núcleos
2. Janela de Resposta
3. Se alvo = Núcleos: oponente pode interceptar com 1 criatura `VEL >= VEL atacante` (1 interceptação/criatura/turno)
4. Resolver combate (`combat_resolution.md`)

## EndTurn

1. Expira efeitos “até fim do turno”
2. Tick de Escudos (duração −1; remove em 0)
3. Tick de Artefatos com duração
4. Se mão > 7: jogador descarta até 7
5. Passa a vez

## GameOver

- Núcleos ≤ 0 → derrota imediata
- Ambos ≤ 0 no mesmo instante → empate

## Fase do campo

| Turno global | Fase |
| ---: | :--- |
| 1–3 | Manhã |
| 4–6 | Tarde |
| 7–9 | Noite |
| 10+ | Eclipse |

Bônus (só criatura com afinidade = fase):

- Manhã: +1 VEL
- Tarde: +100 ATQ
- Noite: +100 DEF
- Eclipse: +150 ATQ, +150 DEF; efeitos **não Interrompíveis**
