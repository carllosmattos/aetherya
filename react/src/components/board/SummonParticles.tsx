import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

type Burst = {
  id: string
  position: [number, number, number]
  born: number
}

type Props = {
  bursts: Burst[]
}

const COUNT = 48

export function SummonParticles({ bursts }: Props) {
  return (
    <>
      {bursts.map((b) => (
        <BurstCloud key={b.id} position={b.position} born={b.born} />
      ))}
    </>
  )
}

function BurstCloud({
  position,
  born,
}: {
  position: [number, number, number]
  born: number
}) {
  const points = useRef<THREE.Points>(null)
  const offsets = useMemo(() => {
    const arr = new Float32Array(COUNT * 3)
    const vel = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.2
      arr[i * 3 + 1] = Math.random() * 0.1
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.2
      vel[i * 3] = (Math.random() - 0.5) * 1.8
      vel[i * 3 + 1] = 1.2 + Math.random() * 2.4
      vel[i * 3 + 2] = (Math.random() - 0.5) * 1.8
    }
    return { arr, vel }
  }, [])

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(offsets.arr.slice(), 3))
    return g
  }, [offsets])

  useFrame(() => {
    const age = (performance.now() - born) / 1000
    if (!points.current || age > 1.4) {
      if (points.current) points.current.visible = age <= 1.4
      return
    }
    const pos = points.current.geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < COUNT; i++) {
      pos.setXYZ(
        i,
        offsets.arr[i * 3] + offsets.vel[i * 3] * age,
        offsets.arr[i * 3 + 1] + offsets.vel[i * 3 + 1] * age - 0.9 * age * age,
        offsets.arr[i * 3 + 2] + offsets.vel[i * 3 + 2] * age,
      )
    }
    pos.needsUpdate = true
    const mat = points.current.material as THREE.PointsMaterial
    mat.opacity = Math.max(0, 1 - age / 1.35)
    mat.size = 0.12 + (1 - age) * 0.1
  })

  return (
    <points ref={points} position={position} geometry={geo}>
      <pointsMaterial
        color="#e0c070"
        size={0.18}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}

export type { Burst }
