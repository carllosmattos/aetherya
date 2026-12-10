import { useMemo } from 'react'
import type { CardInstance } from '../game/cardInstance'
import { isResponse } from '../game/cardInstance'
import { getCardFaceDataUrl } from './board/cardTexture'
import { DATA_PATHS } from '../game/constants'
import { PALETTE } from '../theme/palette'

export type ZoneCaveKind = 'deck' | 'reliquary' | 'spell'
export type ZoneCaveTarget = {
  owner: 'p1' | 'p2'
  kind: ZoneCaveKind
  title: string
  cards: CardInstance[]
  /** Espólio: costas pra cima na listagem. */
  faceDown?: boolean
}

type Props = {
  cave: ZoneCaveTarget | null
  onClose: () => void
  onHoverCard?: (card: CardInstance | null) => void
}

export default function ZoneCavePanel({ cave, onClose, onHoverCard }: Props) {
  if (!cave) return null

  return (
    <div className="zone-cave-backdrop" onClick={onClose} role="presentation">
      <div
        className="zone-cave"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={cave.title}
      >
        <header className="zone-cave-header">
          <div>
            <h2>{cave.title}</h2>
            <p>{cave.cards.length} carta{cave.cards.length === 1 ? '' : 's'}</p>
          </div>
          <button type="button" className="zone-cave-close" onClick={onClose}>
            Fechar
          </button>
        </header>

        {cave.cards.length === 0 ? (
          <p className="zone-cave-empty">Nenhuma carta aqui.</p>
        ) : (
          <div className="zone-cave-grid">
            {cave.cards.map((card, i) => (
              <CaveCard
                key={`${card.instanceId}-${i}`}
                card={card}
                faceDown={!!cave.faceDown}
                onHover={onHoverCard}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function CaveCard({
  card,
  faceDown,
  onHover,
}: {
  card: CardInstance
  faceDown: boolean
  onHover?: (card: CardInstance | null) => void
}) {
  const src = useMemo(() => {
    if (faceDown) return DATA_PATHS.cardBack
    return getCardFaceDataUrl(card)
  }, [card, faceDown])

  const border = faceDown
    ? PALETTE.boardFrame
    : isResponse(card.def)
      ? PALETTE.response
      : card.def.tipo === 'Criatura'
        ? PALETTE.creature
        : card.def.tipo === 'Artefato'
          ? PALETTE.artifact
          : PALETTE.spell

  return (
    <button
      type="button"
      className="zone-cave-card"
      style={{ borderColor: border }}
      onMouseEnter={() => !faceDown && onHover?.(card)}
      onMouseLeave={() => onHover?.(null)}
    >
      <img src={src} alt={faceDown ? 'Carta coberta' : card.def.nome} draggable={false} />
      {!faceDown && <span className="zone-cave-card-name">{card.def.nome}</span>}
    </button>
  )
}
