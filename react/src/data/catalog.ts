import { DATA_PATHS } from '../game/constants'
import type { CardDefinition } from '../game/types'

let cache: CardDefinition[] | null = null

export async function loadCardCatalog(): Promise<CardDefinition[]> {
  if (cache) return cache
  const res = await fetch(DATA_PATHS.allCards)
  if (!res.ok) {
    throw new Error(`Falha ao carregar catálogo: ${res.status}`)
  }
  const data = (await res.json()) as CardDefinition[]
  cache = data
  return data
}

export function decksInCatalog(cards: CardDefinition[]): string[] {
  return [...new Set(cards.map((c) => c.baralho))].sort()
}
