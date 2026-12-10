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

function runSimpleAi(state: MatchState): MatchState {
  let s = state
  if (s.phase === 'game_over') return s

  switch (s.phase) {
    case 'mulligan':
      return aiMulligan(s)
    case 'main':
      return aiMain(s)
    case 'battle':
      return aiBattle(s)
    case 'response':
      return aiResponse(s)
    case 'intercept':
      return aiIntercept(s)
    case 'discard':
      return aiDiscard(s)
    default:
      return s
  }
}

function aiMulligan(state: MatchState): MatchState {
  let s = state
  const p = getPlayer(s, 'p2')
  for (let i = 0; i < p.hand.length; i++) {
    const c = p.hand[i]
    if (c.def.custo >= 4 || isResponse(c.def)) {
      // toggle via selectHandCard in mulligan
      s = selectHandCard(s, i)
    }
  }
  return confirmMulligan(s)
}

function aiMain(state: MatchState): MatchState {
  let s = state
  let guard = 0
  while (guard++ < 8 && s.phase === 'main' && s.active === 'p2' && s.winner == null) {
    const p = getPlayer(s, 'p2')
    let played = false

    if (!p.summonedCreatureThisTurn && firstFreeSlot(p.creatures) >= 0) {
      const idx = cheapest(p.hand, 'Criatura', p.energyAvailable)
      if (idx >= 0) {
        s = playHandCardAuto(s, idx)
        played = true
      }
    }
    if (!played && firstFreeSlot(p.support) >= 0) {
      const idx = cheapest(p.hand, 'Artefato', p.energyAvailable)
      if (idx >= 0) {
        s = playHandCardAuto(s, idx)
        played = true
      }
    }
    if (!played) {
      const idx = cheapestSpell(p.hand, p.energyAvailable)
      if (idx >= 0) {
        s = playHandCardAuto(s, idx)
        played = true
      }
    }
    if (!played) break
    // Resposta do humano pode ter pausado — se ainda for main/p2 continua
    if (s.phase !== 'main' || s.active !== 'p2') return s
  }
  if (s.phase === 'main' && s.active === 'p2') s = goToBattle(s)
  return s
}

function aiBattle(state: MatchState): MatchState {
  let s = state
  for (let i = 0; i < 3; i++) {
    if (s.phase !== 'battle' || s.active !== 'p2' || s.winner != null) break
    const c = s.p2.creatures[i]
    if (!c || !canAttackThisTurn(c)) continue
    s = selectAttacker(s, i)
    if (s.uiMode !== 'select_attack_target') continue

    let target: number | null = null
    let weakest = Infinity
    s.p1.creatures.forEach((t, ti) => {
      if (t && t.currentDef < weakest) {
        weakest = t.currentDef
        target = ti
      }
    })
    if (target != null && weakest <= 500) s = attackCreature(s, target)
    else s = attackCores(s)

    if (s.phase !== 'battle' || s.active !== 'p2') return s
  }
  if (s.phase === 'battle' && s.active === 'p2') s = endTurn(s)
  return s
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

function aiDiscard(state: MatchState): MatchState {
  let s = state
  while (s.phase === 'discard' && getPlayer(s, 'p2').hand.length > 7) {
    // discard last
    s = selectHandCard(s, getPlayer(s, 'p2').hand.length - 1)
  }
  return s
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

bindSimpleAi(runSimpleAi)

export { runSimpleAi }
