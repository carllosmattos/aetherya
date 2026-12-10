import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import type { CardInstance } from '../../game/cardInstance'
import { getCardFaceTexture } from './cardTexture'
import { DATA_PATHS } from '../../game/constants'

type Props = {
  card: CardInstance
  position: [number, number, number]
  liveStats?: { atq: number; def: number; vel: number }
  faceDown?: boolean
  selected?: boolean
  onSelect?: () => void
  onHover?: (card: CardInstance | null) => void
}

export function AnimatedCard({
  card,
  position,
  liveStats,
  faceDown = false,
  selected = false,
  onSelect,
  onHover,
}: Props) {
  const group = useRef<THREE.Group>(null)
  const spawn = useRef(0)
  const face = useMemo(() => getCardFaceTexture(card, liveStats), [card, liveStats])
  const back = useTexture(DATA_PATHS.cardBack)

  useFrame((_, dt) => {
    spawn.current = Math.min(1, spawn.current + dt * 2.8)
    const g = group.current
    if (!g) return
    const t = spawn.current
    const ease = 1 - Math.pow(1 - t, 3)
    g.position.set(position[0], position[1], position[2])
    g.position.y = position[1] + (1 - ease) * 1.8
    g.rotation.x = (1 - ease) * -0.85
    g.position.y += Math.sin(performance.now() * 0.003 + position[0]) * 0.03
    if (selected) g.position.y += 0.14
  })

  const w = 1.55
  const h = 2.15

  return (
    <group
      ref={group}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation()
        onHover?.(card)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        onHover?.(null)
        document.body.style.cursor = 'default'
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.()
      }}
    >
      <mesh>
        <boxGeometry args={[w, 0.05, h]} />
        <meshStandardMaterial color="#1a1520" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.92, h * 0.92]} />
        <meshStandardMaterial
          map={faceDown ? back : face}
          roughness={0.35}
          metalness={0.15}
          emissive={selected ? '#00e5ff' : '#000000'}
          emissiveIntensity={selected ? 0.25 : 0}
        />
      </mesh>
      <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, Math.PI]}>
        <planeGeometry args={[w * 0.92, h * 0.92]} />
        <meshStandardMaterial map={back} roughness={0.45} metalness={0.1} />
      </mesh>
    </group>
  )
}
