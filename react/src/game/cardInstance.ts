import type { CardDefinition, PlayerId } from './types'
import type { MatchView } from './matchState'
import { absorbWithShields, createShield, tickShields, type Shield } from './shield'

let _nextId = 1

export type CardInstance = {
  instanceId: string
  owner: PlayerId
  def: CardDefinition
  baseAtq: number
  baseDef: number
  baseVel: number
  currentDef: number
  tempAtq: number
  tempDef: number
  tempVel: number
  permAtq: number
  permDef: number
  permVel: number
  fusionBuffAtq: number
  fusionBuffDef: number
  summonedThisTurn: boolean
  attackedThisTurn: boolean
  interceptedThisTurn: boolean
  evolved: boolean
  fused: boolean
  hasImpeto: boolean
  hasTransbordo: boolean
  nextAttackDouble: boolean
  nextAttackTransbordo: boolean
  turnsOnBoard: number
  shields: Shield[]
  attacksAllowedThisTurn: number
  attacksDoneThisTurn: number
  spellImmuneThisTurn: boolean
}

export function resetInstanceIdCounter() {
  _nextId = 1
}

function hasKeyword(h: string, kw: string) {
  return h.toLowerCase().includes(kw.toLowerCase())
}

export function hasImpetoBase(def: CardDefinition): boolean {
  const h = def.habilidade ?? ''
  if (/ímpeto se|impeto se|ímpeto na|ímpeto no/i.test(h)) return false
  return hasKeyword(h, 'Ímpeto') || hasKeyword(h, 'Impeto')
}

export function hasTransbordoBase(def: CardDefinition): boolean {
  return hasKeyword(def.habilidade ?? '', 'Transbordo')
}

export function hasInterrompe(def: CardDefinition): boolean {
  return hasKeyword(def.habilidade ?? '', 'Interrompe')
}

export function isResponse(def: CardDefinition): boolean {
  return def.timing === 'Resposta'
}

export function hasEvolucao(def: CardDefinition): boolean {
  return Boolean(def.evolucao?.categoria)
}

export function createCardInstance(def: CardDefinition, owner: PlayerId): CardInstance {
  return {
    instanceId: `c${_nextId++}`,
    owner,
    def,
    baseAtq: def.ataque ?? 0,
    baseDef: def.defesa ?? 0,
    baseVel: def.velocidade ?? 0,
    currentDef: def.defesa ?? 0,
    tempAtq: 0,
    tempDef: 0,
    tempVel: 0,
    permAtq: 0,
    permDef: 0,
    permVel: 0,
    fusionBuffAtq: 0,
    fusionBuffDef: 0,
    summonedThisTurn: false,
    attackedThisTurn: false,
    interceptedThisTurn: false,
    evolved: false,
    fused: false,
    hasImpeto: hasImpetoBase(def),
    hasTransbordo: hasTransbordoBase(def),
    nextAttackDouble: false,
    nextAttackTransbordo: false,
    turnsOnBoard: 0,
    shields: [],
    attacksAllowedThisTurn: 1,
    attacksDoneThisTurn: 0,
    spellImmuneThisTurn: false,
  }
}

function affinityMatches(card: CardInstance, view: MatchView): boolean {
  return card.def.afinidade === view.temporalPhase
}

function artifactStatBonus(card: CardInstance, view: MatchView, kind: 'ATQ' | 'DEF'): number {
  const player = view.players[card.owner]
  let bonus = 0
  const re = kind === 'ATQ' ? /\+(\d+)\s+ATQ/i : /\+(\d+)\s+DEF/i
  for (const art of player.support) {
    if (!art) continue
    if (art.def.id === 'guardiao_dos_ecos__cristal_primordial' && kind === 'ATQ') {
      bonus += 200
      continue
    }
    const h = art.def.habilidade ?? ''
    if (!/suas criaturas|Aliados|Enquanto/i.test(h)) continue
    if (/No Eclipse/i.test(h) && view.temporalPhase !== 'Eclipse') continue
    const m = h.match(re)
    if (m) bonus += Number(m[1])
  }
  return bonus
}

export function getAttack(card: CardInstance, view: MatchView): number {
  let atk = card.baseAtq + card.permAtq + card.tempAtq + card.fusionBuffAtq
  if (affinityMatches(card, view)) {
    if (view.temporalPhase === 'Tarde') atk += 100
    if (view.temporalPhase === 'Eclipse') atk += 150
  }
  atk += artifactStatBonus(card, view, 'ATQ')
  return Math.max(0, atk)
}

export function getDefenseMax(card: CardInstance, view: MatchView): number {
  let d = card.baseDef + card.permDef + card.tempDef + card.fusionBuffDef
  if (affinityMatches(card, view)) {
    if (view.temporalPhase === 'Noite') d += 100
    if (view.temporalPhase === 'Eclipse') d += 150
  }
  d += artifactStatBonus(card, view, 'DEF')
  return Math.max(0, d)
}

export function getSpeed(card: CardInstance, view: MatchView): number {
  let v = card.baseVel + card.permVel + card.tempVel
  if (affinityMatches(card, view) && view.temporalPhase === 'Manhã') v += 1
  return Math.max(0, v)
}

export function canAttackThisTurn(card: CardInstance): boolean {
  if (card.def.tipo !== 'Criatura') return false
  if (card.attacksDoneThisTurn >= card.attacksAllowedThisTurn) return false
  if (card.summonedThisTurn && !card.hasImpeto) return false
  return true
}

export function markAttacked(card: CardInstance): CardInstance {
  const done = card.attacksDoneThisTurn + 1
  return {
    ...card,
    attacksDoneThisTurn: done,
    attackedThisTurn: done >= card.attacksAllowedThisTurn,
  }
}

export function resetAttackFlags(card: CardInstance): CardInstance {
  return {
    ...card,
    attackedThisTurn: false,
    interceptedThisTurn: false,
    attacksDoneThisTurn: 0,
    attacksAllowedThisTurn: 1,
    spellImmuneThisTurn: false,
  }
}

export function clearTemp(card: CardInstance): CardInstance {
  return { ...card, tempAtq: 0, tempDef: 0, tempVel: 0 }
}

export function addShield(card: CardInstance, amount: number, turns: number): CardInstance {
  return { ...card, shields: [...card.shields, createShield(amount, turns)] }
}

export function absorbCardDamage(card: CardInstance, damage: number): {
  card: CardInstance
  remaining: number
} {
  const { remaining, shields } = absorbWithShields(card.shields, damage)
  return { card: { ...card, shields }, remaining }
}

export function tickCardShields(card: CardInstance): CardInstance {
  return { ...card, shields: tickShields(card.shields) }
}

export function totalShield(card: CardInstance): number {
  return card.shields.reduce((a, s) => a + s.amount, 0)
}

export function shortLabel(card: CardInstance, view: MatchView): string {
  if (card.def.tipo === 'Criatura') {
    let extra = ''
    if (card.hasImpeto) extra += ' Í'
    if (card.hasTransbordo) extra += ' T'
    if (card.evolved) extra += ' EV'
    const sh = totalShield(card)
    if (sh > 0) extra += ` S${sh}`
    return `${card.def.nome} [${getAttack(card, view)}/${card.currentDef}/${getSpeed(card, view)}] E${card.def.custo}${extra}`
  }
  const r = isResponse(card.def) ? ' R' : ''
  return `${card.def.nome} (${card.def.tipo}) E${card.def.custo}${r}`
}

export function refreshImpeto(card: CardInstance, view: MatchView): CardInstance {
  const h = card.def.habilidade ?? ''
  if (hasImpetoBase(card.def)) return { ...card, hasImpeto: true }
  let ok = false
  if (/Ímpeto se a fase for Manhã|Ímpeto se fase for Manhã/i.test(h)) ok = view.temporalPhase === 'Manhã'
  else if (/Ímpeto se a fase for Eclipse|Ímpeto se fase for Eclipse|Ímpeto no Eclipse/i.test(h))
    ok = view.temporalPhase === 'Eclipse'
  else if (/Ímpeto na Noite ou Eclipse/i.test(h))
    ok = view.temporalPhase === 'Noite' || view.temporalPhase === 'Eclipse'
  else if (/Ímpeto se invocada durante Noite/i.test(h)) ok = view.temporalPhase === 'Noite'
  else if (/Ímpeto se você controla um Artefato/i.test(h))
    ok = view.players[card.owner].support.some(Boolean)
  else if (/Ímpeto se|Ímpeto na|Ímpeto no/i.test(h)) ok = false
  else ok = card.hasImpeto
  return { ...card, hasImpeto: ok }
}
