import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState } from '../../lib/store'
import { formAt, GREEN, type Keys, pace, solidAt, stateAt, STAGE } from '../journey'
import { METAL } from '../materials'
import { Swarm } from '../parts/Swarm'
import { StudioLight } from '../studio'

// What the vault holds: a set of rings that turn like a gyroscope, and come to rest around the
// headline when the camera faces them.
const LOOSE: Keys = [
  [STAGE.about, 1],
  [STAGE.contact, 0],
]

// The inner ring has to clear the headline, which is nearly as wide as the screen is tall.
const RINGS = [
  { radius: 3.5, tube: 0.055, tilt: 0.1, rate: 0.21 },
  { radius: 3.95, tube: 0.03, tilt: 0.3, rate: -0.16 },
  { radius: 4.5, tube: 0.018, tilt: 0.5, rate: 0.12 },
]
const TRACK = 3.66

/** The marks of a dial just outside the track: one every two degrees, a longer one every tenth. */
const DIAL = { marks: 180, from: 3.7, short: 0.045, long: 0.12, width: 0.007 }
/** Blocks that grip the middle ring, and beads strung on the outer one. */
const CLAMPS = 6
const BEADS = 3

/** A random point on one of the rings, for the particles to gather on. */
function onRings(random: () => number, out: THREE.Vector3) {
  const ring = RINGS[Math.floor(random() * RINGS.length)]
  const angle = random() * Math.PI * 2
  out.set(Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, (random() - 0.5) * 0.3)
}

export function Portal() {
  const group = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const rings = useRef<THREE.Mesh[]>([])
  const track = useRef<THREE.Group>(null!)
  const dial = useRef<THREE.InstancedMesh>(null!)
  const studio = use(StudioLight)
  const glow = useMemo(() => new THREE.Color(GREEN).multiplyScalar(1.6), [])

  useEffect(() => {
    const matrix = new THREE.Matrix4()
    const position = new THREE.Vector3()
    const turn = new THREE.Quaternion()
    const size = new THREE.Vector3()
    const axis = new THREE.Vector3(0, 0, 1)
    for (let i = 0; i < DIAL.marks; i++) {
      const angle = (i / DIAL.marks) * Math.PI * 2
      const length = i % 10 === 0 ? DIAL.long : DIAL.short
      const radius = DIAL.from + length / 2
      position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
      dial.current.setMatrixAt(i, matrix.compose(position, turn.setFromAxisAngle(axis, angle), size.set(length, DIAL.width, 1)))
    }
    dial.current.instanceMatrix.needsUpdate = true
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const g = group.current
    const loose = stateAt(LOOSE) + pace.speed * 0.2
    const time = state.clock.elapsedTime
    body.current.scale.setScalar(Math.max(0.001, solidAt(formAt(g, state))))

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
    <group ref={group}>
      <Swarm sample={onRings} count={900} color={GREEN} seed={53} />
      <group ref={body} scale={0.001}>
      {RINGS.map((ring, i) => (
        <mesh
          key={ring.radius}
          ref={(mesh) => {
            if (mesh) rings.current[i] = mesh
          }}
        >
          <torusGeometry args={[ring.radius, ring.tube, 20, 240]} />
          <meshPhysicalMaterial {...METAL} />
          {i === 1 &&
            Array.from({ length: CLAMPS }, (_, n) => {
              const angle = ((n + 0.5) / CLAMPS) * Math.PI * 2
              return (
                <mesh
                  key={n}
                  position={[Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, 0]}
                  rotation={[0, 0, angle]}
                >
                  <boxGeometry args={[0.1, 0.24, 0.1]} />
                  <meshPhysicalMaterial {...METAL} color="#4a514d" envMap={studio} envMapIntensity={0.6} />
                </mesh>
              )
            })}
          {i === 2 &&
            Array.from({ length: BEADS }, (_, n) => {
              const angle = (n / BEADS) * Math.PI * 2 + 0.7
              return (
                <mesh key={n} position={[Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, 0]}>
                  <sphereGeometry args={[0.05, 20, 16]} />
                  <meshPhysicalMaterial {...METAL} />
                </mesh>
              )
            })}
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
        <instancedMesh ref={dial} args={[undefined, undefined, DIAL.marks]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#dfe8e2" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
        </instancedMesh>
      </group>
      </group>
    </group>
  )
}
