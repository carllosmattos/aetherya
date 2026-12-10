import { canAttackThisTurn, getSpeed, isResponse, type CardInstance } from './cardInstance'
import {
  bindSimpleAi,
  confirmMulligan,
  goToBattle,
  selectHandCard,
  playHandCardAuto,
  selectAttacker,
  attackCores,
  attackCreature,
  passResponse,
  playResponse,
  passIntercept,
  interceptWith,
  endTurn,
} from './matchEngine'
import {
  type MatchState,
  getPlayer,
  toView,
  firstFreeSlot,
} from './matchState'

/** Delay entre passos da CPU (ms) — dá tempo ao giro da ampulheta e às animações. */
export function aiStepDelayMs(phase: MatchState['phase']): number {
  switch (phase) {
    case 'mulligan':
      return 700
    case 'main':
      return 900
    case 'battle':
      return 950
    case 'response':
    case 'intercept':
      return 750
    case 'discard':
      return 550
    default:
      return 800
  }
}

/**
 * Um único passo da CPU. O motor não chama mais a IA no mesmo tick —
 * `useMatch` agenda estes passos com delay.
 */
export function runSimpleAiStep(state: MatchState): MatchState {
  if (state.phase === 'game_over' || state.active !== 'p2') return state

  switch (state.phase) {
    case 'mulligan':
      return aiMulligan(state)
    case 'main':
      return aiMainStep(state)
    case 'battle':
      return aiBattleStep(state)
    case 'response':
      return aiResponse(state)
    case 'intercept':
      return aiIntercept(state)
    case 'discard':
      return aiDiscardStep(state)
    default:
      return state
  }
}

function aiMulligan(state: MatchState): MatchState {
  let s = state
  const p = getPlayer(s, 'p2')
  for (let i = 0; i < p.hand.length; i++) {
    const c = p.hand[i]
    if (c.def.custo >= 4 || isResponse(c.def)) {
      s = selectHandCard(s, i)
    }
  }
  return confirmMulligan(s)
}

/** Uma carta jogada, ou vai à batalha se não houver jogada. */
function aiMainStep(state: MatchState): MatchState {
  if (state.phase !== 'main' || state.active !== 'p2') return state
  const p = getPlayer(state, 'p2')

  if (!p.summonedCreatureThisTurn && firstFreeSlot(p.creatures) >= 0) {
    const idx = cheapest(p.hand, 'Criatura', p.energyAvailable)
    if (idx >= 0) return playHandCardAuto(state, idx)
  }
  if (firstFreeSlot(p.support) >= 0) {
    const idx = cheapest(p.hand, 'Artefato', p.energyAvailable)
    if (idx >= 0) return playHandCardAuto(state, idx)
  }
  {
    const idx = cheapestSpell(p.hand, p.energyAvailable)
    if (idx >= 0) return playHandCardAuto(state, idx)
  }
  return goToBattle(state)
}

/** Um ataque, ou encerra o turno se não houver mais. */
function aiBattleStep(state: MatchState): MatchState {
  if (state.phase !== 'battle' || state.active !== 'p2') return state

  for (let i = 0; i < 3; i++) {
    const c = state.p2.creatures[i]
    if (!c || !canAttackThisTurn(c)) continue
    let s = selectAttacker(state, i)
    if (s.uiMode !== 'select_attack_target') continue

    let target: number | null = null
    let weakest = Infinity
    s.p1.creatures.forEach((t, ti) => {
      if (t && t.currentDef < weakest) {
        weakest = t.currentDef
        target = ti
      }
    })
    if (target != null && weakest <= 500) return attackCreature(s, target)
    return attackCores(s)
  }
  return endTurn(state)
}

function aiResponse(state: MatchState): MatchState {
  const p = getPlayer(state, 'p2')
  const idx = p.hand.findIndex(
    (c) => isResponse(c.def) && c.def.custo <= p.responseEnergy && /interrompe/i.test(c.def.habilidade),
  )
  if (idx >= 0 && state.pending?.type === 'attack') return playResponse(state, idx)
  return passResponse(state)
}

function aiIntercept(state: MatchState): MatchState {
  if (!state.selectedAttackerId) return passIntercept(state)
  const view = toView(state)
  const atk = [...state.p1.creatures, ...state.p2.creatures].find(
    (c) => c?.instanceId === state.selectedAttackerId,
  )
  if (!atk) return passIntercept(state)
  const need = getSpeed(atk, view)
  for (let i = 0; i < 3; i++) {
    const c = state.p2.creatures[i]
    if (c && !c.interceptedThisTurn && getSpeed(c, view) >= need) {
      return interceptWith(state, i)
    }
  }
  return passIntercept(state)
}

function aiDiscardStep(state: MatchState): MatchState {
  if (state.phase !== 'discard' || state.active !== 'p2') return state
  const p = getPlayer(state, 'p2')
  if (p.hand.length <= 7) return state
  return selectHandCard(state, p.hand.length - 1)
}

function cheapest(hand: CardInstance[], tipo: string, max: number): number {
  let best = -1
  let cost = 99
  hand.forEach((c, i) => {
    if (c.def.tipo === tipo && c.def.custo <= max && c.def.custo < cost) {
      best = i
      cost = c.def.custo
    }
  })
  return best
}

function cheapestSpell(hand: CardInstance[], max: number): number {
  let best = -1
  let cost = 99
  hand.forEach((c, i) => {
    if (c.def.tipo === 'Feitiço' && !isResponse(c.def) && c.def.custo <= max && c.def.custo < cost) {
      best = i
      cost = c.def.custo
    }
  })
  return best
}

/** Motor não executa IA no mesmo tick — identidade. */
bindSimpleAi((s) => s)
