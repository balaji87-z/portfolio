import { useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'

const BEAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vDistance;

  void main() {
    vUv = uv;
    vDistance = distance(cameraPosition.xz, (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying vec2 vUv;
  varying float vDistance;

  void main() {
    // Brightest at the foot, gone by the top. It is there to be seen from a distance, so it
    // fades out as the camera arrives.
    float far = smoothstep(16.0, 44.0, vDistance);
    gl_FragColor = vec4(uColor, pow(1.0 - vUv.y, 2.2) * 0.55 * far);
  }
`

/** A soft round falloff, for the light an object throws on the ground. */
function poolTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.4)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

const BEAM_HEIGHT = 90

/**
 * A place in the valley where an object stands: a plinth on the ground, the light the object
 * throws around it, and a beam into the sky that marks the place from a long way off.
 */
export function Site({
  at,
  color,
  plinth = true,
  children,
}: {
  at: [number, number, number]
  color: string
  /** The rings at the end of the valley stand on the ground themselves. */
  plinth?: boolean
  children: ReactNode
}) {
  const pool = useMemo(() => poolTexture(), [])
  useEffect(() => () => pool.dispose(), [pool])
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color) } }), [color])

  return (
    <>
      <group position={at}>{children}</group>

      <group position={[at[0], 0, at[2]]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshBasicMaterial
            map={pool}
            color={color}
            opacity={0.09}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {plinth && (
          <>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[1.3, 1.5, 0.4, 6]} />
              <meshStandardMaterial color="#151a19" metalness={0.3} roughness={0.85} flatShading />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.41, 0]}>
              <ringGeometry args={[1.0, 1.03, 6]} />
              <meshBasicMaterial color={color} />
            </mesh>
            <mesh position={[0, BEAM_HEIGHT / 2 + 0.4, 0]}>
              <cylinderGeometry args={[0.03, 0.07, BEAM_HEIGHT, 12, 1, true]} />
              <shaderMaterial
                uniforms={uniforms}
                vertexShader={BEAM_VERTEX}
                fragmentShader={BEAM_FRAGMENT}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </>
        )}
      </group>
    </>
  )
}
