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
import { creaturePos, supportPos, spellPos, sideForPlayer } from './slotLayout'
import PhaseStepper from '../PhaseStepper'
import { Hand3D, handFanWorldHint, type FlyJob } from './Hand3D'
import { CardStack3D } from './CardStack3D'
import { ZoneFlightLayer, type LocalZoneFlight } from './ZoneFlightLayer'
import type { ZoneCaveTarget } from '../ZoneCavePanel'
import { isResponse } from '../../game/cardInstance'
import { PALETTE } from '../../theme/palette'

function useBoardSurfaceTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 1536
    const ctx = canvas.getContext('2d')!

    const grad = ctx.createRadialGradient(1024, 768, 100, 1024, 768, 1100)
    grad.addColorStop(0, PALETTE.boardFeltTop)
    grad.addColorStop(0.55, PALETTE.boardFeltMid)
    grad.addColorStop(1, PALETTE.boardFeltEdge)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = 'rgba(196, 163, 90, 0.35)'
    ctx.lineWidth = 3
    ;[220, 380, 560, 720].forEach((r) => {
      ctx.beginPath()
      ctx.arc(1024, 768, r, 0, Math.PI * 2)
      ctx.stroke()
    })

    for (let i = 0; i < 350; i++) {
      ctx.fillStyle = `rgba(232, 208, 144, ${Math.random() * 0.35})`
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

  const isSpell = labelText === 'F'
  ctx.fillStyle = isSpell ? '#3a1828' : PALETTE.slotFill
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = isSpell ? PALETTE.spell : PALETTE.slotBorder
  ctx.lineWidth = 14
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36)

  ctx.strokeStyle = isSpell ? 'rgba(200, 90, 120, 0.55)' : PALETTE.slotInner
  ctx.lineWidth = 5
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64)

  const cx = canvas.width / 2
  const cy = canvas.height / 2 - (labelText ? 30 : 0)

  if (labelText === 'RELICÁRIO') {
    ctx.strokeStyle = PALETTE.accentGold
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
  } else if (isSpell) {
    ctx.strokeStyle = 'rgba(220, 120, 150, 0.85)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(cx, cy - 70)
    ctx.lineTo(cx + 70, cy)
    ctx.lineTo(cx, cy + 70)
    ctx.lineTo(cx - 70, cy)
    ctx.closePath()
    ctx.stroke()
    ctx.fillStyle = 'rgba(180, 60, 100, 0.35)'
    ctx.fill()
  } else {
    ctx.strokeStyle = 'rgba(196, 163, 90, 0.75)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(cx, cy, 85, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = PALETTE.slotEmblem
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
    ctx.fillStyle = isSpell ? '#f0a0b8' : PALETTE.accentGold
    ctx.font = isSpell ? 'bold 72px Georgia, serif' : 'bold 42px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText(labelText, cx, isSpell ? cy + 28 : canvas.height - 65)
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
        emissive={lit ? PALETTE.accentGold : '#000000'}
        emissiveIntensity={lit ? (dropHighlight ? 0.55 : 0.35) : 0}
      />
    </mesh>
  )
}

type Dust = { x: number; y: number; z: number; vy: number; life: number; max: number }

function CosmicHourglass({
  turnFlipSerial,
  phase,
  position = [11.2, 1.85, 0],
}: {
  turnFlipSerial: number
  phase: string
  position?: [number, number, number]
}) {
  const groupRef = useRef<THREE.Group>(null)
  const dustRef = useRef<THREE.Points>(null)
  const lightRef = useRef<THREE.PointLight>(null)
  /** Ângulo acumulado do giro vertical (eixo X). */
  const spinAngle = useRef(0)
  /** Quantos giros de 360° ainda faltam na fila. */
  const flipsQueued = useRef(0)
  const lastSerial = useRef(turnFlipSerial)
  const dust = useRef<Dust[]>([])

  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const n = 48
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(n), 1))
    return g
  }, [])

  const dustMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: PALETTE.hourglassSand,
        size: 0.045,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    [],
  )

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime()

    // Serial sobe a cada passagem de vez (CPU no mesmo tick ainda conta)
    if (phase !== 'mulligan' && turnFlipSerial > lastSerial.current) {
      flipsQueued.current += turnFlipSerial - lastSerial.current
      lastSerial.current = turnFlipSerial
    } else if (phase === 'mulligan') {
      lastSerial.current = turnFlipSerial
      flipsQueued.current = 0
      spinAngle.current = 0
    }

    const spinning = flipsQueued.current > 0
    if (spinning) {
      // ~0.9s por giro completo no eixo X (vertical)
      spinAngle.current += dt * (Math.PI * 2 * 1.15)
      if (spinAngle.current >= Math.PI * 2) {
        spinAngle.current -= Math.PI * 2
        flipsQueued.current -= 1
        if (flipsQueued.current <= 0) {
          flipsQueued.current = 0
          spinAngle.current = 0
        }
      }
    }

    // Poeira contínua — topo nunca seca
    const particles = dust.current
    if (particles.length < 40 && Math.random() < 0.55) {
      particles.push({
        x: (Math.random() - 0.5) * 0.12,
        y: 0.45 + Math.random() * 0.2,
        z: (Math.random() - 0.5) * 0.12,
        vy: 0.55 + Math.random() * 0.45,
        life: 0,
        max: 0.55 + Math.random() * 0.35,
      })
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life += dt
      p.y -= p.vy * dt
      p.x += Math.sin(t * 8 + i) * 0.01 * dt
      if (p.life >= p.max || p.y < -0.55) particles.splice(i, 1)
    }

    const pos = dustGeo.getAttribute('position') as THREE.BufferAttribute
    const arr = pos.array as Float32Array
    arr.fill(0)
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      arr[i * 3] = p.x
      arr[i * 3 + 1] = p.y
      arr[i * 3 + 2] = p.z
    }
    pos.needsUpdate = true
    if (dustRef.current) dustRef.current.visible = !spinning

    if (groupRef.current) {
      groupRef.current.rotation.x = spinAngle.current
      groupRef.current.rotation.y = spinning ? 0 : Math.sin(t * 0.35) * 0.06
      groupRef.current.rotation.z = 0
    }
    if (lightRef.current) {
      lightRef.current.intensity = 3 + Math.sin(t * 2.2) * 0.5
    }
  })

  const pillars = [0, 1, 2, 3].map((i) => {
    const angle = (i * Math.PI) / 2 + Math.PI / 4
    return [Math.cos(angle) * 0.92, 0, Math.sin(angle) * 0.92] as [number, number, number]
  })

  return (
    <group ref={groupRef} position={position}>
      <pointLight ref={lightRef} color={PALETTE.hourglassSand} distance={12} intensity={3.2} />

      <mesh position={[0, 0.58, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.85, 1.15, 24, 1, true]} />
        <meshPhysicalMaterial
          color={PALETTE.hourglassGlass}
          transparent
          opacity={0.4}
          roughness={0.12}
          transmission={0.75}
        />
      </mesh>

      <mesh position={[0, -0.58, 0]}>
        <coneGeometry args={[0.85, 1.15, 24, 1, true]} />
        <meshPhysicalMaterial
          color={PALETTE.hourglassGlass}
          transparent
          opacity={0.4}
          roughness={0.12}
          transmission={0.75}
        />
      </mesh>

      {/* Topo sempre cheio */}
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.68, 0.9, 20]} />
        <meshStandardMaterial
          color={PALETTE.hourglassSand}
          emissive={PALETTE.hourglassSand}
          emissiveIntensity={0.5}
          roughness={0.85}
        />
      </mesh>

      {/* Base com um pouco de areia (sensação) */}
      <mesh position={[0, -0.72, 0]}>
        <coneGeometry args={[0.35, 0.28, 16]} />
        <meshStandardMaterial
          color={PALETTE.hourglassSand}
          emissive={PALETTE.hourglassSand}
          emissiveIntensity={0.35}
          roughness={0.9}
        />
      </mesh>

      {/* Só partículas caindo — sem tubo sólido */}
      <points ref={dustRef} geometry={dustGeo} material={dustMat} />

      {[-1.2, 1.2].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]}>
          <cylinderGeometry args={[1.05, 1.05, 0.16, 24]} />
          <meshStandardMaterial color={PALETTE.hourglassFrame} metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {pillars.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.07, 0.07, 2.4, 12]} />
          <meshStandardMaterial color={PALETTE.hourglassFrame} metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
    </group>
  )
}

export type BoardMatchHandlers = {
  onEmptyCreatureSlot: (owner: 'p1' | 'p2', slot: number, handIndex?: number) => void
  onEmptySupportSlot: (owner: 'p1' | 'p2', slot: number, handIndex?: number) => void
  onEmptySpellSlot: (owner: 'p1' | 'p2', handIndex?: number) => void
  onCreatureCard: (owner: 'p1' | 'p2', slot: number) => void
  onSelectHand: (index: number) => void
  onDoublePlayHand: (index: number) => void
  onOpenZone: (cave: ZoneCaveTarget) => void
  onAckFlight: (id: string) => void
}

type BoardSceneProps = {
  match: MatchState | null
  handlers: BoardMatchHandlers
  dragHandIndex: number | null
  setDragHandIndex: (i: number | null) => void
  onHoverSlot: (name: string | null) => void
  onHoverCard: (card: CardInstance | null) => void
  localFlights: LocalZoneFlight[]
  onAckLocalFlight: (id: string) => void
}

function BoardScene({
  match,
  handlers,
  dragHandIndex,
  setDragHandIndex,
  onHoverSlot,
  onHoverCard,
  localFlights,
  onAckLocalFlight,
}: BoardSceneProps) {
  const surfaceTex = useBoardSurfaceTexture()
  const textures = useMemo(
    () => ({
      standard: createSlotTexture('square', ''),
      spell: createSlotTexture('square', 'F'),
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

  const [flying, setFlying] = useState<FlyJob | null>(null)
  const [dragLocal, setDragLocal] = useState<THREE.Vector3 | null>(null)
  const dragLocalRef = useRef<THREE.Vector3 | null>(null)
  dragLocalRef.current = dragLocal

  const dragging = dragHandIndex != null && flying == null
  const dragCard = dragging && match ? match.p1.hand[dragHandIndex!] : null

  const beginFlyToSlot = (zone: 'creature' | 'support' | 'spell', slot: number) => {
    if (dragHandIndex == null || !match || flying) return false
    const card = match.p1.hand[dragHandIndex]
    if (!card) return false
    if (zone === 'creature' && card.def.tipo !== 'Criatura') return false
    if (zone === 'support' && card.def.tipo !== 'Artefato') return false
    if (zone === 'spell' && card.def.tipo !== 'Feitiço') return false
    if (zone === 'creature' && match.p1.creatures[slot]) return false
    if (zone === 'support' && match.p1.support[slot]) return false
    if (zone === 'spell') {
      const okMain = match.phase === 'main' && match.active === 'p1' && !isResponse(card.def)
      const okResp = match.phase === 'response' && match.active === 'p1' && isResponse(card.def)
      if (!okMain && !okResp) return false
    }
    const from = dragLocalRef.current
      ? ([dragLocalRef.current.x, dragLocalRef.current.y, dragLocalRef.current.z] as [
          number,
          number,
          number,
        ])
      : handFanWorldHint(dragHandIndex, match.p1.hand.length)
    const to =
      zone === 'creature'
        ? creaturePos(1, slot)
        : zone === 'support'
          ? supportPos(1, slot)
          : spellPos(1)
    setFlying({
      card,
      handIndex: dragHandIndex,
      from,
      to,
      zone,
      slot,
    })
    setDragHandIndex(null)
    setDragLocal(null)
    return true
  }

  const tryDropAt = (local: THREE.Vector3 | null): boolean => {
    if (!local || !match || dragHandIndex == null || flying) return false
    const card = match.p1.hand[dragHandIndex]
    if (!card) return false
    const DROP_R2 = 1.55 * 1.55
    let best: { zone: 'creature' | 'support' | 'spell'; slot: number; d2: number } | null = null
    if (card.def.tipo === 'Criatura' && match.phase === 'main') {
      for (let slot = 0; slot < 3; slot++) {
        if (match.p1.creatures[slot]) continue
        const [x, , z] = creaturePos(1, slot)
        const d2 = (local.x - x) ** 2 + (local.z - z) ** 2
        if (d2 <= DROP_R2 && (!best || d2 < best.d2)) best = { zone: 'creature', slot, d2 }
      }
    } else if (card.def.tipo === 'Artefato' && match.phase === 'main') {
      for (let slot = 0; slot < 2; slot++) {
        if (match.p1.support[slot]) continue
        const [x, , z] = supportPos(1, slot)
        const d2 = (local.x - x) ** 2 + (local.z - z) ** 2
        if (d2 <= DROP_R2 && (!best || d2 < best.d2)) best = { zone: 'support', slot, d2 }
      }
    } else if (card.def.tipo === 'Feitiço') {
      const okMain = match.phase === 'main' && match.active === 'p1' && !isResponse(card.def)
      const okResp = match.phase === 'response' && match.active === 'p1' && isResponse(card.def)
      if (okMain || okResp) {
        const [x, , z] = spellPos(1)
        const d2 = (local.x - x) ** 2 + (local.z - z) ** 2
        if (d2 <= DROP_R2) best = { zone: 'spell', slot: 0, d2 }
      }
    }
    if (!best) return false
    return beginFlyToSlot(best.zone, best.slot)
  }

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
          onSelect: () => {
            if (owner === 'p1' && beginFlyToSlot('creature', idx)) return
            handlers.onEmptyCreatureSlot(owner, idx)
          },
        })
      })

      // Fileira de trás: A1 · F · A2  (support indices 0 e 1)
      ;([0, 1] as const).forEach((idx) => {
        const label = idx === 0 ? 'A1' : 'A2'
        const canDrop =
          dragging &&
          owner === 'p1' &&
          match?.phase === 'main' &&
          dragCard?.def.tipo === 'Artefato' &&
          !match?.p1.support[idx]
        list.push({
          id: `support-${side}-${idx}`,
          pos: [([-2.6, 2.6] as const)[idx], 0, side * 4.65],
          size: [2.1, 2.1],
          tex: textures.standard,
          name: `Artefato ${label} (${ownerLabel})`,
          dropHighlight: !!canDrop,
          onSelect: () => {
            if (owner === 'p1' && beginFlyToSlot('support', idx)) return
            handlers.onEmptySupportSlot(owner, idx)
          },
        })
      })

      {
        const canDropSpell =
          dragging &&
          owner === 'p1' &&
          dragCard?.def.tipo === 'Feitiço' &&
          ((match?.phase === 'main' && match.active === 'p1' && dragCard && !isResponse(dragCard.def)) ||
            (match?.phase === 'response' && match.active === 'p1' && dragCard && isResponse(dragCard.def)))
        list.push({
          id: `spell-${side}`,
          pos: [0, 0, side * 4.65],
          size: [2.1, 2.1],
          tex: textures.spell,
          name: `Feitiço F (${ownerLabel})`,
          dropHighlight: !!canDropSpell,
          onSelect: () => {
            if (owner === 'p1' && beginFlyToSlot('spell', 0)) return
            const p = owner === 'p1' ? match?.p1 : match?.p2
            handlers.onOpenZone({
              owner,
              kind: 'spell',
              title: `Feitiço F · ${ownerLabel}`,
              cards: p?.spellStack ?? [],
              faceDown: false,
            })
          },
        })
      }

      list.push({
        id: `relicario-${side}`,
        pos: [-5.9, 0, side * 3.55],
        size: [2.2, 3.3],
        tex: textures.relicario,
        name: `Relicário (${ownerLabel})`,
        onSelect: () => {
          const p = owner === 'p1' ? match?.p1 : match?.p2
          handlers.onOpenZone({
            owner,
            kind: 'reliquary',
            title: `Relicário · ${ownerLabel}`,
            cards: p?.reliquary ?? [],
            faceDown: false,
          })
        },
      })

      list.push({
        id: `espolio-${side}`,
        pos: [5.9, 0, side * 3.55],
        size: [2.2, 3.3],
        tex: textures.espolio,
        name: `Espólio (${ownerLabel})`,
        // Baralho oculto — sem painel
      })
    })

    return list
    // beginFlyToSlot / setFlying estáveis o bastante via closure do render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textures, handlers, dragging, dragCard, match, dragHandIndex, flying])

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
  const orbEmissive = nightBoard ? 4.8 : 1.8
  const orbColor = nightBoard ? PALETTE.orbNight : PALETTE.orbDay
  const orbGlow = nightBoard ? PALETTE.orbNightGlow : PALETTE.orbDayGlow

  return (
    <>
      {/* Luzes sempre ativas (fora do Suspense do landscape) — evita tabuleiro preto */}
      <ambientLight intensity={nightBoard ? 0.5 : 0.9} color={nightBoard ? '#203048' : '#eef6ff'} />
      <hemisphereLight
        args={[
          nightBoard ? '#243a60' : '#8ec4f0',
          nightBoard ? '#0c1810' : '#3d6b3a',
          nightBoard ? 0.35 : 0.7,
        ]}
      />
      <directionalLight
        position={nightBoard ? [3, 12, -5] : [14, 24, 9]}
        intensity={nightBoard ? 0.7 : 1.4}
        color={nightBoard ? '#9ab0d0' : '#fff6e6'}
      />
      {nightBoard && (
        <>
          <spotLight
            position={[0, 11, 0]}
            angle={1.05}
            penumbra={0.75}
            intensity={95}
            distance={55}
            decay={1.1}
            color={PALETTE.nightFill}
            castShadow={false}
          >
            <object3D attach="target" position={[0, 1.7, 0]} />
          </spotLight>
          <pointLight
            position={[0, 8, 0]}
            intensity={14}
            distance={40}
            decay={1.2}
            color={PALETTE.orbNight}
          />
        </>
      )}

      {/* Landscape não suspende mais (texturas async) — luzes acima já iluminam o tabuleiro */}
      <LandscapeTerrain phase={phase} fieldVisual={fieldVisual} />

      {/* Tabuleiro flutuando sobre o campo */}
      <group position={[0, 1.35, 0]}>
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
            <meshStandardMaterial color={PALETTE.boardFrame} metalness={0.85} roughness={0.25} />
          </mesh>
        ))}

        <mesh position={[0, 0.32, 0]}>
          <boxGeometry args={[boardW - 0.6, 0.08, 0.16]} />
          <meshStandardMaterial
            color={PALETTE.boardDivider}
            emissive={orbGlow}
            emissiveIntensity={nightBoard ? 2.4 : 1.2}
          />
        </mesh>

        {corners.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.95, 1.15, 1.0, 24]} />
              <meshStandardMaterial color={PALETTE.boardFrame} metalness={0.85} roughness={0.25} />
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

        {match && (
          <Suspense fallback={null}>
            {([-1, 1] as const).map((side) => {
              const owner = side === 1 ? ('p1' as const) : ('p2' as const)
              const ownerLabel = side === 1 ? 'Você' : 'CPU'
              const p = owner === 'p1' ? match.p1 : match.p2
              return (
                <group key={`stacks-${side}`}>
                  <CardStack3D cards={p.deck} position={[5.9, 0.35, side * 3.55]} faceDown />
                  <CardStack3D
                    cards={p.reliquary}
                    position={[-5.9, 0.35, side * 3.55]}
                    faceDown
                    onClick={() =>
                      handlers.onOpenZone({
                        owner,
                        kind: 'reliquary',
                        title: `Relicário · ${ownerLabel}`,
                        cards: p.reliquary,
                        faceDown: false,
                      })
                    }
                  />
                  <CardStack3D
                    cards={p.spellStack ?? []}
                    position={[0, 0.35, side * 4.65]}
                    faceDown={false}
                    onClick={() =>
                      handlers.onOpenZone({
                        owner,
                        kind: 'spell',
                        title: `Feitiço F · ${ownerLabel}`,
                        cards: p.spellStack ?? [],
                        faceDown: false,
                      })
                    }
                  />
                </group>
              )
            })}
          </Suspense>
        )}

        {match && (
          <Suspense fallback={null}>
            <ZoneFlightLayer
              flights={match.visualFlights ?? []}
              localFlights={localFlights}
              handCountHint={match.p1.hand.length + localFlights.length}
              onAckEngine={handlers.onAckFlight}
              onAckLocal={onAckLocalFlight}
            />
          </Suspense>
        )}

        <CosmicHourglass
          turnFlipSerial={match?.turnFlipSerial ?? 0}
          phase={match?.phase ?? 'mulligan'}
          position={[boardW / 2 + 2.2, 1.85, 0]}
        />

        {match && (
          <Suspense fallback={null}>
            <Hand3D
              cards={match.p1.hand}
              interactive={
                match.active === 'p1' &&
                (match.phase === 'main' ||
                  match.phase === 'mulligan' ||
                  match.phase === 'response' ||
                  match.phase === 'discard')
              }
              canDrag={
                match.active === 'p1' && (match.phase === 'main' || match.phase === 'response')
              }
              selectedIndex={match.selectedHandIndex}
              mulliganSelected={match.mulliganSelected}
              dragIndex={dragHandIndex}
              flying={flying}
              hiddenInstanceIds={localFlights.map((f) => f.card.instanceId)}
              dragLocal={dragLocal}
              setDragLocal={setDragLocal}
              onHoverCard={onHoverCard}
              onSelect={(i) => handlers.onSelectHand(i)}
              onDoublePlay={(i) => {
                if (match.phase === 'main' && match.active === 'p1') {
                  handlers.onDoublePlayHand(i)
                }
              }}
              onDragStart={(i) => {
                if (match.active !== 'p1') return
                if (match.phase !== 'main' && match.phase !== 'response') return
                setDragHandIndex(i)
                handlers.onSelectHand(i)
              }}
              onDragEnd={(local) => {
                if (tryDropAt(local)) return true
                setDragHandIndex(null)
                setDragLocal(null)
                return false
              }}
              onFlyArrive={() => {
                setFlying((job) => {
                  if (job) {
                    const commit = job
                    window.setTimeout(() => {
                      if (commit.zone === 'creature') {
                        handlers.onEmptyCreatureSlot('p1', commit.slot, commit.handIndex)
                      } else if (commit.zone === 'support') {
                        handlers.onEmptySupportSlot('p1', commit.slot, commit.handIndex)
                      } else {
                        handlers.onEmptySpellSlot('p1', commit.handIndex)
                      }
                    }, 0)
                  }
                  return null
                })
              }}
            />
          </Suspense>
        )}
      </group>
    </>
  )
}

const buttonStyle: CSSProperties = {
  background: 'rgba(36, 28, 22, 0.9)',
  border: `1px solid ${PALETTE.boardFrame}`,
  color: PALETTE.accentGold,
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
  setDragHandIndex?: (i: number | null) => void
  onHoverCard?: (card: CardInstance | null) => void
  localFlights?: LocalZoneFlight[]
  onAckLocalFlight?: (id: string) => void
}

export default function CelestialBoard3D({
  match,
  handlers,
  dragHandIndex = null,
  setDragHandIndex = () => {},
  onHoverCard,
  localFlights = [],
  onAckLocalFlight = () => {},
}: Props) {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null)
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
    <div style={{ width: '100%', height: '100%', background: PALETTE.appBg, position: 'relative' }}>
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
      </div>

      {match && <PhaseStepper match={match} />}

      {hoveredZone && (
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(36, 28, 22, 0.92)',
            border: `1px solid ${PALETTE.accentGold}`,
            color: PALETTE.text,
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
        camera={{ position: [0, 6.4, 18.5], fov: 48 }}
        dpr={[1, 2]}
        style={{ width: '100%', height: '100%', display: 'block', background: '#6eb6ef' }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ scene, gl }) => {
          scene.background = new THREE.Color('#6eb6ef')
          gl.setClearColor('#6eb6ef', 1)
        }}
      >
        <BoardScene
          match={match}
          handlers={handlers}
          dragHandIndex={dragHandIndex}
          setDragHandIndex={setDragHandIndex}
          onHoverSlot={setHoveredZone}
          onHoverCard={(c) => onHoverCard?.(c)}
          localFlights={localFlights}
          onAckLocalFlight={onAckLocalFlight}
        />
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.08}
          enabled={dragHandIndex == null}
          enablePan={false}
          target={[0, 1.9, 1.2]}
          minPolarAngle={0.55}
          maxPolarAngle={Math.PI / 2 - 0.04}
          minDistance={9}
          maxDistance={34}
        />
      </Canvas>
    </div>
  )
}
