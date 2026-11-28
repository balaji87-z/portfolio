import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { Orbits } from '../Orbits'
import { AHEAD, BEHIND, fly, GREEN, type Key, newFlight, pace, RED, seeded, STAGE } from '../journey'
import { METAL } from '../materials'

// Secure: a shield, for kortex-shield. It arrives in pieces and closes up as its chapter opens.
const KEYS: Key[] = [
  { at: 4.35, position: [8, 1.6, AHEAD], scale: 1, state: 1 },
  { at: STAGE.secure, position: [2.45, 0.5, -0.2], scale: 1, state: 0 },
  { at: STAGE.secureBody, position: [4.6, 1.1, BEHIND], narrow: [0.9, 4.2, BEHIND], scale: 1, state: 0.3 },
]

/** The shield's outline, or one half of it. `size` scales it about its centre. */
function outline(size: number, half?: 1 | -1) {
  const shape = new THREE.Shape()
  const side = (direction: number) => {
    const k = size * direction
    shape.quadraticCurveTo(0.45 * k, 0.96 * size, 0.85 * k, 0.72 * size)
    shape.lineTo(0.85 * k, -0.05 * size)
    shape.bezierCurveTo(0.85 * k, -0.6 * size, 0.42 * k, -0.92 * size, 0, -1.14 * size)
  }
  shape.moveTo(0, size)
  side(half ?? 1)
  if (half) {
    shape.lineTo(0, size)
    return shape
  }
  // The other side is the same curve walked back up, so draw it mirrored and in reverse.
  shape.bezierCurveTo(-0.42 * size, -0.92 * size, -0.85 * size, -0.6 * size, -0.85 * size, -0.05 * size)
  shape.lineTo(-0.85 * size, 0.72 * size)
  shape.quadraticCurveTo(-0.45 * size, 0.96 * size, 0, size)
  return shape
}

function plate(shape: THREE.Shape, depth: number, bevel: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    // Keeps the bevel inside the outline instead of growing the plate.
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 28,
  })
}

/** How far from the shield attacks are turned away. */
const PERIMETER = 1.55
const ATTACKS = 14

type Attack = {
  /** Where on the perimeter it lands. */
  hit: THREE.Vector3
  /** The way it glances off. */
  away: THREE.Vector3
  period: number
  offset: number
}

function attacks() {
  const random = seeded(31)
  return Array.from({ length: ATTACKS }, (): Attack => {
    // Only from the front and sides, where they can be seen.
    const hit = new THREE.Vector3(random() * 2 - 1, random() * 1.6 - 0.8, 0.15 + random() * 0.85).normalize()
    const stray = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5)
    const away = stray.addScaledVector(hit, -stray.dot(hit)).normalize().addScaledVector(hit, 0.55).normalize()
    return { hit, away, period: 2.6 + random() * 2.6, offset: random() }
  })
}

export function Shield() {
  const group = useRef<THREE.Group>(null!)
  const sway = useRef<THREE.Group>(null!)
  const orbits = useRef<THREE.Group>(null!)
  const back = useRef<THREE.Mesh>(null!)
  const left = useRef<THREE.Mesh>(null!)
  const right = useRef<THREE.Mesh>(null!)
  const sparks = useRef<THREE.InstancedMesh>(null!)

  const geometry = useMemo(
    () => ({
      back: plate(outline(1), 0.1, 0.045),
      left: plate(outline(0.8, -1), 0.05, 0.035),
      right: plate(outline(0.8, 1), 0.05, 0.035),
      light: new THREE.ShapeGeometry(outline(0.825), 28),
      spark: new THREE.SphereGeometry(0.014, 10, 10),
    }),
    [],
  )
  useEffect(() => () => Object.values(geometry).forEach((g) => g.dispose()), [geometry])
  const glow = useMemo(() => new THREE.Color(GREEN).multiplyScalar(1.5), [])
  const hot = useMemo(() => new THREE.Color(RED).multiplyScalar(1.3), [])
  const incoming = useMemo(() => attacks(), [])

  const scratchRef = useRef({
    flight: newFlight(),
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
    scale: new THREE.Vector3(),
  })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const scratch = scratchRef.current
    const g = group.current
    const open = fly(g, KEYS, scratch.flight, state, dt) + pace.speed * 0.1
    const time = state.clock.elapsedTime

    // A shield seen edge-on is a line, so it swings from side to side instead of spinning.
    sway.current.rotation.y = Math.sin(time * 0.4) * 0.5 + open * 1.4
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.25, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.12, 3, dt)
    orbits.current.rotation.z += dt * 0.1
    orbits.current.rotation.x += dt * 0.06

    // The layers hang apart until the shield closes: back plate, light, then the two front halves.
    back.current.position.z = -0.2 - open * 0.45
    left.current.position.set(-0.012 - open * 0.3, 0, 0.045 + open * 0.45)
    right.current.position.set(0.012 + open * 0.3, 0, 0.045 + open * 0.45)

    incoming.forEach((attack, i) => {
      const u = (time / attack.period + attack.offset) % 1
      const landed = THREE.MathUtils.clamp((u - 0.6) / 0.4, 0, 1)
      // Straight in to the perimeter, then off at an angle, fading as it goes.
      scratch.position
        .copy(attack.hit)
        .multiplyScalar(PERIMETER + 3.2 * (1 - Math.min(u / 0.6, 1)) ** 1.5)
        .addScaledVector(attack.away, landed * 1.5)
      // It flares for a moment where it lands.
      const flare = 1 + 1.6 * Math.exp(-(((u - 0.6) * 22) ** 2))
      scratch.scale.setScalar(Math.min(1, u * 8) * (1 - landed) ** 2 * flare)
      sparks.current.setMatrixAt(i, scratch.matrix.compose(scratch.position, scratch.rotation, scratch.scale))
    })
    sparks.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={group} position={KEYS[0].position} scale={KEYS[0].scale}>
      <group ref={sway}>
        <mesh ref={back} geometry={geometry.back} position={[0, 0, -0.2]}>
          <meshPhysicalMaterial {...METAL} />
        </mesh>
        {/* Shows as a lit line around the front plates and down the seam between them. */}
        <mesh geometry={geometry.light} position={[0, 0, -0.02]}>
          <meshBasicMaterial color={glow} />
        </mesh>
        <mesh ref={left} geometry={geometry.left}>
          <meshPhysicalMaterial {...METAL} />
        </mesh>
        <mesh ref={right} geometry={geometry.right}>
          <meshPhysicalMaterial {...METAL} />
        </mesh>
        {/* Behind the shield, so it is lit from the back. */}
        <group position={[0, 0, -0.75]}>
          <Core color={GREEN} radius={0.07} halo={2.6} power={6} />
        </group>
      </group>

      <group ref={orbits}>
        <Orbits />
      </group>

      {/* Attacks arriving from outside and being turned away, as in the diagram beside the project. */}
      <instancedMesh ref={sparks} args={[geometry.spark, undefined, ATTACKS]} frustumCulled={false}>
        <meshBasicMaterial color={hot} />
      </instancedMesh>
    </group>
  )
}
