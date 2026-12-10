import { useMemo } from 'react'
import type { Texture } from 'three'
import { useTexture } from '@react-three/drei'
import type { CardInstance } from '../../game/cardInstance'
import { getCardFaceTexture } from './cardTexture'
import { DATA_PATHS } from '../../game/constants'

const CARD_W = 1.55
const CARD_H = 2.15
const STEP = 0.045
/** Máx. de meshes visíveis na pilha (altura ainda reflete o total). */
const MAX_VISIBLE = 8

type Props = {
  cards: CardInstance[]
  position: [number, number, number]
  faceDown?: boolean
  onClick?: () => void
}

export function CardStack3D({ cards, position, faceDown = true, onClick }: Props) {
  const back = useTexture(DATA_PATHS.cardBack)
  const n = cards.length
  if (n <= 0) return null

  const visible = Math.min(n, MAX_VISIBLE)
  const heightBoost = Math.max(0, n - MAX_VISIBLE) * STEP * 0.35

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
    >
      {Array.from({ length: visible }, (_, i) => {
        const y = i * STEP + heightBoost
        const card = faceDown ? null : cards[cards.length - visible + i]
        return (
          <StackCard
            key={faceDown ? `back-${i}` : card!.instanceId}
            y={y}
            faceDown={faceDown}
            card={card}
            back={back}
          />
        )
      })}
    </group>
  )
}

function StackCard({
  y,
  faceDown,
  card,
  back,
}: {
  y: number
  faceDown: boolean
  card: CardInstance | null
  back: Texture
}) {
  const face = useMemo(() => (card && !faceDown ? getCardFaceTexture(card) : null), [card, faceDown])

  return (
    <group position={[0, y, 0]}>
      <mesh>
        <boxGeometry args={[CARD_W * 0.92, 0.04, CARD_H * 0.92]} />
        <meshStandardMaterial color="#1a1520" roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CARD_W * 0.85, CARD_H * 0.85]} />
        <meshStandardMaterial
          map={faceDown || !face ? back : face}
          roughness={0.4}
          metalness={0.1}
        />
      </mesh>
    </group>
  )
}
