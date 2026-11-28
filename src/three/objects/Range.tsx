import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { AHEAD, BEHIND, fly, type Key, newFlight, pace, RED, seeded, STAGE } from '../journey'
import { edgeLitMetal, unitBox } from '../materials'

// Break: a block of containers, like the cyber range. It arrives whole and bursts as its chapter opens.
const KEYS: Key[] = [
  { at: 0.1, position: [8, 1.6, AHEAD], scale: 0.72, state: 0 },
  { at: STAGE.break, position: [2.45, 0.45, -0.2], scale: 0.72, state: 1 },
  { at: STAGE.breakBody, position: [4.6, 1.1, BEHIND], narrow: [0.9, 4.2, BEHIND], scale: 0.72, state: 1.5 },
]

/** Cells along each side of the block. The ones in the middle are left out to make room for the core. */
const SIDE = 4
const PITCH = 0.5

type Cell = {
  home: THREE.Vector3
  /** The way it flies when the block bursts. */
  out: THREE.Vector3
  axis: THREE.Vector3
  /** How far it flies and how much it tumbles, relative to the others. */
  reach: number
  spin: number
  phase: number
}

function cells() {
  const random = seeded(7)
  const list: Cell[] = []
  const middle = (SIDE - 1) / 2
  for (let x = 0; x < SIDE; x++) {
    for (let y = 0; y < SIDE; y++) {
      for (let z = 0; z < SIDE; z++) {
        const inside = [x, y, z].every((n) => n > 0 && n < SIDE - 1)
        if (inside) continue
        const home = new THREE.Vector3(x - middle, y - middle, z - middle).multiplyScalar(PITCH)
        const jitter = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5)
        list.push({
          home,
          out: home.clone().normalize().addScaledVector(jitter, 0.7).normalize(),
          axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
          reach: 0.3 + random() * 1.05,
          spin: (random() - 0.5) * 5,
          phase: random() * Math.PI * 2,
        })
      }
    }
  }
  return list
}

export function Range() {
  const group = useRef<THREE.Group>(null!)
  const spin = useRef<THREE.Group>(null!)
  const mesh = useRef<THREE.InstancedMesh>(null!)

  const layout = useMemo(() => cells(), [])
  const geometry = useMemo(() => unitBox(PITCH * 0.94, PITCH * 0.94, PITCH * 0.94, 0.035), [])
  const material = useMemo(() => edgeLitMetal(RED), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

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
    const burst = fly(g, KEYS, scratch.flight, state, dt) + pace.speed * 0.15
    const time = state.clock.elapsedTime

    spin.current.rotation.y += dt * (0.14 + pace.speed * 2)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.25, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.12, 3, dt)

    layout.forEach((cell, i) => {
      const drift = burst * cell.reach * (1 + 0.06 * Math.sin(time * 0.6 + cell.phase))
      scratch.position.copy(cell.home).addScaledVector(cell.out, drift)
      scratch.rotation.setFromAxisAngle(cell.axis, burst * (cell.spin + 0.25 * Math.sin(time * 0.4 + cell.phase)))
      scratch.scale.setScalar(1 - 0.12 * Math.min(burst, 1))
      mesh.current.setMatrixAt(i, scratch.matrix.compose(scratch.position, scratch.rotation, scratch.scale))
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={group} position={KEYS[0].position} scale={KEYS[0].scale}>
      <group ref={spin}>
        {/* Stood on a corner, so three faces show at once. */}
        <group rotation={[0.62, 0.78, 0]}>
          {/* The cells move every frame, so the mesh's own bounds can't be trusted for culling. */}
          <instancedMesh ref={mesh} args={[geometry, material, layout.length]} frustumCulled={false} />
          <Core color={RED} halo={1.8} power={14} />
        </group>
      </group>
    </group>
  )
}
