export type CardType = 'Criatura' | 'Feitiço' | 'Artefato'
export type CardClass = 'Comum' | 'Rara' | 'Épica' | 'Lendária'
export type Afinidade = 'Manhã' | 'Tarde' | 'Noite' | 'Eclipse'
export type Timing = 'Normal' | 'Resposta'

export type CardDefinition = {
  id: string
  nome: string
  baralho: string
  tipo: CardType
  classe: CardClass
  afinidade: Afinidade
  timing: Timing
  lore?: string
  habilidade: string
  evolucao?: { categoria: string | null; texto: string } | null
  fusao?: { permite: boolean; texto: string }
  ataque?: number | null
  defesa?: number | null
  velocidade?: number | null
  custo: number
  ui?: {
    paleta?: string
    corBorda?: string
    corFundoStats?: string
  }
  catalogIndex?: number
}

export type PlayerId = 'p1' | 'p2'

export type MatchHudSnapshot = {
  name: string
  núcleos: number
  energia: number
  energiaMarcador: number
  resposta: number
  espolio: number
  mão: number
  relicario: number
}
