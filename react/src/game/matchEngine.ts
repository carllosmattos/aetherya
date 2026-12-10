import type { CardDefinition } from './types'
import {
  createCardInstance,
  canAttackThisTurn,
  resetInstanceIdCounter,
  resetAttackFlags,
  clearTemp,
  tickCardShields,
  getDefenseMax,
  getSpeed,
  refreshImpeto,
  isResponse,
  hasEvolucao,
  type CardInstance,
} from './cardInstance'
import { RULES, responseEnergyFromMarker } from './constants'
import { clampMatchConfig, type MatchConfig } from './matchConfig'
import { createCalendarState } from './temporalCalendar'
import {
  type MatchState,
  type PlayerState,
  createEmptyPlayer,
  cloneState,
  setPlayer,
  addLog,
  getPlayer,
  getOpponent,
  refreshTemporal,
  firstFreeSlot,
  findCardOnBoard,
  replaceBoardCard,
  removeCreatureToReliquary,
  checkVictory,
  toView,
  tickPlayerShields,
  type PendingAction,
  makeVisualFlight,
} from './matchState'
import { resolveCoresAttack, resolveCreatureAttack } from './combat'
import { onEnterField, tryResolveResponse } from './effects'

/** Preenchido por `ai.ts` para evitar import circular. */
let _runSimpleAi: (state: MatchState) => MatchState = (s) => s

export function bindSimpleAi(fn: (state: MatchState) => MatchState) {
  _runSimpleAi = fn
}

function runSimpleAi(state: MatchState): MatchState {
  return _runSimpleAi(state)
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function drawOne(state: MatchState, playerId: 'p1' | 'p2'): MatchState {
  let s = state
  let p = cloneP(getPlayer(s, playerId))
  if (p.deck.length === 0) {
    p.núcleos -= 200
    s = setPlayer(s, p)
    s = addLog(s, `${p.name} fadiga: −200 Núcleos (${p.núcleos}).`)
    return checkVictory(s)
  }
  const top = p.deck[0]
  p.deck = p.deck.slice(1)
  p.hand = [...p.hand, top]
  s = setPlayer(s, p)
  return addLog(s, `${p.name} compra ${top.def.nome}. (mão ${p.hand.length}, espólio ${p.deck.length})`)
}

function cloneP(p: PlayerState): PlayerState {
  return {
    ...p,
    deck: [...p.deck],
    hand: [...p.hand],
    reliquary: [...p.reliquary],
    creatures: [...p.creatures],
    support: [...p.support],
    spellStack: [...(p.spellStack ?? [])],
    playerShields: [...p.playerShields],
  }
}

export function createMatch(
  catalog: CardDefinition[],
  p1DeckName = 'Guardião dos Ecos',
  p2DeckName = 'Sombra do Eclipse',
  config?: Partial<MatchConfig>,
): MatchState {
  resetInstanceIdCounter()
  const p1Defs = catalog.filter((c) => c.baralho === p1DeckName)
  const p2Defs = catalog.filter((c) => c.baralho === p2DeckName)
  if (!p1Defs.length || !p2Defs.length) throw new Error('Baralhos não encontrados no catálogo.')

  const matchConfig = clampMatchConfig(config)
  let p1 = createEmptyPlayer('p1', 'Você')
  let p2 = createEmptyPlayer('p2', 'CPU')
  p1.deck = shuffle(p1Defs).map((d) => createCardInstance(d, 'p1'))
  p2.deck = shuffle(p2Defs).map((d) => createCardInstance(d, 'p2'))
  p1.isFirstPlayer = true

  let state: MatchState = {
    p1,
    p2,
    active: 'p1',
    turnOwner: 'p1',
    turnFlipSerial: 0,
    phase: 'mulligan',
    uiMode: 'select_mulligan',
    globalTurn: 0,
    temporalPhase: 'Manhã',
    fieldVisual: 'Manhã',
    matchConfig,
    calendar: createCalendarState(),
    log: [],
    winner: null,
    winnerText: '',
    selectedHandIndex: null,
    selectedAttackerId: null,
    mulliganSelected: [],
    pending: null,
    uiHint: 'MULLIGAN — clique nas cartas ruins, depois confirme (ou confirme sem marcar).',
    visualFlights: [],
  }
  state = addLog(state, `Seu baralho: ${p1DeckName}. CPU: ${p2DeckName}.`)
  state = addLog(
    state,
    `Campo: ${matchConfig.turnsPerPhase} turnos/fase · Solar ${
      matchConfig.solarEclipseEnabled ? `${Math.round(matchConfig.solarEclipseChance * 100)}%` : 'off'
    } · Lunar ${
      matchConfig.lunarEclipseEnabled ? `${Math.round(matchConfig.lunarEclipseChance * 100)}%` : 'off'
    }.`,
  )
  for (let i = 0; i < RULES.openingHand; i++) {
    state = drawOne(state, 'p1')
    state = drawOne(state, 'p2')
  }
  state = addLog(state, 'Mulligan: marque cartas e confirme.')
  return state
}

export function toggleMulligan(state: MatchState, index: number): MatchState {
  if (state.phase !== 'mulligan') return state
  const hand = getPlayer(state, state.active).hand
  if (index < 0 || index >= hand.length) return state
  const set = new Set(state.mulliganSelected)
  if (set.has(index)) set.delete(index)
  else set.add(index)
  return {
    ...state,
    mulliganSelected: [...set].sort((a, b) => a - b),
    uiHint:
      state.active === 'p1'
        ? `Mulligan: ${set.size} carta(s) marcada(s). Confirme quando pronto.`
        : state.uiHint,
  }
}

export function confirmMulligan(state: MatchState): MatchState {
  if (state.phase !== 'mulligan') return state
  let s = cloneState(state)
  const pid = s.active
  let p = cloneP(getPlayer(s, pid))

  if (!p.mulliganUsed && s.mulliganSelected.length > 0) {
    const idxs = [...s.mulliganSelected].sort((a, b) => b - a)
    const returning: CardInstance[] = []
    for (const idx of idxs) {
      if (idx >= 0 && idx < p.hand.length) {
        returning.push(p.hand[idx])
        p.hand = p.hand.filter((_, i) => i !== idx)
      }
    }
    p.deck = shuffle([...p.deck, ...returning])
    s = setPlayer(s, p)
    for (let i = 0; i < returning.length; i++) s = drawOne(s, pid)
    p = cloneP(getPlayer(s, pid))
    s = addLog(s, `${p.name} mulligan: devolveu ${returning.length}.`)
  } else {
    s = addLog(s, `${p.name} mantém a mão.`)
  }
  p = { ...getPlayer(s, pid), mulliganUsed: true }
  s = setPlayer(s, p)
  s.mulliganSelected = []

  if (pid === 'p1') {
    s.active = 'p2'
    s.uiHint = 'CPU faz mulligan…'
    s = addLog(s, 'CPU faz mulligan…')
    return runSimpleAi(s)
  }

  s.active = 'p1'
  s.turnOwner = 'p1'
  return beginTurn(s)
}

export function beginTurn(state: MatchState): MatchState {
  if (state.phase === 'game_over') return state
  let s = cloneState(state)
  const pid = s.turnOwner
  s.active = pid
  let p = cloneP(getPlayer(s, pid))
  p.playerTurnCount += 1
  p.summonedCreatureThisTurn = false
  p.creatures = p.creatures.map((c) =>
    c
      ? {
          ...resetAttackFlags(c),
          summonedThisTurn: false,
          turnsOnBoard: c.turnsOnBoard + 1,
        }
      : null,
  )
  p.support = p.support.map((c) => (c ? { ...c } : null))

  p.energyMarker = Math.min(RULES.energyMarkerMax, p.energyMarker + 1)
  p.energyAvailable = p.energyMarker
  p.responseEnergy = responseEnergyFromMarker(p.energyMarker)
  // Turno global = iniciador + adversário. Sobe só quando o 1º jogador começa a rodada.
  if (p.isFirstPlayer) {
    s.globalTurn += 1
    const prevVisual = s.fieldVisual
    s = refreshTemporal(s)
    if (s.fieldVisual !== prevVisual) {
      s = addLog(s, `Fase do campo: ${s.fieldVisual}.`)
    }
  }
  s = setPlayer(s, p)

  // refresh ímpeto
  p = cloneP(getPlayer(s, pid))
  const view = toView(s)
  p.creatures = p.creatures.map((c) => (c ? refreshImpeto(c, view) : null))
  s = setPlayer(s, p)

  s = addLog(
    s,
    `--- Início ${p.name} | Global ${s.globalTurn} (${s.temporalPhase}) | Energia ${p.energyAvailable} | Resposta ${p.responseEnergy} ---`,
  )

  if (p.isFirstPlayer && p.playerTurnCount === 1) {
    s = addLog(s, `${p.name} não compra no 1º turno.`)
  } else {
    s = drawOne(s, pid)
  }

  s.phase = 'main'
  s.uiMode = 'select_hand'
  s.selectedHandIndex = null
  s.selectedAttackerId = null
  s.pending = null
  s.uiHint =
    pid === 'p1'
      ? 'Principal: jogue cartas da mão (invoca no 1º slot livre) ou vá à Batalha.'
      : 'CPU pensando…'
  s = checkVictory(s)
  if (s.phase !== 'game_over' && s.active === 'p2') return runSimpleAi(s)
  return s
}

/** Clique simples: só seleciona (ou mulligan/resposta/descarte). */
export function selectHandCard(state: MatchState, index: number): MatchState {
  if (state.phase === 'mulligan') return toggleMulligan(state, index)
  if (state.phase === 'response') return playResponse(state, index)
  if (state.phase === 'discard') return discardFromHand(state, index)
  if (state.phase !== 'main' || state.active !== state.turnOwner) return state

  const p = getPlayer(state, state.active)
  if (index < 0 || index >= p.hand.length) return state
  const card = p.hand[index]

  let hint = `Selecionado: ${card.def.nome} (E${card.def.custo}). `
  if (card.def.tipo === 'Criatura') {
    hint += 'Arraste ao slot C, dê dois cliques, ou clique num slot vazio.'
  } else if (card.def.tipo === 'Artefato') {
    hint += 'Arraste ao slot A, dê dois cliques, ou clique num slot vazio.'
  } else if (isResponse(card.def)) {
    hint += 'Feitiço Resposta só na janela de Resposta.'
  } else {
    hint += 'Dois cliques (ou clique de novo) para jogar o feitiço.'
  }

  return {
    ...state,
    selectedHandIndex: index,
    uiHint: hint,
  }
}

/** Duplo clique / atalho: joga no 1º slot livre (ou resolve feitiço). */
export function playHandCardAuto(state: MatchState, index: number): MatchState {
  if (state.phase !== 'main' || state.active !== state.turnOwner) return state
  let s = cloneState(state)
  const p = getPlayer(s, s.active)
  if (index < 0 || index >= p.hand.length) return state
  const card = p.hand[index]
  s.selectedHandIndex = index

  if (card.def.tipo === 'Criatura') {
    if (p.summonedCreatureThisTurn) {
      return { ...addLog(s, 'Já invocou uma criatura neste turno.'), uiHint: 'Já invocou 1 criatura neste turno.' }
    }
    if (p.energyAvailable < card.def.custo) {
      return {
        ...addLog(s, 'Energia insuficiente.'),
        uiHint: `Energia insuficiente (tem ${p.energyAvailable}, precisa E${card.def.custo}).`,
      }
    }
    const slot = firstFreeSlot(p.creatures)
    if (slot < 0) {
      return { ...addLog(s, 'Campo de invocação cheio.'), uiHint: 'Campo de criaturas cheio.' }
    }
    return commitSummon(s, index, slot)
  }
  if (card.def.tipo === 'Artefato') {
    if (p.energyAvailable < card.def.custo) {
      return {
        ...addLog(s, 'Energia insuficiente.'),
        uiHint: `Energia insuficiente (tem ${p.energyAvailable}, precisa E${card.def.custo}).`,
      }
    }
    const slot = firstFreeSlot(p.support)
    if (slot < 0) {
      return { ...addLog(s, 'Suporte cheio.'), uiHint: 'Suporte cheio.' }
    }
    return commitArtifact(s, index, slot)
  }
  if (isResponse(card.def)) {
    return { ...addLog(s, 'Feitiço Resposta só na janela de Resposta.'), uiHint: 'Só na janela de Resposta.' }
  }
  if (p.energyAvailable < card.def.custo) {
    return {
      ...addLog(s, 'Energia insuficiente.'),
      uiHint: `Energia insuficiente (tem ${p.energyAvailable}, precisa E${card.def.custo}).`,
    }
  }
  return commitNormalSpell(s, index)
}

/** Compat: clique / drop em slot */
export function playSelectedToSlot(
  state: MatchState,
  zone: 'creature' | 'support' | 'spell',
  slot: number,
  handIndex?: number,
): MatchState {
  const idx = handIndex ?? state.selectedHandIndex
  if (idx == null) {
    return { ...state, uiHint: 'Selecione ou arraste uma carta da mão primeiro.' }
  }
  const card = state.p1.hand[idx]
  if (!card) return state

  if (zone === 'spell') {
    return playSpellToField(state, idx)
  }

  if (state.phase !== 'main' || state.active !== 'p1') {
    return { ...state, uiHint: 'Só pode invocar na sua fase Principal.' }
  }

  if (zone === 'creature') {
    if (card.def.tipo !== 'Criatura') {
      return { ...state, uiHint: 'Só Criaturas vão nos slots C.' }
    }
    if (state.p1.summonedCreatureThisTurn) {
      return { ...state, uiHint: 'Já invocou 1 criatura neste turno.' }
    }
    if (state.p1.energyAvailable < card.def.custo) {
      return {
        ...state,
        uiHint: `Energia insuficiente (tem ${state.p1.energyAvailable}, precisa E${card.def.custo}).`,
      }
    }
    if (state.p1.creatures[slot]) return { ...state, uiHint: 'Slot ocupado.' }
    return commitSummon(cloneState(state), idx, slot)
  }

  if (zone === 'support') {
    if (card.def.tipo !== 'Artefato') {
      return { ...state, uiHint: 'Só Artefatos vão nos slots A.' }
    }
    if (state.p1.energyAvailable < card.def.custo) {
      return {
        ...state,
        uiHint: `Energia insuficiente (tem ${state.p1.energyAvailable}, precisa E${card.def.custo}).`,
      }
    }
    if (state.p1.support[slot]) return { ...state, uiHint: 'Slot ocupado.' }
    return commitArtifact(cloneState(state), idx, slot)
  }

  return { ...state, uiHint: 'Tipo de carta não combina com o slot.' }
}

/** Drop no slot F — Feitiço normal (Principal) ou Resposta (janela de Resposta). */
export function playSpellToField(state: MatchState, handIndex: number): MatchState {
  const card = getPlayer(state, state.active).hand[handIndex]
  if (!card) return state
  if (card.def.tipo !== 'Feitiço') {
    return { ...state, uiHint: 'Só Feitiços vão no slot F.' }
  }

  if (state.phase === 'response' && state.active === 'p1') {
    if (!isResponse(card.def)) {
      return { ...state, uiHint: 'Na janela de Resposta, só Feitiço Resposta.' }
    }
    return playResponse(state, handIndex)
  }

  if (state.phase !== 'main' || state.active !== state.turnOwner) {
    return { ...state, uiHint: 'Feitiço normal só na fase Principal.' }
  }
  if (isResponse(card.def)) {
    return { ...state, uiHint: 'Feitiço Resposta só na janela de Resposta (solte no F).' }
  }
  if (state.active !== 'p1' && state.active !== 'p2') return state
  if (getPlayer(state, state.active).energyAvailable < card.def.custo) {
    return {
      ...state,
      uiHint: `Energia insuficiente (tem ${getPlayer(state, state.active).energyAvailable}, precisa E${card.def.custo}).`,
    }
  }
  return commitNormalSpell(cloneState(state), handIndex)
}

function commitSummon(state: MatchState, handIndex: number, slot: number): MatchState {
  let s = state
  let p = cloneP(getPlayer(s, s.active))
  const card = { ...p.hand[handIndex] }
  if (p.energyAvailable < card.def.custo) return addLog(s, 'Energia insuficiente.')
  p.energyAvailable -= card.def.custo
  p.hand = p.hand.filter((_, i) => i !== handIndex)
  const view = toView(s)
  let placed: CardInstance = {
    ...card,
    summonedThisTurn: true,
    turnsOnBoard: 0,
    currentDef: getDefenseMax(card, view),
  }
  placed = refreshImpeto(placed, view)
  p.creatures = p.creatures.map((c, i) => (i === slot ? placed : c))
  p.summonedCreatureThisTurn = true
  s = setPlayer(s, p)
  s = addLog(s, `${p.name} invoca ${card.def.nome} em C${slot + 1} (−${card.def.custo} Energia).`)
  s.selectedHandIndex = null

  const pending: PendingAction = {
    type: 'summon',
    actor: p.id,
    sourceId: placed.instanceId,
    targetCreatureId: null,
    targetCores: false,
    slotIndex: slot,
    interrupted: false,
    continuation: 'after_summon',
  }
  return openResponse(s, pending)
}

function commitArtifact(state: MatchState, handIndex: number, slot: number): MatchState {
  let s = state
  let p = cloneP(getPlayer(s, s.active))
  const card = p.hand[handIndex]
  p.energyAvailable -= card.def.custo
  p.hand = p.hand.filter((_, i) => i !== handIndex)
  p.support = p.support.map((c, i) => (i === slot ? { ...card } : c))
  s = setPlayer(s, p)
  s = addLog(s, `${p.name} joga artefato ${card.def.nome} em A${slot + 1}.`)
  s.selectedHandIndex = null
  s.uiMode = 'select_hand'
  s.uiHint = `Artefato ${card.def.nome} em campo.`
  if (s.active === 'p2') return runSimpleAi(s)
  return s
}

function commitNormalSpell(state: MatchState, handIndex: number): MatchState {
  let s = state
  let p = cloneP(getPlayer(s, s.active))
  const card = p.hand[handIndex]
  // Reserva custo e carta; resolve após janela de Resposta
  p.energyAvailable -= card.def.custo
  p.hand = p.hand.filter((_, i) => i !== handIndex)
  p.spellStack = [...p.spellStack, card]
  s = setPlayer(s, p)
  s = addLog(s, `${p.name} declara Feitiço ${card.def.nome} no slot F.`)
  s.selectedHandIndex = null

  const pending: PendingAction = {
    type: 'normal_spell',
    actor: p.id,
    sourceId: card.instanceId,
    targetCreatureId: null,
    targetCores: true,
    slotIndex: handIndex,
    interrupted: false,
    continuation: null,
    spellCard: card,
  }
  return openResponse(s, pending)
}

/** Feitiço com janela de resposta (versão correta) */
export function playSelectedSpell(state: MatchState): MatchState {
  if (state.phase !== 'main' || state.selectedHandIndex == null) return state
  return selectHandCard(state, state.selectedHandIndex)
}

function openResponse(state: MatchState, pending: PendingAction): MatchState {
  let s: MatchState = { ...state, pending }
  const responder = getOpponent(s, pending.actor)
  const has = responder.hand.some((c) => isResponse(c.def) && c.def.custo <= responder.responseEnergy)
  if (!has) {
    s = addLog(s, `${responder.name} sem Resposta jogável — passa.`)
    return resolveAfterResponse(s)
  }
  s = {
    ...s,
    phase: 'response',
    uiMode: 'select_response',
    active: responder.id,
    uiHint:
      responder.id === 'p1'
        ? 'Resposta: jogue um Feitiço Resposta da mão ou passe.'
        : 'CPU avaliando Resposta…',
  }
  s = addLog(s, `Janela de Resposta — ${responder.name} (Resp ${responder.responseEnergy}).`)
  if (s.active === 'p2') return runSimpleAi(s)
  return s
}

export function passResponse(state: MatchState): MatchState {
  if (state.phase !== 'response') return state
  let s = addLog(cloneState(state), `${getPlayer(state, state.active).name} passa a Resposta.`)
  if (s.pending) s.active = s.pending.actor
  return resolveAfterResponse(s)
}

export function playResponse(state: MatchState, handIndex: number): MatchState {
  if (state.phase !== 'response') return state
  let s = cloneState(state)
  let p = cloneP(getPlayer(s, s.active))
  if (handIndex < 0 || handIndex >= p.hand.length) return state
  const spell = p.hand[handIndex]
  if (!isResponse(spell.def)) return addLog(s, 'Só Feitiços Resposta nesta janela.')
  if (p.responseEnergy < spell.def.custo) return addLog(s, 'Energia de Resposta insuficiente.')
  p.responseEnergy -= spell.def.custo
  p.hand = p.hand.filter((_, i) => i !== handIndex)
  // Fica no F até o jogador que jogou passar a vez (flush no endTurn)
  p.spellStack = [...p.spellStack, spell]
  s = setPlayer(s, p)
  s = addLog(s, `${p.name} joga Resposta ${spell.def.nome} no slot F.`)
  if (s.pending) {
    s = tryResolveResponse(s, spell, s.pending)
    s.active = s.pending!.actor
  }
  return resolveAfterResponse(s)
}

function resolveAfterResponse(state: MatchState): MatchState {
  let s = cloneState(state)
  const pending = s.pending
  if (!pending) {
    s.phase = 'main'
    s.uiMode = 'select_hand'
    return s
  }

  if (pending.continuation === 'after_summon') {
    if (pending.interrupted) {
      const found = findCardOnBoard(s, pending.sourceId)
      if (found) {
        s = removeCreatureToReliquary(s, found.card)
        s = addLog(s, `Invocação de ${found.card.def.nome} Interrompida.`)
      }
    } else if (pending.sourceId) {
      const found = findCardOnBoard(s, pending.sourceId)
      if (found) s = onEnterField(s, found.card)
    }
    s.pending = null
    s.phase = 'main'
    s.uiMode = 'select_hand'
    s.active = pending.actor
    s.turnOwner = pending.actor
    s.uiHint = 'Principal: continue jogando ou vá à Batalha.'
    if (s.active === 'p2') return runSimpleAi(s)
    return s
  }

  if (pending.continuation === 'after_attack_creature') {
    s.pending = null
    if (pending.interrupted) {
      s = addLog(s, `Ataque Interrompido.`)
    } else if (pending.sourceId && pending.targetCreatureId) {
      s = resolveCreatureAttack(s, pending.sourceId, pending.targetCreatureId)
    }
    if (s.phase === 'game_over') return s
    s = {
      ...s,
      phase: 'battle',
      uiMode: 'select_attacker',
      active: pending.actor,
      turnOwner: pending.actor,
      selectedAttackerId: null,
    }
    if (s.active === 'p2') return runSimpleAi(s)
    return s
  }

  if (pending.continuation === 'after_attack_cores') {
    s.pending = null
    if (pending.interrupted) {
      s = addLog(s, `Ataque Interrompido.`)
      s = {
        ...s,
        phase: 'battle',
        uiMode: 'select_attacker',
        active: pending.actor,
        turnOwner: pending.actor,
        selectedAttackerId: null,
      }
      if (s.active === 'p2') return runSimpleAi(s)
      return s
    }
    // Intercept window
    return openIntercept(s, pending.sourceId!, pending.actor)
  }

  if (pending.type === 'normal_spell') {
    const spell = pending.spellCard
    let actor = cloneP(getPlayer(s, pending.actor))
    if (pending.interrupted || !spell) {
      if (spell) {
        // Custo não volta; carta permanece no F até o fim do turno do jogador
        s = setPlayer(s, actor)
        s = addLog(s, `Feitiço ${spell.def.nome} Interrompido (permanece no F até o fim do turno).`)
      }
    } else {
      const dmg = spell.def.custo * 100
      let opp = cloneP(getOpponent(s, pending.actor))
      opp.núcleos -= dmg
      // Efeito resolve agora; carta só vai ao Relicário ao passar a vez (sem duração multi-turno ainda)
      s = setPlayer(s, actor)
      s = setPlayer(s, opp)
      s = addLog(
        s,
        `${actor.name} resolve ${spell.def.nome}: −${dmg} Núcleos em ${opp.name} (carta no F até passar a vez).`,
      )
      s = checkVictory(s)
    }
    s.pending = null
    if (s.phase === 'game_over') return s
    s.phase = 'main'
    s.uiMode = 'select_hand'
    s.active = pending.actor
    s.turnOwner = pending.actor
    if (s.active === 'p2') return runSimpleAi(s)
    return s
  }

  s.pending = null
  s.phase = 'main'
  s.uiMode = 'select_hand'
  s.active = pending.actor
  return s
}

function openIntercept(state: MatchState, attackerId: string, actor: 'p1' | 'p2'): MatchState {
  let s = state
  const view = toView(s)
  const attacker = findCardOnBoard(s, attackerId)?.card
  if (!attacker) return s
  const defPlayer = getOpponent(s, actor)
  const atkVel = getSpeed(attacker, view)
  const can = defPlayer.creatures.some(
    (c) => c && !c.interceptedThisTurn && getSpeed(c, view) >= atkVel,
  )
  if (!can) {
    s = resolveCoresAttack(s, attackerId)
    if (s.phase === 'game_over') return s
    s = {
      ...s,
      phase: 'battle',
      uiMode: 'select_attacker',
      active: actor,
      turnOwner: actor,
      selectedAttackerId: null,
    }
    if (s.active === 'p2') return runSimpleAi(s)
    return s
  }
  s.phase = 'intercept'
  s.uiMode = 'select_intercept'
  s.active = defPlayer.id
  s.selectedAttackerId = attackerId
  s = addLog(s, `${defPlayer.name}: Interceptar (VEL ≥ ${atkVel}) ou Passar.`)
  s.uiHint =
    defPlayer.id === 'p1'
      ? `Interceptar com criatura VEL ≥ ${atkVel}, ou passe.`
      : 'CPU avaliando interceptação…'
  if (s.active === 'p2') return runSimpleAi(s)
  return s
}

export function interceptWith(state: MatchState, slot: number): MatchState {
  if (state.phase !== 'intercept' || !state.selectedAttackerId) return state
  let s = cloneState(state)
  const view = toView(s)
  const attacker = findCardOnBoard(s, s.selectedAttackerId)?.card
  const blocker = getPlayer(s, s.active).creatures[slot]
  if (!attacker || !blocker) return state
  if (blocker.interceptedThisTurn) return addLog(s, 'Essa criatura já interceptou.')
  if (getSpeed(blocker, view) < getSpeed(attacker, view)) return addLog(s, 'VEL insuficiente.')
  const blocked = { ...blocker, interceptedThisTurn: true }
  s = replaceBoardCard(s, blocked)
  s = addLog(s, `${blocker.def.nome} intercepta!`)
  const actor = attacker.owner
  s = resolveCreatureAttack(s, attacker.instanceId, blocked.instanceId)
  if (s.phase === 'game_over') return s
  s = {
    ...s,
    phase: 'battle',
    uiMode: 'select_attacker',
    active: actor,
    turnOwner: actor,
    selectedAttackerId: null,
  }
  if (s.active === 'p2') return runSimpleAi(s)
  return s
}

export function passIntercept(state: MatchState): MatchState {
  if (state.phase !== 'intercept' || !state.selectedAttackerId) return state
  let s = cloneState(state)
  const attackerId = s.selectedAttackerId as string
  const actor = findCardOnBoard(s, attackerId)?.card?.owner ?? s.turnOwner
  s = resolveCoresAttack(s, attackerId)
  if (s.phase === 'game_over') return s
  s = {
    ...s,
    phase: 'battle',
    uiMode: 'select_attacker',
    active: actor,
    turnOwner: actor,
    selectedAttackerId: null,
  }
  if (s.active === 'p2') return runSimpleAi(s)
  return s
}

export function goToBattle(state: MatchState): MatchState {
  if (state.phase !== 'main') return state
  let s = cloneState(state)
  s.phase = 'battle'
  s.uiMode = 'select_attacker'
  s.selectedHandIndex = null
  s.selectedAttackerId = null
  s = addLog(s, `${getPlayer(s, s.turnOwner).name} entra em Batalha.`)
  s.active = s.turnOwner
  s.uiHint =
    s.turnOwner === 'p1'
      ? 'Batalha: clique numa criatura sua, depois Núcleos ou inimiga.'
      : 'CPU em batalha…'
  if (s.active === 'p2') return runSimpleAi(s)
  return s
}

export function selectAttacker(state: MatchState, slot: number): MatchState {
  if (state.phase === 'intercept') return interceptWith(state, slot)
  if (state.phase !== 'battle' || state.active !== state.turnOwner) return state
  const c = getPlayer(state, state.turnOwner).creatures[slot]
  if (!c) return state
  if (!canAttackThisTurn(c)) return { ...state, uiHint: `${c.def.nome} não pode atacar agora.` }
  return {
    ...state,
    selectedAttackerId: c.instanceId,
    uiMode: 'select_attack_target',
    uiHint: `Atacante: ${c.def.nome}. Escolha alvo ou «Atacar Núcleos».`,
  }
}

export function attackCores(state: MatchState): MatchState {
  if (state.phase !== 'battle') return state
  if (state.uiMode !== 'select_attack_target' && !state.selectedAttackerId) {
    return { ...state, uiHint: 'Selecione um atacante primeiro.' }
  }
  const attackerId = state.selectedAttackerId
  if (!attackerId) return { ...state, uiHint: 'Selecione um atacante primeiro.' }
  const pending: PendingAction = {
    type: 'attack',
    actor: state.turnOwner,
    sourceId: attackerId,
    targetCreatureId: null,
    targetCores: true,
    slotIndex: -1,
    interrupted: false,
    continuation: 'after_attack_cores',
  }
  return openResponse(cloneState(state), pending)
}

export function attackCreature(state: MatchState, targetSlot: number): MatchState {
  if (state.phase === 'intercept') return interceptWith(state, targetSlot)
  if (state.phase !== 'battle' || state.active !== state.turnOwner) return state
  if (!state.selectedAttackerId) return { ...state, uiHint: 'Selecione seu atacante primeiro.' }
  const defenderId = state.turnOwner === 'p1' ? 'p2' : 'p1'
  const target = getPlayer(state, defenderId).creatures[targetSlot]
  if (!target) return { ...state, uiHint: 'Alvo vazio.' }
  const pending: PendingAction = {
    type: 'attack',
    actor: state.turnOwner,
    sourceId: state.selectedAttackerId,
    targetCreatureId: target.instanceId,
    targetCores: false,
    slotIndex: targetSlot,
    interrupted: false,
    continuation: 'after_attack_creature',
  }
  return openResponse(cloneState(state), pending)
}

export function endBattleOrTurn(state: MatchState): MatchState {
  if (state.phase === 'response') return passResponse(state)
  if (state.phase === 'intercept') return passIntercept(state)
  if (state.phase !== 'battle' && state.phase !== 'main') return state
  return endTurn(state)
}

export function endTurn(state: MatchState): MatchState {
  if (state.phase === 'game_over') return state
  let s = cloneState(state)
  const pid = s.turnOwner
  let p = cloneP(getPlayer(s, pid))
  p.creatures = p.creatures.map((c) => (c ? tickCardShields(clearTemp(c)) : null))
  let opp = cloneP(getOpponent(s, pid))
  opp.creatures = opp.creatures.map((c) => (c ? tickCardShields(clearTemp(c)) : null))
  p = tickPlayerShields(p)
  opp = tickPlayerShields(opp)

  if (p.hand.length > RULES.handLimit) {
    s.phase = 'discard'
    s.uiMode = 'select_discard'
    s.active = pid
    s = setPlayer(s, p)
    s = setPlayer(s, opp)
    s = addLog(s, `${p.name}: mão ${p.hand.length} > 7 — descarte até 7.`)
    s.uiHint = 'Descarte cartas até ficar com 7.'
    if (pid === 'p2') return runSimpleAi(s)
    return s
  }

  // Feitiços/Respostas do F → Relicário ao passar a vez (+ voos)
  const flush = p.spellStack
  if (flush.length > 0) {
    const flights = flush.map((card, i) =>
      makeVisualFlight({
        card,
        owner: pid,
        from: 'spell',
        fromIndex: i,
        to: 'reliquary',
      }),
    )
    p.reliquary = [...p.reliquary, ...flush]
    p.spellStack = []
    s.visualFlights = [...s.visualFlights, ...flights]
    s = addLog(s, `${p.name}: ${flush.length} carta(s) do slot F → Relicário.`)
  }

  s = setPlayer(s, p)
  s = setPlayer(s, opp)
  s = addLog(s, `Fim do turno de ${p.name}.`)
  s.turnOwner = pid === 'p1' ? 'p2' : 'p1'
  s.active = s.turnOwner
  s.turnFlipSerial += 1
  s.selectedHandIndex = null
  s.selectedAttackerId = null
  return beginTurn(s)
}

function discardFromHand(state: MatchState, index: number): MatchState {
  let s = cloneState(state)
  let p = cloneP(getPlayer(s, s.active))
  if (index < 0 || index >= p.hand.length) return state
  const card = p.hand[index]
  p.hand = p.hand.filter((_, i) => i !== index)
  p.reliquary = [...p.reliquary, card]
  s = setPlayer(s, p)
  s.visualFlights = [
    ...s.visualFlights,
    makeVisualFlight({
      card,
      owner: p.id,
      from: 'hand',
      fromIndex: index,
      to: 'reliquary',
    }),
  ]
  s = addLog(s, `${p.name} descarta ${card.def.nome}.`)
  if (p.hand.length <= RULES.handLimit) {
    // Também flushea F do jogador que está encerrando via descarte
    p = cloneP(getPlayer(s, p.id))
    if (p.spellStack.length > 0) {
      const flush = p.spellStack
      s.visualFlights = [
        ...s.visualFlights,
        ...flush.map((c, i) =>
          makeVisualFlight({
            card: c,
            owner: p.id,
            from: 'spell',
            fromIndex: i,
            to: 'reliquary',
          }),
        ),
      ]
      p.reliquary = [...p.reliquary, ...flush]
      p.spellStack = []
      s = setPlayer(s, p)
    }
    s = addLog(s, `Fim do turno de ${p.name}.`)
    s.turnOwner = p.id === 'p1' ? 'p2' : 'p1'
    s.active = s.turnOwner
    s.turnFlipSerial += 1
    return beginTurn(s)
  }
  return s
}

export function requestEvolveSelected(state: MatchState): MatchState {
  if (state.phase !== 'main' || !state.selectedAttackerId) {
    // use selected board creature: for React we use first selected from field via selectedAttackerId misuse
    // Better: evolve from selected creature on board - store in selectedAttackerId when clicking own creature in main
  }
  if (state.phase !== 'main') return addLog(state, 'Evoluir só na fase Principal.')
  // Find selected: prefer selectedAttackerId if own creature
  const id = state.selectedAttackerId
  if (!id) return { ...state, uiHint: 'Clique numa criatura sua no campo, depois Evoluir.' }
  const found = findCardOnBoard(state, id)
  if (!found || found.card.owner !== state.turnOwner) {
    return { ...state, uiHint: 'Selecione uma criatura SUA no campo.' }
  }
  return evolveCreature(state, found.card)
}

function evolveCreature(state: MatchState, creature: CardInstance): MatchState {
  let s = cloneState(state)
  if (creature.evolved) return addLog(s, `${creature.def.nome} já evoluiu.`)
  if (!hasEvolucao(creature.def)) return addLog(s, `${creature.def.nome} não tem evolução.`)
  let p = cloneP(getPlayer(s, creature.owner))
  const cat = creature.def.evolucao?.categoria ?? ''

  if (cat === 'Forma Superior') {
    if (creature.summonedThisTurn || creature.turnsOnBoard < 1) {
      return addLog(s, `Forma Superior: ${creature.def.nome} precisa estar no campo desde o turno anterior.`)
    }
    if (p.energyAvailable < 1) return addLog(s, `Forma Superior: precisa de +1 Energia (tem ${p.energyAvailable}).`)
    p.energyAvailable -= 1
    let c = {
      ...creature,
      evolved: true,
      permAtq: creature.permAtq + 200,
      permDef: creature.permDef + 200,
      permVel: creature.permVel + 1,
    }
    const view = toView(s)
    c.currentDef = Math.max(c.currentDef, getDefenseMax(c, view))
    s = setPlayer(s, p)
    s = replaceBoardCard(s, c)
    s = addLog(s, `${c.def.nome} evolui: Forma Superior (+200/+200/+1).`)
    s.uiHint = `${c.def.nome} evoluiu.`
    return s
  }

  if (cat === 'Versão Cibernética') {
    if (!p.support.some(Boolean)) return addLog(s, 'Versão Cibernética: precisa sacrificar 1 Artefato.')
    if (p.energyAvailable < 2) return addLog(s, `Versão Cibernética: precisa de +2 Energia.`)
    const artSlot = p.support.findIndex(Boolean)
    const art = p.support[artSlot]!
    p.energyAvailable -= 2
    p.support = p.support.map((a, i) => (i === artSlot ? null : a))
    p.reliquary = [...p.reliquary, art]
    let c = {
      ...creature,
      evolved: true,
      permAtq: creature.permAtq + 300,
      permDef: creature.permDef + 100,
      permVel: creature.permVel + 2,
    }
    s = setPlayer(s, p)
    s.visualFlights = [
      ...s.visualFlights,
      makeVisualFlight({
        card: art,
        owner: p.id,
        from: 'support',
        fromIndex: artSlot,
        to: 'reliquary',
      }),
    ]
    s = replaceBoardCard(s, c)
    s = addLog(s, `${c.def.nome} evolui: Versão Cibernética (sacrifica ${art.def.nome}).`)
    return s
  }

  if (cat === 'Modo Ancião') {
    if (s.temporalPhase !== 'Noite' && s.temporalPhase !== 'Eclipse') {
      return addLog(s, 'Modo Ancião: só na Noite ou Eclipse.')
    }
    if (p.energyAvailable < 2) return addLog(s, 'Modo Ancião: precisa de +2 Energia.')
    p.energyAvailable -= 2
    let c = {
      ...creature,
      evolved: true,
      hasImpeto: true,
      permAtq: creature.permAtq + 250,
      permDef: creature.permDef + 250,
    }
    s = setPlayer(s, p)
    s = replaceBoardCard(s, c)
    s = addLog(s, `${c.def.nome} evolui: Modo Ancião (+250/+250 + Ímpeto).`)
    return s
  }

  return addLog(s, `Evolução não reconhecida: ${cat}`)
}

/** Clique em criatura no campo durante Principal = selecionar para evoluir */
export function selectBoardCreature(state: MatchState, owner: 'p1' | 'p2', slot: number): MatchState {
  if (state.phase === 'intercept') return interceptWith(state, slot)
  if (state.phase === 'battle') {
    if (owner === state.turnOwner && state.active === state.turnOwner) return selectAttacker(state, slot)
    if (owner !== state.turnOwner && state.uiMode === 'select_attack_target') {
      return attackCreature(state, slot)
    }
  }
  if (state.phase === 'main' && owner === state.turnOwner && state.active === state.turnOwner) {
    const c = getPlayer(state, owner).creatures[slot]
    if (!c) return state
    return {
      ...state,
      selectedAttackerId: c.instanceId,
      uiHint: `Selecionado ${c.def.nome}. Use «Evoluir» se aplicável.`,
    }
  }
  return state
}
