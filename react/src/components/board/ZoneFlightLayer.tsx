import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import type { CardInstance } from '../../game/cardInstance'
import type { VisualFlight } from '../../game/matchState'
import { getCardFaceTexture } from './cardTexture'
import { DATA_PATHS } from '../../game/constants'
import { creaturePos, supportPos, spellPos, sideForPlayer } from './slotLayout'
import { handFanWorldHint } from './Hand3D'

const CARD_W = 1.55
const CARD_H = 2.15

export type LocalZoneFlight = {
  id: string
  card: CardInstance
  from: [number, number, number]
  to: [number, number, number]
  faceDown?: boolean
}

function resolveFlightPos(f: VisualFlight, handTotalHint: number): {
  from: [number, number, number]
  to: [number, number, number]
  faceDown: boolean
} {
  const side = sideForPlayer(f.owner)
  const from: [number, number, number] =
    f.from === 'hand'
      ? handFanWorldHint(f.fromIndex, Math.max(handTotalHint, f.fromIndex + 1))
      : f.from === 'creature'
        ? creaturePos(side, f.fromIndex)
        : f.from === 'support'
          ? supportPos(side, f.fromIndex)
          : spellPos(side)

  const to: [number, number, number] =
    f.to === 'deck' ? [5.9, 0.55, side * 3.55] : [-5.9, 0.55, side * 3.55]

  return { from, to, faceDown: f.to === 'deck' }
}

function OneFlight({
  from,
  to,
  card,
  faceDown,
  onArrive,
}: {
  from: [number, number, number]
  to: [number, number, number]
  card: CardInstance
  faceDown?: boolean
  onArrive: () => void
}) {
  const group = useRef<THREE.Group>(null)
  const t = useRef(0)
  const done = useRef(false)
  const face = useMemo(() => getCardFaceTexture(card), [card])
  const back = useTexture(DATA_PATHS.cardBack)
  const a = useMemo(() => new THREE.Vector3(...from), [from])
  const b = useMemo(() => new THREE.Vector3(...to), [to])

  useFrame((_, dt) => {
    t.current = Math.min(1, t.current + dt * 2.2)
    const g = group.current
    if (!g) return
    const e = 1 - Math.pow(1 - t.current, 3)
    g.position.lerpVectors(a, b, e)
    g.position.y += Math.sin(e * Math.PI) * 1.35
    g.rotation.x = THREE.MathUtils.lerp(0.4, 0, e)
    if (t.current >= 1 && !done.current) {
      done.current = true
      onArrive()
    }
  })

  return (
    <group ref={group} position={from}>
      <mesh>
        <boxGeometry args={[CARD_W, 0.05, CARD_H]} />
        <meshStandardMaterial color="#1a1520" />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CARD_W * 0.92, CARD_H * 0.92]} />
        <meshStandardMaterial map={faceDown ? back : face} />
      </mesh>
    </group>
  )
}

type Props = {
  flights: VisualFlight[]
  localFlights?: LocalZoneFlight[]
  handCountHint?: number
  onAckEngine: (id: string) => void
  onAckLocal?: (id: string) => void
}

export function ZoneFlightLayer({
  flights,
  localFlights = [],
  handCountHint = 5,
  onAckEngine,
  onAckLocal,
}: Props) {
  return (
    <group>
      {flights.map((f) => {
        const { from, to, faceDown } = resolveFlightPos(f, handCountHint)
        return (
          <OneFlight
            key={f.id}
            from={from}
            to={to}
            card={f.card}
            faceDown={faceDown}
            onArrive={() => onAckEngine(f.id)}
          />
        )
      })}
      {localFlights.map((f) => (
        <OneFlight
          key={f.id}
          from={f.from}
          to={f.to}
          card={f.card}
          faceDown={f.faceDown}
          onArrive={() => onAckLocal?.(f.id)}
        />
      ))}
    </group>
  )
}

/** Cria voos locais mão → Espólio para mulligan (antes do commit do motor). */
export function buildMulliganFlights(
  cards: { card: CardInstance; handIndex: number }[],
  handTotal: number,
  owner: 'p1' | 'p2' = 'p1',
): LocalZoneFlight[] {
  const side = sideForPlayer(owner)
  const to: [number, number, number] = [5.9, 0.55, side * 3.55]
  return cards.map(({ card, handIndex }, i) => ({
    id: `mulligan-${card.instanceId}-${i}`,
    card,
    from: handFanWorldHint(handIndex, handTotal),
    to,
    faceDown: true,
  }))
}
