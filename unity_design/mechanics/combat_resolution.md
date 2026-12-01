# Resolução de combate

## Dano base

`damage = ATQ_atual` do atacante (com bônus de afinidade, artefatos, efeitos).  
Multiplicadores ×2: aplicar **somente o maior** (não acumulam).

## Ataque a Criatura (ou interceptação)

Ordem:

1. `remaining = damage`
2. Absorver com **Escudo** da criatura defensora → `remaining`
3. `defAtual -= remaining`
4. Se `defAtual <= 0`: destruir → Relicário
5. **Sem Transbordo:** excesso **não** vai aos Núcleos  
   **Com Transbordo:** `nucleosDefensor -= max(0, -defAtual_após_passo)` (excesso além do que zerou a DEF)

## Ataque aos Núcleos (não interceptado)

1. Absorver Escudo do **jogador** (Núcleos), se houver
2. `nucleos -= remaining`
3. Se `nucleos <= 0` → vitória do atacante

## Interceptação

Só em ataque aos Núcleos.  
Elegível: 1 criatura do defensor com `VEL >= VEL do atacante` e que ainda não interceptou neste turno.  
Se interceptar: resolver como ataque a essa criatura.

## Escudo (estrutura)

```
Shield { amount: int, turnsRemaining: int, target: Creature|Player }
```

- Dano reduz `amount` primeiro
- No Fim do turno do controlador (ou conforme texto): `turnsRemaining--`; se 0, remove
