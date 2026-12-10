import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import type { CardInstance } from '../../game/cardInstance'
import { getCardFaceTexture } from './cardTexture'
import { DATA_PATHS } from '../../game/constants'
import { PALETTE } from '../../theme/palette'

const CARD_W = 1.55
const CARD_H = 2.15
/** Grupo do tabuleiro em y=1.35 — drag em espaço local do board. */
const BOARD_Y = 1.35

/** Fila paralela no cenário — lado a lado, sem leque nem sobreposição. */
function handPose(index: number, total: number, _gripped: boolean, hovered: boolean) {
  const gap = 0.32
  const pitch = CARD_W + gap
  const mid = (total - 1) / 2
  const x = (index - mid) * pitch
  // à frente da moldura (borda ~z 6.75) e acima dela
  const z = 7.85
  const y = hovered ? 1.15 : 0.95
  const rotX = hovered ? 0.48 : 0.34
  return { x, y, z, rotX, rotY: 0 }
}

export type FlyJob = {
  card: CardInstance
  handIndex: number
  from: [number, number, number]
  to: [number, number, number]
  zone: 'creature' | 'support' | 'spell'
  slot: number
}

type HandCardProps = {
  card: CardInstance
  index: number
  total: number
  selected: boolean
  interactive: boolean
  canDrag: boolean
  gripped: boolean
  isDragging: boolean
  dragLocal: THREE.Vector3 | null
  onHover: (card: CardInstance | null) => void
  onSelect: () => void
  onDoublePlay: () => void
  onDragStart: (localStart: THREE.Vector3) => void
}

const noRaycast = () => null

function HandCardMesh({
  card,
  index,
  total,
  selected,
  interactive,
  canDrag,
  gripped,
  isDragging,
  dragLocal,
  onHover,
  onSelect,
  onDoublePlay,
  onDragStart,
}: HandCardProps) {
  const group = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const lastClick = useRef(0)
  const didDrag = useRef(false)
  const face = useMemo(() => getCardFaceTexture(card), [card])
  const back = useTexture(DATA_PATHS.cardBack)
  const pose = handPose(index, total, gripped && !isDragging, hovered || selected)

  useFrame(() => {
    const g = group.current
    if (!g) return
    if (isDragging && dragLocal) {
      didDrag.current = true
      g.position.lerp(dragLocal, 0.4)
      // face para cima (igual cartas no campo)
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.08, 0.25)
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, 0, 0.25)
      return
    }
    g.position.x = THREE.MathUtils.lerp(g.position.x, pose.x, 0.2)
    g.position.y = THREE.MathUtils.lerp(g.position.y, pose.y, 0.2)
    g.position.z = THREE.MathUtils.lerp(g.position.z, pose.z, 0.2)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, pose.rotX, 0.2)
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, pose.rotY, 0.2)
  })

  return (
    <group
      ref={group}
      position={[pose.x, pose.y, pose.z]}
      rotation={[pose.rotX, pose.rotY, 0]}
      onPointerOver={(e) => {
        if (!interactive || isDragging) return
        e.stopPropagation()
        setHovered(true)
        onHover(card)
        document.body.style.cursor = canDrag ? 'grab' : 'pointer'
      }}
      onPointerOut={(e) => {
        e.stopPropagation()
        setHovered(false)
        if (!isDragging) {
          onHover(null)
          document.body.style.cursor = 'default'
        }
      }}
      onPointerDown={(e) => {
        if (!interactive || e.button !== 0 || isDragging || !canDrag) return
        e.stopPropagation()
        didDrag.current = false
        const p = handPose(index, total, true, true)
        onDragStart(new THREE.Vector3(p.x, p.y + 0.35, p.z))
        document.body.style.cursor = 'grabbing'
      }}
      onClick={(e) => {
        if (!interactive) return
        e.stopPropagation()
        // após arrastar, ignora o click residual do pointerup
        if (didDrag.current) {
          didDrag.current = false
          return
        }
        const now = performance.now()
        if (now - lastClick.current < 320) {
          onDoublePlay()
          lastClick.current = 0
        } else {
          lastClick.current = now
          onSelect()
        }
      }}
    >
      {/* hit box mais alto — carta é fina demais pro raycast fácil */}
      <mesh position={[0, 0.02, 0]} visible={false}>
        <boxGeometry args={[CARD_W * 1.05, 0.55, CARD_H * 1.05]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      <mesh raycast={isDragging ? noRaycast : undefined}>
        <boxGeometry args={[CARD_W, 0.05, CARD_H]} />
        <meshStandardMaterial color="#1a1520" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh
        position={[0, 0.03, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={isDragging ? noRaycast : undefined}
      >
        <planeGeometry args={[CARD_W * 0.92, CARD_H * 0.92]} />
        <meshStandardMaterial
          map={face}
          roughness={0.35}
          metalness={0.12}
          emissive={selected || hovered ? PALETTE.accentGold : '#000000'}
          emissiveIntensity={selected || hovered ? 0.22 : 0}
        />
      </mesh>
      <mesh
        position={[0, -0.03, 0]}
        rotation={[Math.PI / 2, 0, Math.PI]}
        raycast={isDragging ? noRaycast : undefined}
      >
        <planeGeometry args={[CARD_W * 0.92, CARD_H * 0.92]} />
        <meshStandardMaterial map={back} roughness={0.45} metalness={0.1} />
      </mesh>
    </group>
  )
}

function FlyingCard({ job, onArrive }: { job: FlyJob; onArrive: () => void }) {
  const group = useRef<THREE.Group>(null)
  const t = useRef(0)
  const done = useRef(false)
  const face = useMemo(() => getCardFaceTexture(job.card), [job.card])
  const from = useMemo(() => new THREE.Vector3(...job.from), [job.from])
  const to = useMemo(() => new THREE.Vector3(...job.to), [job.to])

  useFrame((_, dt) => {
    t.current = Math.min(1, t.current + dt * 2.6)
    const g = group.current
    if (!g) return
    const e = 1 - Math.pow(1 - t.current, 3)
    g.position.lerpVectors(from, to, e)
    g.position.y += Math.sin(e * Math.PI) * 1.15
    g.rotation.x = THREE.MathUtils.lerp(0.55, 0, e)
    if (t.current >= 1 && !done.current) {
      done.current = true
      onArrive()
    }
  })

  return (
    <group ref={group} position={job.from}>
      <mesh>
        <boxGeometry args={[CARD_W, 0.05, CARD_H]} />
        <meshStandardMaterial color="#1a1520" />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CARD_W * 0.92, CARD_H * 0.92]} />
        <meshStandardMaterial map={face} />
      </mesh>
    </group>
  )
}

type Props = {
  cards: CardInstance[]
  interactive: boolean
  canDrag?: boolean
  selectedIndex: number | null
  mulliganSelected: number[]
  dragIndex: number | null
  flying: FlyJob | null
  /** Esconde cartas que estão em voo local (ex.: mulligan). */
  hiddenInstanceIds?: string[]
  onHoverCard: (card: CardInstance | null) => void
  onSelect: (index: number) => void
  onDoublePlay: (index: number) => void
  onDragStart: (index: number) => void
  /** Retorna true se o drop virou voo até um slot (não limpar drag no parent). */
  onDragEnd: (local: THREE.Vector3 | null) => boolean
  onFlyArrive: () => void
  setDragLocal: (v: THREE.Vector3 | null) => void
  dragLocal: THREE.Vector3 | null
}

export function Hand3D({
  cards,
  interactive,
  canDrag = false,
  selectedIndex,
  mulliganSelected,
  dragIndex,
  flying,
  hiddenInstanceIds = [],
  onHoverCard,
  onSelect,
  onDoublePlay,
  onDragStart,
  onDragEnd,
  onFlyArrive,
  setDragLocal,
  dragLocal,
}: Props) {
  const { camera, gl } = useThree()
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -(BOARD_Y + 0.55)), [])
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const dragLocalRef = useRef<THREE.Vector3 | null>(null)
  dragLocalRef.current = dragLocal
  const movedRef = useRef(false)
  const originClient = useRef<{ x: number; y: number } | null>(null)
  const [dragArmed, setDragArmed] = useState(false)

  const project = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect()
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(ndc, camera)
    const hit = new THREE.Vector3()
    if (raycaster.ray.intersectPlane(plane, hit)) {
      // world → local do board (só translate Y)
      hit.y -= BOARD_Y
      setDragLocal(hit.clone())
    }
  }

  useEffect(() => {
    if (dragIndex == null) {
      movedRef.current = false
      originClient.current = null
      setDragArmed(false)
      return
    }
    const onMove = (e: PointerEvent) => {
      if (!originClient.current) {
        originClient.current = { x: e.clientX, y: e.clientY }
      }
      const dx = e.clientX - originClient.current.x
      const dy = e.clientY - originClient.current.y
      if (!movedRef.current && dx * dx + dy * dy > 36) {
        movedRef.current = true
        setDragArmed(true)
      }
      if (movedRef.current) project(e.clientX, e.clientY)
    }
    const onUp = () => {
      document.body.style.cursor = 'default'
      const dropped = movedRef.current ? onDragEnd(dragLocalRef.current) : onDragEnd(null)
      if (!dropped) setDragLocal(null)
      movedRef.current = false
      originClient.current = null
      setDragArmed(false)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragIndex])

  const gripped = dragIndex != null

  return (
    <group>
      {cards.map((card, i) => {
        if (flying && flying.handIndex === i) return null
        if (hiddenInstanceIds.includes(card.instanceId)) return null
        return (
          <HandCardMesh
            key={card.instanceId}
            card={card}
            index={i}
            total={cards.length}
            selected={selectedIndex === i || mulliganSelected.includes(i)}
            interactive={interactive && flying == null}
            canDrag={canDrag && flying == null}
            gripped={gripped}
            isDragging={dragIndex === i && dragArmed}
            dragLocal={dragIndex === i ? dragLocal : null}
            onHover={onHoverCard}
            onSelect={() => onSelect(i)}
            onDoublePlay={() => onDoublePlay(i)}
            onDragStart={(start) => {
              movedRef.current = false
              originClient.current = null
              setDragArmed(false)
              onDragStart(i)
              setDragLocal(start)
            }}
          />
        )
      })}
      {flying && <FlyingCard job={flying} onArrive={onFlyArrive} />}
    </group>
  )
}

export function handFanWorldHint(index: number, total: number): [number, number, number] {
  const p = handPose(index, total, true, true)
  return [p.x, p.y, p.z]
}
