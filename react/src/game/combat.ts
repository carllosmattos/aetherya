import {
  getAttack,
  markAttacked,
  absorbCardDamage,
  type CardInstance,
} from './cardInstance'
import {
  type MatchState,
  toView,
  addLog,
  replaceBoardCard,
  removeCreatureToReliquary,
  absorbPlayerShields,
  getPlayer,
  setPlayer,
  checkVictory,
} from './matchState'

export function resolveCreatureAttack(
  state: MatchState,
  attackerId: string,
  defenderId: string,
): MatchState {
  let s = state
  const view = toView(s)
  const atkFound = find(s, attackerId)
  const defFound = find(s, defenderId)
  if (!atkFound || !defFound) return s

  let attacker = atkFound
  let defender = defFound
  let damage = getAttack(attacker, view)
  if (attacker.nextAttackDouble) {
    damage *= 2
    attacker = { ...attacker, nextAttackDouble: false }
    s = addLog(s, `${attacker.def.nome}: dano dobrado → ${damage}`)
  }
  let transbordo = attacker.hasTransbordo || attacker.nextAttackTransbordo
  attacker = { ...attacker, nextAttackTransbordo: false }

  s = addLog(
    s,
    `${attacker.def.nome} ataca ${defender.def.nome} com ${damage} ATQ${transbordo ? ' (Transbordo)' : ''}`,
  )

  const absorbed = absorbCardDamage(defender, damage)
  defender = absorbed.card
  const defBefore = defender.currentDef
  defender = { ...defender, currentDef: defender.currentDef - absorbed.remaining }
  attacker = markAttacked(attacker)
  s = replaceBoardCard(s, attacker)

  if (defender.currentDef <= 0) {
    const excess = -defender.currentDef
    s = addLog(s, `${defender.def.nome} destruída (DEF ${defBefore} → 0).`)
    s = removeCreatureToReliquary(s, defender)
    if (transbordo && excess > 0) {
      let owner = getPlayer(s, defender.owner)
      const sh = absorbPlayerShields(owner, excess)
      owner = { ...sh.player, núcleos: sh.player.núcleos - sh.remaining }
      s = setPlayer(s, owner)
      s = addLog(s, `Transbordo: ${sh.remaining} aos Núcleos de ${owner.name} → ${owner.núcleos}`)
    }
  } else {
    s = replaceBoardCard(s, defender)
    s = addLog(s, `${defender.def.nome} sobrevive com DEF ${defender.currentDef}`)
  }
  return checkVictory(s)
}

export function resolveCoresAttack(state: MatchState, attackerId: string): MatchState {
  let s = state
  const view = toView(s)
  let attacker = find(s, attackerId)
  if (!attacker) return s
  const defenderId = attacker.owner === 'p1' ? 'p2' : 'p1'
  let defender = getPlayer(s, defenderId)

  let damage = getAttack(attacker, view)
  if (attacker.nextAttackDouble) {
    damage *= 2
    attacker = { ...attacker, nextAttackDouble: false }
  }
  s = addLog(s, `${attacker.def.nome} ataca Núcleos de ${defender.name} com ${damage}`)
  const sh = absorbPlayerShields(defender, damage)
  defender = { ...sh.player, núcleos: sh.player.núcleos - sh.remaining }
  attacker = markAttacked(attacker)
  s = replaceBoardCard(s, attacker)
  s = setPlayer(s, defender)
  s = addLog(s, `${defender.name} Núcleos → ${defender.núcleos}`)
  return checkVictory(s)
}

function find(state: MatchState, id: string): CardInstance | null {
  for (const p of [state.p1, state.p2]) {
    for (const c of p.creatures) if (c?.instanceId === id) return c
  }
  return null
}
