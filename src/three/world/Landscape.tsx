import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { AMBER, GREEN, pace, RED, seeded } from '../journey'
import { MOON, terrainGeometry } from './terrain'

/** The colour of the haze. The sky meets the ground in this colour, so there is no visible horizon line. */
export const HAZE = '#1a2523'

/** The valley and its mountains. The moonlight on them is worked out once, when they are built. */
export function Terrain() {
  const geometry = useMemo(() => terrainGeometry(), [])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial vertexColors />
    </mesh>
  )
}

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;

  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uHaze;
  uniform vec3 uTint;
  uniform vec3 uMoon;
  varying vec3 vDirection;

  void main() {
    vec3 direction = normalize(vDirection);
    float up = max(direction.y, 0.0);
    vec3 color = mix(uHaze, vec3(0.002, 0.003, 0.004), smoothstep(0.0, 0.62, up));
    // A glow low in the sky, strongest the way the valley runs, in the chapter's colour.
    float ahead = 0.35 + 0.65 * smoothstep(0.2, -1.0, direction.z);
    color += uTint * exp(-up * 7.0) * ahead * 0.11;
    // The moon: a small disc, and the haze it lights up around itself.
    float moon = max(dot(direction, uMoon), 0.0);
    color += vec3(0.82, 0.9, 0.94) * (smoothstep(0.99955, 0.9997, moon) * 1.6 + pow(moon, 400.0) * 0.3 + pow(moon, 24.0) * 0.07);
    gl_FragColor = vec4(color, 1.0);
  }
`

// The colour of the glow at each shot.
const TINTS = [GREEN, RED, RED, RED, AMBER, AMBER, GREEN, GREEN, GREEN, GREEN, GREEN].map((c) => new THREE.Color(c))

/** A dome that travels with the camera, so it is always the furthest thing in view. */
export function Sky() {
  const mesh = useRef<THREE.Mesh>(null!)
  const uniforms = useMemo(
    () => ({
      uHaze: { value: new THREE.Color(HAZE) },
      uTint: { value: TINTS[0].clone() },
      uMoon: { value: MOON },
    }),
    [],
  )
  const material = useRef<THREE.ShaderMaterial>(null!)

  useFrame((state) => {
    mesh.current.position.copy(state.camera.position)
    const i = Math.min(TINTS.length - 2, Math.floor(pace.at))
    material.current.uniforms.uTint.value.lerpColors(TINTS[i], TINTS[i + 1], pace.at - i)
  })

  return (
    <mesh ref={mesh} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[300, 32, 16]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={SKY_VERTEX}
        fragmentShader={SKY_FRAGMENT}
        side={THREE.BackSide}
        depthWrite={false}
        depthTest={false}
        fog={false}
      />
    </mesh>
  )
}

/** The snow is a box of flakes that wraps around the camera, so it is equally thick everywhere. */
const BOX = [44, 26, 60] as const

const SNOW_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uCamera;
  uniform vec3 uBox;
  attribute float aScale;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    // Falling, and carried down the valley by a wind that gusts.
    p.y -= uTime * (0.35 + aScale * 0.25);
    p.x += uTime * 0.5 + sin(uTime * 0.4 + position.z) * 0.6;
    p.z += uTime * 0.25;
    p = mod(p - uCamera + uBox * 0.5, uBox) - uBox * 0.5 + uCamera;

    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * aScale / -mv.z, uSize * 0.2);
    // Fade out toward the edge of the box and just before passing the camera.
    vAlpha = smoothstep(28.0, 9.0, -mv.z) * smoothstep(0.3, 2.0, -mv.z);
  }
`

const SNOW_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vAlpha);
  }
`

export function Snow({ count }: { count: number }) {
  const { positions, scales } = useMemo(() => {
    const random = seeded(42)
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = random() * BOX[0]
      positions[i * 3 + 1] = random() * BOX[1]
      positions[i * 3 + 2] = random() * BOX[2]
      scales[i] = 0.4 + random() * 1.2
    }
    return { positions, scales }
  }, [count])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 38 },
      uCamera: { value: new THREE.Vector3() },
      uBox: { value: new THREE.Vector3(...BOX) },
      uColor: { value: new THREE.Color('#b9c7c0') },
    }),
    [],
  )
  const material = useRef<THREE.ShaderMaterial>(null!)

  useFrame((state) => {
    const u = material.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uSize.value = 38 * state.viewport.dpr
    u.uCamera.value.copy(state.camera.position)
  })

  return (
    <points key={count} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={SNOW_VERTEX}
        fragmentShader={SNOW_FRAGMENT}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
