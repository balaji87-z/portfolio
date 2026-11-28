import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { qualityTier, TIERS, watchQuality } from '../../lib/quality'
import { formAt, seeded } from '../journey'

const VERTEX = /* glsl */ `
  uniform float uForm;
  uniform float uTime;
  uniform float uSize;
  attribute vec3 aScatter;
  attribute float aDelay;
  varying float vAlpha;

  void main() {
    // Each particle sets off at its own moment, fast at first and slowing as it lands.
    float f = clamp((uForm - aDelay * 0.42) / 0.5, 0.0, 1.0);
    f = 1.0 - pow(1.0 - f, 3.0);
    vec3 p = mix(aScatter, position, f);
    // They circle the object on the way in.
    float angle = (1.0 - f) * (1.4 + aDelay * 2.4) + uTime * 0.12 * (1.0 - f);
    float c = cos(angle);
    float s = sin(angle);
    p.xz = mat2(c, -s, s, c) * p.xz;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * (0.5 + aDelay) / -mv.z, uSize * 0.2);
    // Nothing from far off, and nothing once the solid object has taken their place.
    vAlpha = smoothstep(0.0, 0.12, uForm) * (1.0 - smoothstep(0.72, 0.98, uForm));
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vAlpha);
  }
`

/**
 * A cloud of particles that gathers into an object's shape as the camera approaches, at which
 * point the object itself takes over. `sample` returns a random point on that shape.
 */
export function Swarm({
  sample,
  count,
  color,
  seed = 1,
}: {
  sample: (random: () => number, out: THREE.Vector3) => void
  count: number
  color: string
  seed?: number
}) {
  const tier = useSyncExternalStore(watchQuality, qualityTier)
  const total = Math.round(count * TIERS[tier].density)
  const points = useRef<THREE.Points>(null!)
  const material = useRef<THREE.ShaderMaterial>(null!)

  const { positions, scatter, delays } = useMemo(() => {
    const random = seeded(seed)
    const positions = new Float32Array(total * 3)
    const scatter = new Float32Array(total * 3)
    const delays = new Float32Array(total)
    const point = new THREE.Vector3()
    const away = new THREE.Vector3()
    for (let i = 0; i < total; i++) {
      sample(random, point)
      point.toArray(positions, i * 3)
      away.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar(5 + random() * 11)
      away.y = Math.abs(away.y) * 0.8 - 1
      point.add(away).toArray(scatter, i * 3)
      delays[i] = random()
    }
    return { positions, scatter, delays }
  }, [sample, total, seed])

  const uniforms = useMemo(
    () => ({
      uForm: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: 30 },
      uColor: { value: new THREE.Color(color) },
    }),
    [color],
  )

  useFrame((state) => {
    const u = material.current.uniforms
    u.uForm.value = formAt(points.current, state)
    u.uTime.value = state.clock.elapsedTime
    u.uSize.value = 30 * state.viewport.dpr
    points.current.visible = u.uForm.value > 0.001 && u.uForm.value < 0.999
  })

  return (
    <points ref={points} key={total} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScatter" args={[scatter, 3]} />
        <bufferAttribute attach="attributes-aDelay" args={[delays, 1]} />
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
    </points>
  )
}
