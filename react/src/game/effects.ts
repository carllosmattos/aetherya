import { hasInterrompe, type CardInstance } from './cardInstance'
import { type MatchState, addLog, type PendingAction } from './matchState'

/** Resposta: se tiver Interrompe, cancela a ação pendente (como no Godot). */
export function tryResolveResponse(
  state: MatchState,
  spell: CardInstance,
  pending: PendingAction | null,
): MatchState {
  let s = state
  if (!pending) return s
  if (hasInterrompe(spell.def)) {
    pending.interrupted = true
    s = addLog(s, `${spell.def.nome}: Interrompe!`)
  } else {
    s = addLog(s, `efeito parcial/não scriptado na Resposta: ${spell.def.habilidade}`)
  }
  return { ...s, pending: { ...pending } }
}

/** ETB genérico mínimo — o Godot tem bem mais; aqui só registra. */
export function onEnterField(state: MatchState, card: CardInstance): MatchState {
  const h = card.def.habilidade ?? ''
  if (!h || h === 'Nenhuma.') return state
  // Dano ETB simples: "cause X de dano a 1 criatura inimiga"
  if (/cause \d+ de dano/i.test(h)) {
    return addLog(state, `${card.def.nome}: efeito de entrada (alvo manual ainda não portado) — ${h}`)
  }
  return addLog(state, `${card.def.nome} em campo.`)
}
