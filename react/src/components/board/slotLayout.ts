/** Posições espelhadas do tabuleiro 3D (side: -1 CPU, +1 Você) */

export type BoardSide = -1 | 1

/** Fileira da frente: C1 C2 C3 */
export const CREATURE_X = [-2.6, 0, 2.6] as const

/**
 * Fileira de trás: A1 · F · A2
 * support[0] = A1 (esquerda), support[1] = A2 (direita), F no centro.
 */
export const SUPPORT_X = [-2.6, 2.6] as const
export const SPELL_X = 0

export function creaturePos(side: BoardSide, slot: number): [number, number, number] {
  return [CREATURE_X[slot] ?? 0, 0.55, side * 2.2]
}

export function supportPos(side: BoardSide, slot: number): [number, number, number] {
  return [SUPPORT_X[slot] ?? 0, 0.55, side * 4.65]
}

export function spellPos(side: BoardSide): [number, number, number] {
  return [SPELL_X, 0.55, side * 4.65]
}

export function sideForPlayer(playerId: 'p1' | 'p2'): BoardSide {
  return playerId === 'p1' ? 1 : -1
}
