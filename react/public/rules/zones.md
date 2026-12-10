# Zonas e limites

| Zona | Capacidade | Visibilidade |
| :--- | :--- | :--- |
| Espólio | 20 (início) | Oculta (topo conhecido só ao comprar) |
| Mão | máx 7 no Fim | Oculta ao oponente |
| Invocação | **3** Criaturas | Pública |
| Suporte | **2** Artefatos / persistentes | Pública |
| Relicário | ilimitado | Pública (face up) |

## Regras de ocupação

- Campo de invocação cheio → invocação ilegal (efeito falha; custos não voltam salvo texto).
- Suporte cheio → para jogar Artefato, sacrificar 1 próprio antes (ou texto substitui).
- Criatura destruída / Feitiço resolvido / material de fusão → Relicário.

## Identidade de carta em jogo

Cada instância no campo precisa de:

- `instanceId` (runtime)
- `cardId` (catálogo)
- `controllerId`
- stats atuais (ATQ/DEF/VEL) + base
- flags: `summonedThisTurn`, `attackedThisTurn`, `interceptedThisTurn`, `evolved`
- lista de Escudos / modifiers
