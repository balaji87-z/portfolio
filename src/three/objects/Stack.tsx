import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { spin as drag } from '../../lib/session'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { AMBER, formAt, type Keys, pace, seeded, solidAt, stateAt, STAGE } from '../journey'
import { edgeLitMetal, unitBox } from '../materials'
import { GlassCase } from '../parts/GlassCase'
import { Swarm } from '../parts/Swarm'
import { StudioLight } from '../studio'

// Build: four layers, one per group in the stack list. They hang loose while the chapter opens
// and settle into a stack beside the list, as the glass closes round them.
const APART: Keys = [
  [STAGE.build + 0.1, 1],
  [STAGE.buildBody, 0],
]
const SIZE = 0.95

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

const GLASS: [number, number, number] = [2.6, 1.9, 2.6]

/** A random point on one of the layers, for the particles to gather on. */
function onLayers(random: () => number, out: THREE.Vector3) {
  const level = Math.floor(random() * LAYERS) - (LAYERS - 1) / 2
  out.set((random() - 0.5) * WIDTH, level * PITCH + (random() - 0.5) * THICK, (random() - 0.5) * WIDTH)
  out.multiplyScalar(SIZE)
}

export function Stack() {
  const group = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const glass = useRef(1)
  const spin = useRef<THREE.Group>(null!)
  const layers = useRef<THREE.Mesh[]>([])

  const slab = useMemo(() => unitBox(WIDTH, THICK, WIDTH, 0.045), [])
  const modules = useMemo(() => MODULES.map(([, , w, h, d]) => unitBox(w, h, d, 0.025)), [])
  const studio = use(StudioLight)
  const material = useMemo(() => edgeLitMetal(AMBER, studio), [studio])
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

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const g = group.current
    const apart = stateAt(APART) + pace.speed * 0.12
    const time = state.clock.elapsedTime
    glass.current = Math.min(1, apart)

    const form = formAt(g, state)
    body.current.scale.setScalar(Math.max(0.001, solidAt(form)))
    spin.current.rotation.y += dt * (0.14 + pace.speed * 2) + (form > 0.98 ? drag.velocity * dt : 0)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.2, 3, dt)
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
    <group ref={group}>
      <Swarm sample={onLayers} count={800} color={AMBER} seed={29} />
      <group ref={body} scale={0.001}>
      <group ref={spin} scale={SIZE}>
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
        <GlassCase size={GLASS} panes={2} open={glass} tint="#fff3df" seed={41} />
      </group>
      </group>
    </group>
  )
}
