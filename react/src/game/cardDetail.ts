import {
  getAttack,
  getSpeed,
  hasEvolucao,
  isResponse,
  shortLabel,
  totalShield,
  type CardInstance,
} from './cardInstance'
import { type MatchState, toView } from './matchState'

export function formatFullCard(card: CardInstance, match: MatchState | null): string {
  const d = card.def
  const lines: string[] = []
  lines.push(`Baralho: ${d.baralho}`)
  lines.push(`Tipo: ${d.tipo}   |   Classe: ${d.classe}`)
  lines.push(`Afinidade: ${d.afinidade}   |   Timing: ${isResponse(d) ? 'Resposta' : 'Normal'}`)
  lines.push(`Custo: E${d.custo}${isResponse(d) ? ' (Energia de Resposta)' : ''}`)

  if (d.tipo === 'Criatura') {
    const view = match ? toView(match) : null
    const atq = view ? getAttack(card, view) : (d.ataque ?? 0)
    const vel = view ? getSpeed(card, view) : (d.velocidade ?? 0)
    lines.push('')
    lines.push(`ATQ ${atq}   DEF ${card.currentDef}   VEL ${vel}`)
    const flags: string[] = []
    if (card.hasImpeto) flags.push('Ímpeto')
    if (card.hasTransbordo) flags.push('Transbordo')
    if (card.evolved) flags.push('Evoluída')
    if (card.summonedThisTurn) flags.push('Invocada neste turno')
    const sh = totalShield(card)
    if (sh > 0) flags.push(`Escudo ${sh}`)
    if (flags.length) {
      lines.push('')
      lines.push(`Flags: ${flags.join(' · ')}`)
    }
  }

  lines.push('')
  lines.push('Habilidade:')
  lines.push(d.habilidade?.trim() ? d.habilidade : '(nenhuma)')

  if (hasEvolucao(d)) {
    lines.push('')
    lines.push(`Evolução (${d.evolucao?.categoria ?? '?'}):`)
    lines.push(d.evolucao?.texto?.trim() ? d.evolucao.texto : '(ver regras)')
  }

  if (d.fusao?.permite || (d.fusao?.texto && !/não/i.test(d.fusao.texto))) {
    lines.push('')
    lines.push(`Fusão: ${d.fusao?.texto ?? ''}`)
  }

  if (d.lore) {
    lines.push('')
    lines.push(`Lore: ${d.lore}`)
  }

  return lines.join('\n')
}

export function formatHoverTitle(card: CardInstance, match: MatchState | null): string {
  if (!match) return card.def.nome
  return shortLabel(card, toView(match))
}
