import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { MatchState } from '../../game/matchState'
import { toView } from '../../game/matchState'
import { getAttack, getSpeed, type CardInstance } from '../../game/cardInstance'
import { AnimatedCard } from './AnimatedCard'
import { SummonParticles, type Burst } from './SummonParticles'
import { LandscapeTerrain } from './LandscapeTerrain'
import { creaturePos, supportPos, sideForPlayer } from './slotLayout'
import PhaseStepper from '../PhaseStepper'

function useBoardSurfaceTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 1536
    const ctx = canvas.getContext('2d')!

    const grad = ctx.createRadialGradient(1024, 768, 100, 1024, 768, 1100)
    grad.addColorStop(0, '#0f2142')
    grad.addColorStop(0.6, '#081226')
    grad.addColorStop(1, '#040814')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)'
    ctx.lineWidth = 3
    ;[220, 380, 560, 720].forEach((r) => {
      ctx.beginPath()
      ctx.arc(1024, 768, r, 0, Math.PI * 2)
      ctx.stroke()
    })

    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(180, 225, 255, ${Math.random() * 0.6})`
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2)
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.needsUpdate = true
    return texture
  }, [])
}

function createSlotTexture(type: 'square' | 'vertical', labelText: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = type === 'vertical' ? 768 : 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#071229'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 14
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36)

  ctx.strokeStyle = '#00e5ff'
  ctx.lineWidth = 5
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64)

  const cx = canvas.width / 2
  const cy = canvas.height / 2 - (labelText ? 30 : 0)

  if (labelText === 'RELICÁRIO') {
    ctx.strokeStyle = '#e6c15c'
    ctx.lineWidth = 5
    for (let a = 0; a < Math.PI * 6; a += 0.1) {
      const r = a * 5
      const x = cx + Math.cos(a) * r
      const y = cy + Math.sin(a) * r
      if (a === 0) {
        ctx.beginPath()
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()
  } else {
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.7)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(cx, cy, 85, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = '#7beeff'
    ctx.beginPath()
    ctx.moveTo(cx, cy - 95)
    ctx.lineTo(cx + 18, cy - 18)
    ctx.lineTo(cx + 95, cy)
    ctx.lineTo(cx + 18, cy + 18)
    ctx.lineTo(cx, cy + 95)
    ctx.lineTo(cx - 18, cy + 18)
    ctx.lineTo(cx - 95, cy)
    ctx.lineTo(cx - 18, cy - 18)
    ctx.closePath()
    ctx.fill()
  }

  if (labelText) {
    ctx.fillStyle = '#f5d77f'
    ctx.font = 'bold 42px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText(labelText, cx, canvas.height - 65)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

type CardSlotProps = {
  position: [number, number, number]
  size: [number, number]
  texture: THREE.Texture
  name: string
  onHover: (name: string | null) => void
  onSelect?: () => void
}

function CardSlot({
  position,
  size,
  texture,
  name,
  dropHighlight,
  onHover,
  onSelect,
}: CardSlotProps & { dropHighlight?: boolean }) {
  const [hovered, setHovered] = useState(false)
  const lit = hovered || !!dropHighlight

  return (
    <mesh
      position={[position[0], lit ? 0.46 : 0.33, position[2]]}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        onHover(name)
      }}
      onPointerOut={() => {
        setHovered(false)
        onHover(null)
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect?.()
      }}
      onPointerUp={(e) => {
        e.stopPropagation()
        if (dropHighlight) onSelect?.()
      }}
    >
      <boxGeometry args={[size[0], 0.08, size[1]]} />
      <meshStandardMaterial
        map={texture}
        roughness={0.3}
        metalness={0.4}
        emissive={lit ? '#00e5ff' : '#000000'}
        emissiveIntensity={lit ? (dropHighlight ? 0.55 : 0.35) : 0}
      />
    </mesh>
  )
}

function CosmicHourglass({
  flipped,
  position = [11.2, 1.85, 0],
}: {
  flipped: boolean
  position?: [number, number, number]
}) {
  const groupRef = useRef<THREE.Group>(null)
  const lightRef = useRef<THREE.PointLight>(null)
  const targetRotZ = flipped ? Math.PI : 0

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (groupRef.current) {
      groupRef.current.rotation.z += (targetRotZ - groupRef.current.rotation.z) * 0.08
      groupRef.current.rotation.y = t * 0.35
    }
    if (lightRef.current) {
      lightRef.current.intensity = 5.5 + Math.sin(t * 3) * 1.2
    }
  })

  const pillars = [0, 1, 2, 3].map((i) => {
    const angle = (i * Math.PI) / 2 + Math.PI / 4
    return [Math.cos(angle) * 0.92, 0, Math.sin(angle) * 0.92] as [number, number, number]
  })

  return (
    <group ref={groupRef} position={position}>
      <pointLight ref={lightRef} color="#00e5ff" distance={14} intensity={6} />

      <mesh position={[0, 0.58, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.85, 1.15, 24, 1, true]} />
        <meshPhysicalMaterial color="#aaf5ff" transparent opacity={0.42} roughness={0.1} transmission={0.8} />
      </mesh>

      <mesh position={[0, -0.58, 0]}>
        <coneGeometry args={[0.85, 1.15, 24, 1, true]} />
        <meshPhysicalMaterial color="#aaf5ff" transparent opacity={0.42} roughness={0.1} transmission={0.8} />
      </mesh>

      <mesh position={[0, -0.72, 0]}>
        <coneGeometry args={[0.7, 0.8, 24]} />
        <meshStandardMaterial color="#00e5ff" emissive="#00b8d4" emissiveIntensity={2.2} />
      </mesh>

      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.1, 12]} />
        <meshStandardMaterial color="#00e5ff" emissive="#00b8d4" emissiveIntensity={2.5} />
      </mesh>

      {[-1.2, 1.2].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <cylinderGeometry args={[1.05, 1.05, 0.16, 24]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {pillars.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.07, 0.07, 2.4, 12]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
    </group>
  )
}

export type BoardMatchHandlers = {
  onEmptyCreatureSlot: (owner: 'p1' | 'p2', slot: number) => void
  onEmptySupportSlot: (owner: 'p1' | 'p2', slot: number) => void
  onCreatureCard: (owner: 'p1' | 'p2', slot: number) => void
}

type BoardSceneProps = {
  flipped: boolean
  match: MatchState | null
  handlers: BoardMatchHandlers
  dragHandIndex: number | null
  onHoverSlot: (name: string | null) => void
  onHoverCard: (card: CardInstance | null) => void
}

function BoardScene({
  flipped,
  match,
  handlers,
  dragHandIndex,
  onHoverSlot,
  onHoverCard,
}: BoardSceneProps) {
  const surfaceTex = useBoardSurfaceTexture()
  const textures = useMemo(
    () => ({
      standard: createSlotTexture('square', ''),
      relicario: createSlotTexture('vertical', 'RELICÁRIO'),
      espolio: createSlotTexture('vertical', 'ESPÓLIO'),
    }),
    [],
  )

  const boardW = 18
  const boardD = 13.5
  const borderThick = 0.55

  const borders = [
    { size: [boardW + borderThick, 0.85, borderThick] as [number, number, number], pos: [0, 0.1, boardD / 2] as [number, number, number] },
    { size: [boardW + borderThick, 0.85, borderThick] as [number, number, number], pos: [0, 0.1, -boardD / 2] as [number, number, number] },
    { size: [borderThick, 0.85, boardD] as [number, number, number], pos: [boardW / 2, 0.1, 0] as [number, number, number] },
    { size: [borderThick, 0.85, boardD] as [number, number, number], pos: [-boardW / 2, 0.1, 0] as [number, number, number] },
  ]

  const corners: [number, number][] = [
    [-boardW / 2, -boardD / 2],
    [boardW / 2, -boardD / 2],
    [-boardW / 2, boardD / 2],
    [boardW / 2, boardD / 2],
  ]

  const dragging = dragHandIndex != null
  const dragCard = dragging && match ? match.p1.hand[dragHandIndex] : null

  const slots = useMemo(() => {
    const list: {
      id: string
      pos: [number, number, number]
      size: [number, number]
      tex: THREE.Texture
      name: string
      dropHighlight?: boolean
      onSelect?: () => void
    }[] = []

    ;([-1, 1] as const).forEach((side) => {
      const owner = side === 1 ? ('p1' as const) : ('p2' as const)
      const ownerLabel = side === 1 ? 'Você' : 'CPU'

      ;[0, 1, 2].forEach((idx) => {
        const canDrop =
          dragging &&
          owner === 'p1' &&
          dragCard?.def.tipo === 'Criatura' &&
          !match?.p1.creatures[idx]
        list.push({
          id: `creature-${side}-${idx}`,
          pos: [([-2.6, 0, 2.6] as const)[idx], 0, side * 2.2],
          size: [2.1, 2.1],
          tex: textures.standard,
          name: `Criatura C${idx + 1} (${ownerLabel})`,
          dropHighlight: !!canDrop,
          onSelect: () => handlers.onEmptyCreatureSlot(owner, idx),
        })
      })

      ;[0, 1].forEach((idx) => {
        const canDrop =
          dragging &&
          owner === 'p1' &&
          dragCard?.def.tipo === 'Artefato' &&
          !match?.p1.support[idx]
        list.push({
          id: `support-${side}-${idx}`,
          pos: [([-1.35, 1.35] as const)[idx], 0, side * 4.65],
          size: [2.1, 2.1],
          tex: textures.standard,
          name: `Artefato A${idx + 1} (${ownerLabel})`,
          dropHighlight: !!canDrop,
          onSelect: () => handlers.onEmptySupportSlot(owner, idx),
        })
      })

      list.push({
        id: `relicario-${side}`,
        pos: [-5.9, 0, side * 3.55],
        size: [2.2, 3.3],
        tex: textures.relicario,
        name: `Relicário (${ownerLabel})`,
      })

      list.push({
        id: `espolio-${side}`,
        pos: [5.9, 0, side * 3.55],
        size: [2.2, 3.3],
        tex: textures.espolio,
        name: `Espólio (${ownerLabel})`,
      })
    })

    return list
  }, [textures, handlers, dragging, dragCard, match])

  const [bursts, setBursts] = useState<Burst[]>([])
  const seenIds = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!match) return
    const next: Burst[] = []
    ;(['p1', 'p2'] as const).forEach((pid) => {
      const side = sideForPlayer(pid)
      const p = pid === 'p1' ? match.p1 : match.p2
      p.creatures.forEach((card, slot) => {
        if (!card || seenIds.current.has(card.instanceId)) return
        seenIds.current.add(card.instanceId)
        next.push({
          id: `fx-${card.instanceId}`,
          position: creaturePos(side, slot),
          born: performance.now(),
        })
      })
      p.support.forEach((card, slot) => {
        if (!card || seenIds.current.has(card.instanceId)) return
        seenIds.current.add(card.instanceId)
        next.push({
          id: `fx-${card.instanceId}`,
          position: supportPos(side, slot),
          born: performance.now(),
        })
      })
    })
    if (next.length) {
      setBursts((prev) => [...prev, ...next].slice(-8))
    }
  }, [match])

  useEffect(() => {
    const t = window.setInterval(() => {
      const now = performance.now()
      setBursts((prev) => prev.filter((b) => now - b.born < 1600))
    }, 400)
    return () => window.clearInterval(t)
  }, [])

  const fieldCards = useMemo(() => {
    if (!match) return []
    const view = toView(match)
    const out: ReactNode[] = []
    ;(['p1', 'p2'] as const).forEach((pid) => {
      const side = sideForPlayer(pid)
      const p = pid === 'p1' ? match.p1 : match.p2
      p.creatures.forEach((card, slot) => {
        if (!card) return
        out.push(
          <AnimatedCard
            key={card.instanceId}
            card={card}
            position={creaturePos(side, slot)}
            liveStats={{
              atq: getAttack(card, view),
              def: card.currentDef,
              vel: getSpeed(card, view),
            }}
            selected={match.selectedAttackerId === card.instanceId}
            onHover={onHoverCard}
            onSelect={() => handlers.onCreatureCard(pid, slot)}
          />,
        )
      })
      p.support.forEach((card, slot) => {
        if (!card) return
        out.push(
          <AnimatedCard
            key={card.instanceId}
            card={card}
            position={supportPos(side, slot)}
            onHover={onHoverCard}
          />,
        )
      })
    })
    return out
  }, [match, handlers, onHoverCard])

  const phase = match?.temporalPhase
  const fieldVisual = match?.fieldVisual
  const nightBoard =
    phase === 'Noite' ||
    phase === 'Eclipse' ||
    fieldVisual === 'EclipseSolar' ||
    fieldVisual === 'EclipseLunar'
  const orbEmissive = nightBoard ? 5.5 : 2.2
  const orbColor = nightBoard ? '#b8f4ff' : '#00e5ff'
  const orbGlow = nightBoard ? '#7beeff' : '#00b8d4'

  return (
    <>
      <Suspense fallback={null}>
        <LandscapeTerrain phase={phase} fieldVisual={fieldVisual} />
      </Suspense>

      {/* Tabuleiro flutuando sobre o campo */}
      <group position={[0, 1.35, 0]}>
        {/* Luz invisível de cima — só clareia cartas/tabuleiro à noite */}
        {nightBoard && (
          <>
            <spotLight
              position={[0, 11, 0]}
              angle={1.05}
              penumbra={0.75}
              intensity={95}
              distance={55}
              decay={1.1}
              color="#e8f7ff"
              castShadow={false}
            >
              <object3D attach="target" position={[0, 0.35, 0]} />
            </spotLight>
            {/* Preenchimento amplo, também invisível */}
            <pointLight
              position={[0, 8, 0]}
              intensity={14}
              distance={40}
              decay={1.2}
              color="#d4f0ff"
            />
          </>
        )}

        {/* Sombra / pedestal suave */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
          <circleGeometry args={[11, 48]} />
          <meshStandardMaterial color="#000000" transparent opacity={0.28} roughness={1} />
        </mesh>

        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[boardW, 0.6, boardD]} />
          <meshStandardMaterial map={surfaceTex} roughness={0.4} metalness={0.3} />
        </mesh>

        {borders.map((b, i) => (
          <mesh key={i} position={b.pos}>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}

        <mesh position={[0, 0.32, 0]}>
          <boxGeometry args={[boardW - 0.6, 0.08, 0.16]} />
          <meshStandardMaterial
            color={orbColor}
            emissive={orbGlow}
            emissiveIntensity={nightBoard ? 3.2 : 2.2}
          />
        </mesh>

        {corners.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.95, 1.15, 1.0, 24]} />
              <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <sphereGeometry args={[0.55, 24, 24]} />
              <meshStandardMaterial
                color={orbColor}
                emissive={orbGlow}
                emissiveIntensity={orbEmissive}
                toneMapped={!nightBoard}
              />
            </mesh>
            <mesh position={[0, 0.72, 0]} scale={nightBoard ? 1.45 : 1.15}>
              <sphereGeometry args={[0.55, 16, 16]} />
              <meshBasicMaterial
                color={orbGlow}
                transparent
                opacity={nightBoard ? 0.22 : 0.1}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

        {slots.map((s) => (
          <CardSlot
            key={s.id}
            position={s.pos}
            size={s.size}
            texture={s.tex}
            name={s.name}
            dropHighlight={s.dropHighlight}
            onHover={onHoverSlot}
            onSelect={s.onSelect}
          />
        ))}

        <SummonParticles bursts={bursts} />
        <Suspense fallback={null}>{fieldCards}</Suspense>

        {/* Direita do tabuleiro (X+), centro entre jogadores (Z=0) */}
        <CosmicHourglass flipped={flipped} position={[boardW / 2 + 2.2, 1.85, 0]} />
      </group>
    </>
  )
}

const buttonStyle: CSSProperties = {
  background: 'rgba(10, 22, 48, 0.85)',
  border: '1px solid #d4af37',
  color: '#f5d77f',
  padding: '8px 14px',
  borderRadius: 6,
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 600,
}

type Props = {
  match: MatchState | null
  handlers: BoardMatchHandlers
  dragHandIndex?: number | null
  onHoverCard?: (card: CardInstance | null) => void
}

export default function CelestialBoard3D({
  match,
  handlers,
  dragHandIndex = null,
  onHoverCard,
}: Props) {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null)
  const [flipped, setFlipped] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null)

  const setCameraPreset = (preset: 'overview' | 'player' | 'top' | 'hourglass') => {
    const controls = controlsRef.current
    if (!controls) return
    const cam = controls.object as THREE.PerspectiveCamera
    controls.target.set(0, 2.2, 0)

    // Mais horizontal para enquadrar céu / nuvens / horizonte
    if (preset === 'overview') cam.position.set(0, 7.2, 20)
    if (preset === 'player') cam.position.set(0, 6.5, 16)
    if (preset === 'top') cam.position.set(0, 22, 0.05)
    if (preset === 'hourglass') {
      controls.target.set(11.2, 2.8, 0)
      cam.position.set(15, 4.2, 5.5)
    }
    controls.update()
  }

  return (
    <div style={{ width: '100%', height: '100%', background: '#040711', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 10, display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        {(
          [
            { label: 'Visão Geral', key: 'overview' as const },
            { label: 'Visão Jogador', key: 'player' as const },
            { label: 'Topo (2D)', key: 'top' as const },
            { label: 'Zoom Ampulheta', key: 'hourglass' as const },
          ] as const
        ).map((btn) => (
          <button key={btn.key} type="button" onClick={() => setCameraPreset(btn.key)} style={buttonStyle}>
            {btn.label}
          </button>
        ))}
        <button type="button" onClick={() => setFlipped((prev) => !prev)} style={buttonStyle}>
          Inverter Ampulheta
        </button>
      </div>

        {match && <PhaseStepper match={match} />}

      {hoveredZone && (
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(6, 14, 32, 0.9)',
            border: '1px solid #00e5ff',
            color: '#e6f2ff',
            padding: '8px 18px',
            borderRadius: 20,
            fontSize: 14,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          {hoveredZone}
        </div>
      )}

      <Canvas
        camera={{ position: [0, 7.2, 20], fov: 48 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
        onCreated={({ scene, gl }) => {
          scene.background = new THREE.Color('#6eb6ef')
          gl.setClearColor('#6eb6ef')
        }}
      >
        <BoardScene
          flipped={flipped}
          match={match}
          handlers={handlers}
          dragHandIndex={dragHandIndex}
          onHoverSlot={setHoveredZone}
          onHoverCard={(c) => onHoverCard?.(c)}
        />
        {/* Câmera orbitando só o tabuleiro — sem pan para o vazio */}
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.08}
          enabled={dragHandIndex == null}
          enablePan={false}
          target={[0, 2.2, 0]}
          minPolarAngle={0.55}
          maxPolarAngle={Math.PI / 2 - 0.04}
          minDistance={9}
          maxDistance={34}
        />
      </Canvas>
    </div>
  )
}
