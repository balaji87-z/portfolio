import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { AHEAD, CAMERA_Z } from './journey'

/** A soft round falloff, used as the halo around the core. */
function haloTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.35)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

/** The light inside an object: a small bright core, a halo around it, and the light it casts. */
export function Core({
  color,
  radius = 0.13,
  halo = 1.5,
  power = 6,
}: {
  color: string
  radius?: number
  /** Width of the halo. */
  halo?: number
  /** Strength of the light cast on the metal around it, for an object at its natural size. */
  power?: number
}) {
  const texture = useMemo(() => haloTexture(), [])
  useEffect(() => () => texture.dispose(), [texture])
  const bright = useMemo(() => new THREE.Color(color).multiplyScalar(1.5), [color])

  // Light falls off with real distance, so a shrunk object would sit too close to its own core
  // and burn out. Scaling the light with the object keeps it looking the same at any size.
  const light = useRef<THREE.PointLight>(null!)
  useFrame(() => {
    const world = light.current.matrixWorld
    // Polished metal throws a glint from a light at any distance, so an object that is still far
    // ahead, or already behind the camera, must not light the one on screen.
    const z = world.elements[14]
    const near =
      THREE.MathUtils.smoothstep(z, AHEAD + 4, AHEAD / 2) *
      (1 - THREE.MathUtils.smoothstep(z, CAMERA_Z - 2, CAMERA_Z + 1))
    light.current.intensity = power * world.getMaxScaleOnAxis() ** 2 * near
  })

  return (
    <>
      <mesh>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshBasicMaterial color={bright} />
      </mesh>
      <sprite scale={halo}>
        <spriteMaterial
          map={texture}
          color={color}
          opacity={0.55}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight ref={light} color={color} intensity={power} decay={2} />
    </>
  )
}
