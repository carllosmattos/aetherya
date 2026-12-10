import type { CardInstance } from '../game/cardInstance'
import { formatFullCard, formatHoverTitle } from '../game/cardDetail'
import type { MatchState } from '../game/matchState'

type Props = {
  card: CardInstance | null
  match: MatchState | null
}

export default function CardDetailPanel({ card, match }: Props) {
  if (!card) {
    return (
      <div className="detail-panel empty">
        <h3>Detalhes da carta</h3>
        <p>Passe o mouse sobre uma carta da mão ou do campo.</p>
      </div>
    )
  }

  return (
    <div className="detail-panel">
      <h3>{formatHoverTitle(card, match)}</h3>
      <pre>{formatFullCard(card, match)}</pre>
    </div>
  )
}
