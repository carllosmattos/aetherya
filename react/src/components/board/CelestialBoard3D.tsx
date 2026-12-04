import { useMemo, useRef, useState, type CSSProperties } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'

/** Gerador de textura procedural do tampo cósmico */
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

/** Gerador de textura procedural para cada tipo de slot */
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
  onSelect?: (name: string) => void
}

function CardSlot({ position, size, texture, name, onHover, onSelect }: CardSlotProps) {
  const [hovered, setHovered] = useState(false)

  return (
    <mesh
      position={[position[0], hovered ? 0.44 : 0.33, position[2]]}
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
        onSelect?.(name)
      }}
    >
      <boxGeometry args={[size[0], 0.08, size[1]]} />
      <meshStandardMaterial
        map={texture}
        roughness={0.3}
        metalness={0.4}
        emissive={hovered ? '#00e5ff' : '#000000'}
        emissiveIntensity={hovered ? 0.35 : 0}
      />
    </mesh>
  )
}

function CosmicHourglass({ flipped }: { flipped: boolean }) {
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
    <group ref={groupRef} position={[0, 1.85, 0]}>
      <pointLight ref={lightRef} color="#00e5ff" distance={14} intensity={6} />

      <mesh position={[0, 0.58, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.85, 1.15, 24, 1, true]} />
        <meshPhysicalMaterial
          color="#aaf5ff"
          transparent
          opacity={0.42}
          roughness={0.1}
          transmission={0.8}
        />
      </mesh>

      <mesh position={[0, -0.58, 0]}>
        <coneGeometry args={[0.85, 1.15, 24, 1, true]} />
        <meshPhysicalMaterial
          color="#aaf5ff"
          transparent
          opacity={0.42}
          roughness={0.1}
          transmission={0.8}
        />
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

type BoardSceneProps = {
  flipped: boolean
  onHoverSlot: (name: string | null) => void
  onSelectSlot?: (name: string) => void
}

function BoardScene({ flipped, onHoverSlot, onSelectSlot }: BoardSceneProps) {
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

  /**
   * Layout Aetheria (espelhado):
   * - 3 criaturas na frente (perto do centro)
   * - 2 suporte/artefatos atrás
   * - Relicário + Espólio nas laterais
   */
  const slots = useMemo(() => {
    const list: {
      id: string
      pos: [number, number, number]
      size: [number, number]
      tex: THREE.Texture
      name: string
    }[] = []

    ;([-1, 1] as const).forEach((side) => {
      const owner = side === 1 ? 'Você' : 'CPU'

      // Criaturas (frente / perto do centro) — 3 slots
      ;[-2.6, 0, 2.6].forEach((x, idx) => {
        list.push({
          id: `creature-${side}-${idx}`,
          pos: [x, 0, side * 2.2],
          size: [2.1, 2.1],
          tex: textures.standard,
          name: `Criatura C${idx + 1} (${owner})`,
        })
      })

      // Artefatos / suporte (atrás) — 2 slots
      ;[-1.35, 1.35].forEach((x, idx) => {
        list.push({
          id: `support-${side}-${idx}`,
          pos: [x, 0, side * 4.65],
          size: [2.1, 2.1],
          tex: textures.standard,
          name: `Artefato A${idx + 1} (${owner})`,
        })
      })

      list.push({
        id: `relicario-${side}`,
        pos: [-5.9, 0, side * 3.55],
        size: [2.2, 3.3],
        tex: textures.relicario,
        name: `Relicário (${owner})`,
      })

      list.push({
        id: `espolio-${side}`,
        pos: [5.9, 0, side * 3.55],
        size: [2.2, 3.3],
        tex: textures.espolio,
        name: `Espólio (${owner})`,
      })
    })

    return list
  }, [textures])

  return (
    <>
      <fogExp2 attach="fog" args={['#040711', 0.015]} />
      <ambientLight intensity={1.4} color="#283c63" />
      <directionalLight position={[10, 20, 12]} intensity={2.2} color="#ffe6b3" />
      <Stars radius={80} depth={40} count={2000} factor={3} fade />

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
        <meshStandardMaterial color="#00e5ff" emissive="#00b8d4" emissiveIntensity={2.2} />
      </mesh>

      {corners.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.95, 1.15, 1.0, 24]} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <sphereGeometry args={[0.55, 24, 24]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00b8d4" emissiveIntensity={2.2} />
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
          onHover={onHoverSlot}
          onSelect={onSelectSlot}
        />
      ))}

      <CosmicHourglass flipped={flipped} />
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

export default function CelestialBoard3D() {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [selectedZone, setSelectedZone] = useState<string | null>(null)
  // OrbitControls instance from drei (imperative camera presets)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null)

  const setCameraPreset = (preset: 'overview' | 'player' | 'top' | 'hourglass') => {
    const controls = controlsRef.current
    if (!controls) return
    const cam = controls.object as THREE.PerspectiveCamera
    controls.target.set(0, 0.5, 0)

    if (preset === 'overview') cam.position.set(0, 15, 17)
    if (preset === 'player') cam.position.set(0, 10, 14)
    if (preset === 'top') cam.position.set(0, 22, 0.01)
    if (preset === 'hourglass') {
      controls.target.set(0, 1.85, 0)
      cam.position.set(0, 3.2, 5.5)
    }
    controls.update()
  }

  return (
    <div style={{ width: '100%', height: '100%', background: '#040711', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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

      {(hoveredZone || selectedZone) && (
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
            textAlign: 'center',
          }}
        >
          {hoveredZone ?? selectedZone}
          {selectedZone && hoveredZone !== selectedZone ? (
            <div style={{ opacity: 0.7, fontSize: 12, marginTop: 2 }}>Selecionado: {selectedZone}</div>
          ) : null}
        </div>
      )}

      <Canvas camera={{ position: [0, 15, 17], fov: 45 }} dpr={[1, 2]}>
        <BoardScene
          flipped={flipped}
          onHoverSlot={setHoveredZone}
          onSelectSlot={(zoneName) => {
            setSelectedZone(zoneName)
            console.log('Slot selecionado:', zoneName)
          }}
        />
        <OrbitControls
          ref={controlsRef}
          enableDamping
          maxPolarAngle={Math.PI / 2 - 0.05}
          minDistance={5}
          maxDistance={35}
        />
      </Canvas>
    </div>
  )
}
