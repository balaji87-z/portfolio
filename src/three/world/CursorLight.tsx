import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState } from '../../lib/store'
import { pace } from '../journey'
import { glowTexture } from '../textures'

/** The pointer carries a light: it glints on whatever it passes over and pools on the ground under it. */
export function CursorLight() {
  const light = useRef<THREE.PointLight>(null!)
  const pool = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null!)
  const texture = useMemo(() => glowTexture(0.3), [])
  useEffect(() => () => texture.dispose(), [texture])

  const scratchRef = useRef({
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    point: new THREE.Vector3(),
    strength: 0,
  })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const s = scratchRef.current
    // Off on touch screens, over the interface, and in flight.
    const on = pointerState.active && !pointerState.overUi ? 1 - pace.travel : 0
    s.strength = THREE.MathUtils.damp(s.strength, on, 5, dt)
    light.current.intensity = s.strength * 1.6
    pool.current.material.opacity = s.strength * 0.16
    pool.current.visible = false
    if (s.strength < 0.01) return

    s.raycaster.setFromCamera(s.ndc.set(pointerState.x, pointerState.y), state.camera)
    const { origin, direction } = s.raycaster.ray
    // The light hangs on the pointer's line of sight, just short of what the camera is looking at.
    s.point.copy(origin).addScaledVector(direction, pace.focus * 0.8)
    light.current.position.lerp(s.point, 1 - Math.exp(-12 * dt))

    const reach = direction.y < -0.02 ? (0.12 - origin.y) / direction.y : Infinity
    if (reach < 45) {
      pool.current.visible = true
      pool.current.position.copy(origin).addScaledVector(direction, reach)
    }
  })

  return (
    <>
      <pointLight ref={light} color="#dff2ea" intensity={0} distance={14} decay={2} />
      <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial
          map={texture}
          color="#cfe6dc"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </>
  )
}
