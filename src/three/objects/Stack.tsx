import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { AHEAD, AMBER, BEHIND, fly, type Key, newFlight, pace, seeded, STAGE } from '../journey'
import { edgeLitMetal, unitBox } from '../materials'

// Build: four layers, one per group in the stack list. They arrive loose and settle into a stack.
const KEYS: Key[] = [
  { at: 2.3, position: [8, 1.6, AHEAD], scale: 0.95, state: 1 },
  { at: STAGE.build, position: [2.45, 0.45, -0.2], scale: 0.95, state: 0.45 },
  { at: STAGE.buildBody, position: [2.8, 0, -0.4], narrow: [0.9, 4.6, 0], scale: 0.85, state: 0 },
  { at: STAGE.secure, position: [4.6, 1.1, BEHIND], narrow: [0.9, 4.2, BEHIND], scale: 0.85, state: 0 },
]

const LAYERS = 4
const WIDTH = 2
const THICK = 0.2
/** Distance between layers once the stack has settled. Leaves a slit for the light. */
const PITCH = 0.31

/** Small blocks on the top layer, as [x, z, width, height, depth]. */
const MODULES: [number, number, number, number, number][] = [
  [-0.45, -0.4, 0.62, 0.16, 0.5],
  [0.42, -0.5, 0.36, 0.26, 0.36],
  [0.5, 0.38, 0.5, 0.1, 0.62],
  [-0.5, 0.45, 0.3, 0.12, 0.3],
]

export function Stack() {
  const group = useRef<THREE.Group>(null!)
  const spin = useRef<THREE.Group>(null!)
  const layers = useRef<THREE.Mesh[]>([])

  const slab = useMemo(() => unitBox(WIDTH, THICK, WIDTH, 0.045), [])
  const modules = useMemo(() => MODULES.map(([, , w, h, d]) => unitBox(w, h, d, 0.025)), [])
  const material = useMemo(() => edgeLitMetal(AMBER), [])
  useEffect(() => () => slab.dispose(), [slab])
  useEffect(() => () => modules.forEach((geometry) => geometry.dispose()), [modules])
  useEffect(() => () => material.dispose(), [material])

  // Where each layer sits, and which way it has turned, before the stack comes together.
  const loose = useMemo(() => {
    const random = seeded(23)
    return Array.from({ length: LAYERS }, () => ({
      x: (random() - 0.5) * 0.9,
      z: (random() - 0.5) * 0.9,
      turn: (random() - 0.5) * 1.6,
      phase: random() * Math.PI * 2,
    }))
  }, [])

  const flightRef = useRef(newFlight())

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const g = group.current
    const apart = fly(g, KEYS, flightRef.current, state, dt) + pace.speed * 0.12
    const time = state.clock.elapsedTime

    spin.current.rotation.y += dt * (0.14 + pace.speed * 2)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.52 + pointerState.y * -0.2, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.1, 3, dt)

    layers.current.forEach((layer, i) => {
      const from = loose[i]
      const level = i - (LAYERS - 1) / 2
      layer.position.set(
        from.x * apart,
        level * (PITCH + apart * 0.5) + apart * 0.05 * Math.sin(time * 0.7 + from.phase),
        from.z * apart,
      )
      layer.rotation.y = from.turn * apart
    })
  })

  return (
    <group ref={group} position={KEYS[0].position} scale={KEYS[0].scale} rotation={[0.52, 0, 0]}>
      <group ref={spin}>
        {Array.from({ length: LAYERS }, (_, i) => (
          <mesh
            key={i}
            ref={(mesh) => {
              if (mesh) layers.current[i] = mesh
            }}
            geometry={slab}
            material={material}
          >
            {i === LAYERS - 1 &&
              MODULES.map(([x, z, , h], n) => (
                <mesh
                  key={n}
                  geometry={modules[n]}
                  material={material}
                  position={[x, THICK / 2 + h / 2 - 0.01, z]}
                />
              ))}
          </mesh>
        ))}
        {/* Sits in the slit between the two middle layers. */}
        <Core color={AMBER} radius={0.045} halo={1.3} power={1.6} />
      </group>
    </group>
  )
}
