/**
 * Constantes oficiais Aetheria — espelham C:\workspace\aetheria (resumo_de_mesa / zones).
 * Fonte de verdade: workspace aetheria + unity_design/.
 */

export const RULES = {
  startingCores: 20,
  deckSize: 20,
  maxFragments: 8,
  openingHand: 5,
  handLimit: 7,
  maxCreatureSlots: 3,
  maxSupportSlots: 2,
  energyMarkerMax: 5,
  fatigueCoreLoss: 2,
} as const

/** Fase de regras/cartas. Eclipses solar e lunar contam como Eclipse. */
export type TemporalPhase = 'Manhã' | 'Tarde' | 'Noite' | 'Eclipse'

/** Energia de Resposta = ⌊marcador / 2⌋ */
export function responseEnergyFromMarker(marker: number): number {
  return Math.floor(marker / 2)
}

export const AFFINITY_BONUS: Record<
  TemporalPhase,
  { atq: number; def: number; vel: number; uninterruptible: boolean }
> = {
  Manhã: { atq: 0, def: 0, vel: 1, uninterruptible: false },
  Tarde: { atq: 100, def: 0, vel: 0, uninterruptible: false },
  Noite: { atq: 0, def: 100, vel: 0, uninterruptible: false },
  Eclipse: { atq: 150, def: 150, vel: 0, uninterruptible: true },
}

/** Prefixo do Vite (`/` no dev, `/aetherya/` no GitHub Pages). */
const BASE = import.meta.env.BASE_URL

export const DATA_PATHS = {
  /** Catálogo embutido (cópia de workspace) */
  allCards: `${BASE}cards/all_cards.json`,
  cardSchema: `${BASE}cards/card_schema.json`,
  cardBack: `${BASE}assets/cards/verso.jpg?v=light-blue`,
  rulesSummary: `${BASE}rules/resumo_de_mesa.md`,
  grass: `${BASE}assets/landscape/grass.jpg`,
  clouds: `${BASE}assets/landscape/cloud-v2.jpg`,
  /** Origem canônica no disco (não servida pelo Vite) */
  workspaceRoot: 'C:\\workspace\\aetheria',
} as const
