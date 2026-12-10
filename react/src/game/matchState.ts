import type { CardInstance } from './cardInstance'
import type { PlayerId } from './types'
import { RULES, type TemporalPhase } from './constants'
import type { MatchConfig } from './matchConfig'
import { DEFAULT_MATCH_CONFIG } from './matchConfig'
import {
  ensureCalendarCovers,
  segmentAt,
  type CalendarState,
  type FieldSegmentKind,
} from './temporalCalendar'
import { absorbWithShields, tickShields, type Shield } from './shield'

export type TurnPhase =
  | 'setup'
  | 'mulligan'
  | 'main'
  | 'battle'
  | 'response'
  | 'intercept'
  | 'discard'
  | 'game_over'

export type UiMode =
  | 'none'
  | 'select_hand'
  | 'select_attacker'
  | 'select_attack_target'
  | 'select_response'
  | 'select_intercept'
  | 'select_mulligan'
  | 'select_discard'

export type PendingType = 'none' | 'attack' | 'summon' | 'normal_spell'

export type PendingContinuation = 'after_summon' | 'after_attack_creature' | 'after_attack_cores' | null

export type PendingAction = {
  type: PendingType
  actor: PlayerId
  sourceId: string | null
  targetCreatureId: string | null
  targetCores: boolean
  slotIndex: number
  interrupted: boolean
  continuation: PendingContinuation
  /** Carta de feitiço aguardando resolução pós-Resposta */
  spellCard?: CardInstance
}

export type PlayerState = {
  id: PlayerId
  name: string
  núcleos: number
  energyMarker: number
  energyAvailable: number
  responseEnergy: number
  deck: CardInstance[]
  hand: CardInstance[]
  reliquary: CardInstance[]
  creatures: (CardInstance | null)[]
  support: (CardInstance | null)[]
  /** Feitiços / Respostas no slot F (visíveis até o início do próximo turno do dono). */
  spellStack: CardInstance[]
  playerShields: Shield[]
  isFirstPlayer: boolean
  playerTurnCount: number
  summonedCreatureThisTurn: boolean
  mulliganUsed: boolean
}

/** Voo 3D de zona → Espólio/Relicário (UI consome e dá ack). */
export type VisualFlight = {
  id: string
  card: CardInstance
  owner: PlayerId
  from: 'hand' | 'creature' | 'support' | 'spell'
  /** Índice na mão ou slot no campo / pilha F. */
  fromIndex: number
  to: 'reliquary' | 'deck'
}

export type MatchState = {
  p1: PlayerState
  p2: PlayerState
  /** Quem tem a vez de UI agora (pode ser defensor em Resposta/Intercept) */
  active: PlayerId
  /** Dono do turno (não muda na janela de resposta) */
  turnOwner: PlayerId
  /** Incrementa a cada passagem de vez (ampulheta) — mesmo se a CPU resolver no mesmo tick. */
  turnFlipSerial: number
  phase: TurnPhase
  uiMode: UiMode
  globalTurn: number
  /** Fase de regras/cartas (eclipses = Eclipse). */
  temporalPhase: TemporalPhase
  /** Visual do campo (distingue solar/lunar). */
  fieldVisual: FieldSegmentKind
  matchConfig: MatchConfig
  calendar: CalendarState
  log: string[]
  winner: PlayerId | 'draw' | null
  winnerText: string
  selectedHandIndex: number | null
  selectedAttackerId: string | null
  mulliganSelected: number[]
  pending: PendingAction | null
  uiHint: string
  /** Filas de animação (destruição, fim de feitiço, descarte…). */
  visualFlights: VisualFlight[]
}

/** Vista leve para cálculo de stats (afinidade / artefatos) */
export type MatchView = {
  temporalPhase: TemporalPhase
  players: Record<PlayerId, { support: (CardInstance | null)[] }>
}

export function toView(state: MatchState): MatchView {
  return {
    temporalPhase: state.temporalPhase,
    players: {
      p1: { support: state.p1.support },
      p2: { support: state.p2.support },
    },
  }
}

export function createEmptyPlayer(id: PlayerId, name: string): PlayerState {
  return {
    id,
    name,
    núcleos: RULES.startingCores * 100,
    energyMarker: 0,
    energyAvailable: 0,
    responseEnergy: 0,
    deck: [],
    hand: [],
    reliquary: [],
    creatures: [null, null, null],
    support: [null, null],
    spellStack: [],
    playerShields: [],
    isFirstPlayer: false,
    playerTurnCount: 0,
    summonedCreatureThisTurn: false,
    mulliganUsed: false,
  }
}

export function getPlayer(state: MatchState, id: PlayerId): PlayerState {
  return id === 'p1' ? state.p1 : state.p2
}

export function getOpponent(state: MatchState, id: PlayerId): PlayerState {
  return id === 'p1' ? state.p2 : state.p1
}

export function clonePlayer(p: PlayerState): PlayerState {
  return {
    ...p,
    deck: [...p.deck],
    hand: [...p.hand],
    reliquary: [...p.reliquary],
    creatures: [...p.creatures],
    support: [...p.support],
    spellStack: [...p.spellStack],
    playerShields: [...p.playerShields],
  }
}

export function cloneState(state: MatchState): MatchState {
  return {
    ...state,
    p1: clonePlayer(state.p1),
    p2: clonePlayer(state.p2),
    log: [...state.log],
    mulliganSelected: [...state.mulliganSelected],
    pending: state.pending ? { ...state.pending } : null,
    visualFlights: [...state.visualFlights],
    calendar: {
      ...state.calendar,
      segments: [...state.calendar.segments],
    },
    matchConfig: { ...state.matchConfig },
  }
}

let _flightSeq = 0
export function makeVisualFlight(
  partial: Omit<VisualFlight, 'id'> & { id?: string },
): VisualFlight {
  _flightSeq += 1
  return {
    id: partial.id ?? `vf-${_flightSeq}-${partial.card.instanceId}`,
    card: partial.card,
    owner: partial.owner,
    from: partial.from,
    fromIndex: partial.fromIndex,
    to: partial.to,
  }
}

export function ackVisualFlight(state: MatchState, flightId: string): MatchState {
  return {
    ...state,
    visualFlights: state.visualFlights.filter((f) => f.id !== flightId),
  }
}

export function setPlayer(state: MatchState, player: PlayerState): MatchState {
  return player.id === 'p1' ? { ...state, p1: player } : { ...state, p2: player }
}

export function addLog(state: MatchState, line: string): MatchState {
  return { ...state, log: [...state.log, line].slice(-120) }
}

export function refreshTemporal(state: MatchState): MatchState {
  const calendar = ensureCalendarCovers(state.calendar, state.globalTurn, state.matchConfig)
  const seg = segmentAt(calendar, state.globalTurn)
  return {
    ...state,
    calendar,
    temporalPhase: seg?.rulesPhase ?? 'Manhã',
    fieldVisual: seg?.kind ?? 'Manhã',
  }
}

export { DEFAULT_MATCH_CONFIG }

export function firstFreeSlot(slots: (CardInstance | null)[]): number {
  return slots.findIndex((s) => s == null)
}

export function findCardOnBoard(
  state: MatchState,
  instanceId: string | null,
): { player: PlayerState; zone: 'creature' | 'support'; slot: number; card: CardInstance } | null {
  if (!instanceId) return null
  for (const pid of ['p1', 'p2'] as const) {
    const p = getPlayer(state, pid)
    for (let i = 0; i < p.creatures.length; i++) {
      const c = p.creatures[i]
      if (c?.instanceId === instanceId) return { player: p, zone: 'creature', slot: i, card: c }
    }
    for (let i = 0; i < p.support.length; i++) {
      const c = p.support[i]
      if (c?.instanceId === instanceId) return { player: p, zone: 'support', slot: i, card: c }
    }
  }
  return null
}

export function replaceBoardCard(state: MatchState, card: CardInstance): MatchState {
  const found = findCardOnBoard(state, card.instanceId)
  if (!found) return state
  const p = clonePlayer(getPlayer(state, found.player.id))
  if (found.zone === 'creature') {
    p.creatures = p.creatures.map((c, i) => (i === found.slot ? card : c))
  } else {
    p.support = p.support.map((c, i) => (i === found.slot ? card : c))
  }
  return setPlayer(state, p)
}

export function removeCreatureToReliquary(state: MatchState, card: CardInstance): MatchState {
  const found = findCardOnBoard(state, card.instanceId)
  if (!found || found.zone !== 'creature') return state
  let p = clonePlayer(getPlayer(state, found.player.id))
  p.creatures = p.creatures.map((c, i) => (i === found.slot ? null : c))
  p.reliquary = [...p.reliquary, card]
  let s = setPlayer(state, p)
  s = {
    ...s,
    visualFlights: [
      ...s.visualFlights,
      makeVisualFlight({
        card,
        owner: found.player.id,
        from: 'creature',
        fromIndex: found.slot,
        to: 'reliquary',
      }),
    ],
  }
  return s
}

export function absorbPlayerShields(player: PlayerState, damage: number): {
  player: PlayerState
  remaining: number
} {
  const { remaining, shields } = absorbWithShields(player.playerShields, damage)
  return { player: { ...player, playerShields: shields }, remaining }
}

export function tickPlayerShields(player: PlayerState): PlayerState {
  return { ...player, playerShields: tickShields(player.playerShields) }
}

export function checkVictory(state: MatchState): MatchState {
  if (state.phase === 'game_over') return state
  const p1Dead = state.p1.núcleos <= 0
  const p2Dead = state.p2.núcleos <= 0
  if (p1Dead && p2Dead) {
    return addLog(
      { ...state, phase: 'game_over', winner: 'draw', winnerText: 'Empate — ambos os Núcleos chegaram a 0.', uiHint: 'Empate!' },
      'Empate — ambos os Núcleos chegaram a 0.',
    )
  }
  if (p1Dead) {
    return addLog(
      { ...state, phase: 'game_over', winner: 'p2', winnerText: 'P2 venceu!', uiHint: 'CPU venceu!' },
      'P2 venceu!',
    )
  }
  if (p2Dead) {
    return addLog(
      { ...state, phase: 'game_over', winner: 'p1', winnerText: 'P1 venceu!', uiHint: 'Você venceu!' },
      'P1 venceu!',
    )
  }
  return state
}

export function phaseLabel(phase: TurnPhase): string {
  switch (phase) {
    case 'mulligan':
      return 'Mulligan'
    case 'main':
      return 'Principal'
    case 'battle':
      return 'Batalha'
    case 'response':
      return 'Resposta'
    case 'intercept':
      return 'Interceptação'
    case 'discard':
      return 'Descarte'
    case 'game_over':
      return 'Fim'
    default:
      return phase
  }
}
