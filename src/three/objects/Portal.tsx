import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState } from '../../lib/store'
import { AHEAD, fly, GREEN, type Key, newFlight, pace, STAGE } from '../journey'
import { METAL } from '../materials'

// Contact: where the flight ends. A set of rings that turn like a gyroscope on the way in and
// come to rest around the headline.
const KEYS: Key[] = [
  { at: 6.3, position: [0, 0.1, AHEAD], narrow: [0, 0.1, AHEAD], scale: 1, state: 1 },
  { at: STAGE.contact, position: [0, 0.05, -2.2], narrow: [0, 0.1, -1.5], scale: 1, state: 0 },
]

// The inner ring has to clear the headline, which is nearly as wide as the screen is tall.
const RINGS = [
  { radius: 3.5, tube: 0.055, tilt: 0.1, rate: 0.21 },
  { radius: 3.95, tube: 0.03, tilt: 0.3, rate: -0.16 },
  { radius: 4.5, tube: 0.018, tilt: 0.5, rate: 0.12 },
]
const TRACK = 3.66

export function Portal() {
  const group = useRef<THREE.Group>(null!)
  const rings = useRef<THREE.Mesh[]>([])
  const track = useRef<THREE.Group>(null!)
  const flightRef = useRef(newFlight())
  const glow = useMemo(() => new THREE.Color(GREEN).multiplyScalar(1.6), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const g = group.current
    const loose = fly(g, KEYS, flightRef.current, state, dt) + pace.speed * 0.2
    const time = state.clock.elapsedTime

    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.08, 3, dt)
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointerState.x * 0.1, 3, dt)

    rings.current.forEach((ring, i) => {
      const swing = RINGS[i].tilt * (1 + loose * 5)
      ring.rotation.x = Math.sin(time * RINGS[i].rate + i * 1.7) * swing
      ring.rotation.y = Math.cos(time * RINGS[i].rate * 0.8 + i * 2.3) * swing
    })
    track.current.rotation.x = rings.current[0].rotation.x
    track.current.rotation.y = rings.current[0].rotation.y
    track.current.rotation.z -= dt * 0.12
  })

  return (
    <group ref={group} position={KEYS[0].position}>
      {RINGS.map((ring, i) => (
        <mesh
          key={ring.radius}
          ref={(mesh) => {
            if (mesh) rings.current[i] = mesh
          }}
        >
          <torusGeometry args={[ring.radius, ring.tube, 20, 240]} />
          <meshPhysicalMaterial {...METAL} />
        </mesh>
      ))}

      {/* A lit track just outside the inner ring, with one light running round it. */}
      <group ref={track}>
        <mesh>
          <torusGeometry args={[TRACK, 0.006, 8, 240]} />
          <meshBasicMaterial color={GREEN} transparent opacity={0.5} />
        </mesh>
        <mesh position={[TRACK, 0, 0]}>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshBasicMaterial color={glow} />
        </mesh>
      </group>
    </group>
  )
}
