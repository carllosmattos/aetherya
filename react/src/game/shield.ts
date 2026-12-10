export type Shield = {
  amount: number
  turnsRemaining: number
}

export function createShield(amount: number, turns: number): Shield {
  return { amount, turnsRemaining: turns }
}

export function absorbWithShields(shields: Shield[], damage: number): {
  remaining: number
  shields: Shield[]
} {
  let dmg = damage
  const next: Shield[] = []
  for (const s of shields) {
    if (dmg <= 0) {
      if (s.amount > 0) next.push(s)
      continue
    }
    const take = Math.min(s.amount, dmg)
    const left = s.amount - take
    dmg -= take
    if (left > 0) next.push({ ...s, amount: left })
  }
  return { remaining: dmg, shields: next }
}

export function tickShields(shields: Shield[]): Shield[] {
  return shields
    .map((s) => ({ ...s, turnsRemaining: s.turnsRemaining - 1 }))
    .filter((s) => s.turnsRemaining > 0 && s.amount > 0)
}
