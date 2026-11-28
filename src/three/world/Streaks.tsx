import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pace, seeded } from '../journey'

const BOX = [30, 18, 30] as const
const COUNT = 220

const VERTEX = /* glsl */ `
  uniform vec3 uCamera;
  uniform vec3 uBox;
  uniform vec3 uHeading;
  uniform float uLength;
  attribute float aEnd;
  varying float vAlpha;

  void main() {
    // A box of points that wraps around the camera, each drawn out into a line along the way it is going.
    vec3 p = mod(position - uCamera + uBox * 0.5, uBox) - uBox * 0.5 + uCamera;
    p -= uHeading * uLength * aEnd;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    // The tail fades out, as do lines at the edge of the box or right at the lens.
    vAlpha = (1.0 - aEnd) * smoothstep(15.0, 6.0, -mv.z) * smoothstep(0.6, 3.0, -mv.z);
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying float vAlpha;

  void main() {
    gl_FragColor = vec4(0.82, 0.9, 0.88, vAlpha * uAlpha);
  }
`

/** Lines of light that streak past while the camera is in flight, and vanish when it stops. */
export function Streaks() {
  const lines = useRef<THREE.LineSegments>(null!)
  const material = useRef<THREE.ShaderMaterial>(null!)

  const { positions, ends } = useMemo(() => {
    const random = seeded(77)
    const positions = new Float32Array(COUNT * 6)
    const ends = new Float32Array(COUNT * 2)
    for (let i = 0; i < COUNT; i++) {
      const point = [random() * BOX[0], random() * BOX[1], random() * BOX[2]]
      positions.set(point, i * 6)
      positions.set(point, i * 6 + 3)
      ends[i * 2 + 1] = 1
    }
    return { positions, ends }
  }, [])

  const uniforms = useMemo(
    () => ({
      uCamera: { value: new THREE.Vector3() },
      uBox: { value: new THREE.Vector3(...BOX) },
      uHeading: { value: new THREE.Vector3(0, 0, -1) },
      uLength: { value: 0 },
      uAlpha: { value: 0 },
    }),
    [],
  )

  useFrame((state) => {
    const u = material.current.uniforms
    u.uCamera.value.copy(state.camera.position)
    u.uHeading.value.copy(pace.heading)
    u.uLength.value = pace.travel * 5
    u.uAlpha.value = THREE.MathUtils.smoothstep(pace.travel, 0.15, 0.8) * 0.55
    lines.current.visible = u.uAlpha.value > 0.01
  })

  return (
    <lineSegments ref={lines} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aEnd" args={[ends, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  )
}
