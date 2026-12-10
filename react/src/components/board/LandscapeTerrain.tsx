import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Sky, Stars } from '@react-three/drei'
import { DATA_PATHS, type TemporalPhase } from '../../game/constants'
import type { FieldSegmentKind } from '../../game/temporalCalendar'

function useImageTexture(url: string) {
  const [map, setMap] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    let alive = true
    const loader = new THREE.TextureLoader()
    loader.load(
      url,
      (tex) => {
        if (!alive) {
          tex.dispose()
          return
        }
        tex.colorSpace = THREE.SRGBColorSpace
        tex.needsUpdate = true
        setMap(tex)
      },
      undefined,
      () => {
        if (alive) setMap(null)
      },
    )
    return () => {
      alive = false
    }
  }, [url])
  return map
}

type Atmosphere = {
  skyTop: string
  skyHorizon: string
  fog: string
  fogNear: number
  fogFar: number
  ambient: string
  ambientIntensity: number
  sun: string
  sunIntensity: number
  sunPos: [number, number, number]
  grass: string
  hill: string
  cloudOpacity: number
  skyInclination: number
  skyAzimuth: number
}

const ATMOSPHERES: Record<'Manhã' | 'Tarde' | 'Noite', Atmosphere> = {
  Manhã: {
    skyTop: '#1a74d4',
    skyHorizon: '#9fd0f5',
    fog: '#c8e4f8',
    fogNear: 90,
    fogFar: 280,
    ambient: '#fff8ec',
    ambientIntensity: 1.6,
    sun: '#fff2c4',
    sunIntensity: 2.7,
    sunPos: [40, 55, 20],
    grass: '#8fbc5c',
    hill: '#6fa04a',
    cloudOpacity: 0.9,
    skyInclination: 0.52,
    skyAzimuth: 0.22,
  },
  Tarde: {
    skyTop: '#3a86d0',
    skyHorizon: '#ffc090',
    fog: '#ffd7b0',
    fogNear: 95,
    fogFar: 290,
    ambient: '#ffe6cc',
    ambientIntensity: 1.5,
    sun: '#ffb060',
    sunIntensity: 2.45,
    sunPos: [-42, 22, 18],
    grass: '#8fbc5c',
    hill: '#74a450',
    cloudOpacity: 0.88,
    skyInclination: 0.28,
    skyAzimuth: 0.82,
  },
  Noite: {
    skyTop: '#050814',
    skyHorizon: '#121c33',
    fog: '#0a1020',
    fogNear: 28,
    fogFar: 150,
    ambient: '#1a2848',
    ambientIntensity: 0.55,
    sun: '#a8c4ff',
    sunIntensity: 0.28,
    sunPos: [-10, 22, -12],
    grass: '#1b2e1c',
    hill: '#1a2c1e',
    cloudOpacity: 0.04,
    skyInclination: 0.0,
    skyAzimuth: 0.5,
  },
}

function lerpColor(from: string, to: string, t: number): string {
  const a = new THREE.Color(from)
  a.lerp(new THREE.Color(to), t)
  return `#${a.getHexString()}`
}

function lerpAtmosphere(a: Atmosphere, b: Atmosphere, t: number): Atmosphere {
  return {
    skyTop: lerpColor(a.skyTop, b.skyTop, t),
    skyHorizon: lerpColor(a.skyHorizon, b.skyHorizon, t),
    fog: lerpColor(a.fog, b.fog, t),
    fogNear: a.fogNear + (b.fogNear - a.fogNear) * t,
    fogFar: a.fogFar + (b.fogFar - a.fogFar) * t,
    ambient: lerpColor(a.ambient, b.ambient, t),
    ambientIntensity: a.ambientIntensity + (b.ambientIntensity - a.ambientIntensity) * t,
    sun: lerpColor(a.sun, b.sun, t),
    sunIntensity: a.sunIntensity + (b.sunIntensity - a.sunIntensity) * t,
    sunPos: [
      a.sunPos[0] + (b.sunPos[0] - a.sunPos[0]) * t,
      a.sunPos[1] + (b.sunPos[1] - a.sunPos[1]) * t,
      a.sunPos[2] + (b.sunPos[2] - a.sunPos[2]) * t,
    ],
    grass: lerpColor(a.grass, b.grass, t),
    hill: lerpColor(a.hill, b.hill, t),
    cloudOpacity: a.cloudOpacity + (b.cloudOpacity - a.cloudOpacity) * t,
    skyInclination: a.skyInclination + (b.skyInclination - a.skyInclination) * t,
    skyAzimuth: a.skyAzimuth + (b.skyAzimuth - a.skyAzimuth) * t,
  }
}

/** Atmosfera alvo: lunar = noite; solar = 70% noite; resto = fase base. */
function atmosphereFor(
  phase: TemporalPhase | undefined,
  fieldVisual: FieldSegmentKind | undefined,
): Atmosphere {
  if (fieldVisual === 'EclipseLunar') return ATMOSPHERES.Noite
  if (fieldVisual === 'EclipseSolar') {
    return lerpAtmosphere(ATMOSPHERES.Manhã, ATMOSPHERES.Noite, 0.7)
  }
  if (!phase || phase === 'Eclipse' || phase === 'Noite') return ATMOSPHERES.Noite
  return ATMOSPHERES[phase]
}

function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function smoothNoise(x: number, z: number) {
  const x0 = Math.floor(x)
  const z0 = Math.floor(z)
  const fx = x - x0
  const fz = z - z0
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)
  const a = hash2(x0, z0)
  const b = hash2(x0 + 1, z0)
  const c = hash2(x0, z0 + 1)
  const d = hash2(x0 + 1, z0 + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

function fbm(x: number, z: number) {
  let v = 0
  let a = 0.55
  let f = 1
  for (let i = 0; i < 4; i++) {
    v += a * smoothNoise(x * f, z * f)
    f *= 2.05
    a *= 0.5
  }
  return v
}

function heightAt(x: number, z: number) {
  const dist = Math.sqrt(x * x + z * z)
  // Colinas mais baixas para o céu azul aparecer acima do horizonte
  const bowl = Math.max(0, (dist - 18) / 70)
  const h = fbm(x * 0.028, z * 0.028) * (1.6 + bowl * 3.2) + bowl * bowl * 1.4
  return -2.4 + h
}

function buildTerrainRing(
  inner: number,
  outer: number,
  radialSegs: number,
  ringSegs: number,
): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let iz = 0; iz <= ringSegs; iz++) {
    const tz = iz / ringSegs
    const z = -outer + tz * (outer * 2)
    for (let ix = 0; ix <= radialSegs; ix++) {
      const tx = ix / radialSegs
      const x = -outer + tx * (outer * 2)
      const d = Math.sqrt(x * x + z * z)
      let y = heightAt(x, z)
      if (d < inner) {
        const t = d / Math.max(0.001, inner)
        y = THREE.MathUtils.lerp(-2.4, y, t * t)
      }
      positions.push(x, y, z)
      // UV mais aberto = lâminas de grama legíveis de perto
      uvs.push(x * 0.12, z * 0.12)
      normals.push(0, 1, 0)
    }
  }

  const stride = radialSegs + 1
  for (let iz = 0; iz < ringSegs; iz++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iz * stride + ix
      const b = a + 1
      const c = a + stride
      const d = c + 1
      const x = -outer + (ix / radialSegs) * (outer * 2)
      const z = -outer + (iz / ringSegs) * (outer * 2)
      const d0 = Math.sqrt(x * x + z * z)
      if (d0 < inner * 0.35) continue
      indices.push(a, c, b, b, c, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function useGrassTextures() {
  const grassMap = useImageTexture(DATA_PATHS.grass)

  return useMemo(() => {
    if (grassMap) {
      grassMap.wrapS = grassMap.wrapT = THREE.RepeatWrapping
      grassMap.repeat.set(28, 28)
      grassMap.anisotropy = 16
      grassMap.colorSpace = THREE.SRGBColorSpace
      grassMap.needsUpdate = true
    }

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = 256
    bumpCanvas.height = 256
    const bctx = bumpCanvas.getContext('2d')!
    bctx.fillStyle = '#808080'
    bctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 7000; i++) {
      const v = 85 + Math.floor(Math.random() * 90)
      bctx.fillStyle = `rgb(${v},${v},${v})`
      bctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 2 + Math.random() * 3)
    }
    const bump = new THREE.CanvasTexture(bumpCanvas)
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping
    bump.repeat.set(28, 28)

    return { map: grassMap, bump }
  }, [grassMap])
}

type CloudSpec = {
  pos: [number, number, number]
  scale: [number, number]
  speed: number
  phase: number
  rot: number
}

function CloudField({ opacityRef }: { opacityRef: MutableRefObject<number> }) {
  const group = useRef<THREE.Group>(null)
  const cloudMap = useImageTexture(DATA_PATHS.clouds)

  // Anel no céu em volta do tabuleiro — visível em qualquer ângulo de câmera
  const clouds = useMemo<CloudSpec[]>(() => {
    const specs: CloudSpec[] = []
    const count = 14
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.15
      const radius = 78 + (i % 3) * 18
      const y = 22 + (i % 4) * 5
      specs.push({
        pos: [Math.cos(a) * radius, y, Math.sin(a) * radius],
        scale: [38 + (i % 3) * 14, 16 + (i % 2) * 6],
        speed: 0.35 + (i % 5) * 0.12,
        phase: i * 0.7,
        rot: a + Math.PI / 2,
      })
    }
    return specs
  }, [])

  const material = useMemo(() => {
    if (!cloudMap) return null
    cloudMap.colorSpace = THREE.SRGBColorSpace
    cloudMap.needsUpdate = true
    // Preto = transparente (sem checkerboard); branco = nuvem
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {
        map: { value: cloudMap },
        uOpacity: { value: 1 },
        uTint: { value: new THREE.Color('#ffffff') },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D map;
        uniform float uOpacity;
        uniform vec3 uTint;
        varying vec2 vUv;
        void main() {
          vec4 tex = texture2D(map, vUv);
          float lum = max(tex.r, max(tex.g, tex.b));
          // descarta fundo preto / checker escuro
          float alpha = smoothstep(0.08, 0.42, lum) * uOpacity;
          if (alpha < 0.03) discard;
          vec3 col = mix(uTint, tex.rgb, 0.55) + vec3(0.35);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  }, [cloudMap])

  useFrame((state) => {
    if (!material) return
    const t = state.clock.elapsedTime
    const op = opacityRef.current
    material.uniforms.uOpacity.value = Math.max(0, Math.min(1, op))
    if (group.current) group.current.visible = op > 0.03
    if (!group.current) return
    group.current.children.forEach((child, i) => {
      const spec = clouds[i]
      if (!spec) return
      const drift = Math.sin(t * 0.03 + spec.phase) * 4 + t * spec.speed * 0.08
      const a = Math.atan2(spec.pos[2], spec.pos[0]) + drift * 0.008
      const radius = Math.hypot(spec.pos[0], spec.pos[2])
      child.position.x = Math.cos(a) * radius
      child.position.z = Math.sin(a) * radius
      child.position.y = spec.pos[1] + Math.sin(t * 0.08 + spec.phase) * 1.1
      // plano de frente pro centro do tabuleiro
      child.lookAt(0, child.position.y * 0.35, 0)
    })
  })

  if (!material) return null

  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <mesh key={i} position={c.pos} material={material} renderOrder={-1}>
          <planeGeometry args={c.scale} />
        </mesh>
      ))}
    </group>
  )
}

function SceneBackdrop({ colorRef }: { colorRef: MutableRefObject<string> }) {
  const { scene } = useThree()
  const tmp = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    scene.background = tmp.set(colorRef.current)
  })
  return null
}

type Props = {
  phase?: TemporalPhase
  fieldVisual?: FieldSegmentKind
}

export function LandscapeTerrain({ phase, fieldVisual }: Props) {
  const target = atmosphereFor(phase, fieldVisual)
  const { map: grassMap, bump } = useGrassTextures()

  const nearGeo = useMemo(() => buildTerrainRing(0, 55, 72, 72), [])
  const midGeo = useMemo(() => buildTerrainRing(50, 110, 40, 40), [])
  const farGeo = useMemo(() => buildTerrainRing(100, 190, 22, 22), [])

  const sunRef = useRef<THREE.DirectionalLight>(null)
  const fogRef = useRef<THREE.Fog>(null)
  const nearMat = useRef<THREE.MeshStandardMaterial>(null)
  const midMat = useRef<THREE.MeshStandardMaterial>(null)
  const farMat = useRef<THREE.MeshStandardMaterial>(null)
  const cloudOpacity = useRef(target.cloudOpacity)
  const bgColor = useRef(target.skyHorizon)

  const live = useRef({
    fog: target.fog,
    ambient: target.ambient,
    sun: target.sun,
    grass: target.grass,
    hill: target.hill,
    ambientIntensity: target.ambientIntensity,
    sunIntensity: target.sunIntensity,
    fogNear: target.fogNear,
    fogFar: target.fogFar,
    sunPos: [...target.sunPos] as [number, number, number],
    cloudOpacity: target.cloudOpacity,
    skyHorizon: target.skyHorizon,
  })

  useFrame((_, dt) => {
    const t = 1 - Math.exp(-dt * 1.6)
    const c = live.current
    c.fog = lerpColor(c.fog, target.fog, t)
    c.ambient = lerpColor(c.ambient, target.ambient, t)
    c.sun = lerpColor(c.sun, target.sun, t)
    c.grass = lerpColor(c.grass, target.grass, t)
    c.hill = lerpColor(c.hill, target.hill, t)
    c.skyHorizon = lerpColor(c.skyHorizon, target.skyHorizon, t)
    c.ambientIntensity += (target.ambientIntensity - c.ambientIntensity) * t
    c.sunIntensity += (target.sunIntensity - c.sunIntensity) * t
    c.fogNear += (target.fogNear - c.fogNear) * t
    c.fogFar += (target.fogFar - c.fogFar) * t
    c.sunPos[0] += (target.sunPos[0] - c.sunPos[0]) * t
    c.sunPos[1] += (target.sunPos[1] - c.sunPos[1]) * t
    c.sunPos[2] += (target.sunPos[2] - c.sunPos[2]) * t
    c.cloudOpacity += (target.cloudOpacity - c.cloudOpacity) * t
    cloudOpacity.current = c.cloudOpacity
    bgColor.current = c.skyHorizon

    if (fogRef.current) {
      fogRef.current.color.set(c.fog)
      fogRef.current.near = c.fogNear
      fogRef.current.far = c.fogFar
    }
    if (sunRef.current) {
      sunRef.current.color.set(c.sun)
      sunRef.current.intensity = c.sunIntensity * 0.85
      sunRef.current.position.set(...c.sunPos)
    }
    nearMat.current?.color.set(c.grass)
    midMat.current?.color.set(c.hill)
    farMat.current?.color.set(c.hill)
  })

  const night =
    fieldVisual === 'EclipseLunar' ||
    fieldVisual === 'Noite' ||
    phase === 'Noite' ||
    phase === 'Eclipse'
  const solarEclipse = fieldVisual === 'EclipseSolar'

  return (
    <group>
      <SceneBackdrop colorRef={bgColor} />
      {!night && !solarEclipse && (
        <Sky
          distance={120}
          sunPosition={target.sunPos}
          inclination={target.skyInclination}
          azimuth={target.skyAzimuth}
          mieCoefficient={0.004}
          mieDirectionalG={0.7}
          rayleigh={2.4}
          turbidity={2.8}
        />
      )}
      {/* Névoa mais curta: horizonte some, céu perto permanece legível */}
      <fog ref={fogRef} attach="fog" args={[target.fog, target.fogNear, target.fogFar]} />

      {/* Luzes principais ficam no BoardScene (fora do Suspense). Aqui só reforço solar/céu. */}
      <directionalLight
        ref={sunRef}
        position={target.sunPos}
        intensity={target.sunIntensity * 0.85}
        color={target.sun}
      />
      {night && <Stars radius={120} depth={60} count={2500} factor={3.4} fade speed={0.35} />}

      <CloudField opacityRef={cloudOpacity} />

      <mesh geometry={nearGeo} receiveShadow>
        <meshStandardMaterial
          ref={nearMat}
          map={grassMap}
          bumpMap={bump}
          bumpScale={0.65}
          color={target.grass}
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      <mesh geometry={midGeo}>
        <meshStandardMaterial
          ref={midMat}
          map={grassMap}
          bumpMap={bump}
          bumpScale={0.3}
          color={target.hill}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      <mesh geometry={farGeo}>
        <meshStandardMaterial
          ref={farMat}
          map={grassMap}
          color={target.hill}
          roughness={1}
          metalness={0}
        />
      </mesh>
    </group>
  )
}
