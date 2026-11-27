import { Environment, Lightformer, MeshDistortMaterial } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { type ComponentRef, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState, scrollState } from '../lib/store'

const INK = '#07070a'
/** How far the camera appears to fly through the field over the whole page. */
const TRAVEL = 20

type Pose = {
  position: [number, number, number]
  scale: number
  distort: number
  color: string
  /** Strength of the environment reflections. Lower it where copy sits directly on top of the blob. */
  shine: number
}

// One pose per page section, in order. The blob eases between neighbours as you scroll.
const POSES: Pose[] = [
  { position: [2.15, 0.05, 0], scale: 1.5, distort: 0.36, color: '#8f7dff', shine: 1.3 },
  { position: [-2.7, -0.2, -1.2], scale: 1.15, distort: 0.55, color: '#4cc9f0', shine: 1.3 },
  { position: [1.9, 2.2, -5], scale: 0.8, distort: 0.28, color: '#ff8a5b', shine: 1.3 },
  { position: [2.9, 0.2, -1.5], scale: 1.1, distort: 0.6, color: '#5eeab5', shine: 1.3 },
  { position: [-3.0, 0.5, -2.5], scale: 0.95, distort: 0.32, color: '#f5c66b', shine: 1.3 },
  { position: [0, 0.1, -2.2], scale: 1.9, distort: 0.46, color: '#8f7dff', shine: 0.3 },
]

const smooth = (t: number) => t * t * (3 - 2 * t)

// Seeded so the layout is identical on every load.
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function Blob() {
  const group = useRef<THREE.Group>(null!)
  const rings = useRef<THREE.Group>(null!)
  const material = useRef<ComponentRef<typeof MeshDistortMaterial>>(null!)
  const colors = useMemo(() => POSES.map((p) => new THREE.Color(p.color)), [])
  const scratchRef = useRef({ color: new THREE.Color(), lastY: 0, speed: 0 })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const scratch = scratchRef.current
    const stage = Math.min(scrollState.stage, POSES.length - 1)
    const i = Math.min(POSES.length - 2, Math.floor(stage))
    const t = smooth(stage - i)
    const a = POSES[i]
    const b = POSES[i + 1]

    // On portrait screens there is no room beside the text: keep the blob centred, smaller and further back.
    const narrow = state.size.width < state.size.height
    const spread = narrow ? 0.28 : Math.min(1, state.viewport.width / 9.5)
    const size = narrow ? 0.72 : 1
    const x = THREE.MathUtils.lerp(a.position[0], b.position[0], t) * spread
    const y = THREE.MathUtils.lerp(a.position[1], b.position[1], t) + (narrow ? 0.9 : 0)
    const z = THREE.MathUtils.lerp(a.position[2], b.position[2], t) - (narrow ? 1.5 : 0)
    const scale = THREE.MathUtils.lerp(a.scale, b.scale, t) * size

    const g = group.current
    g.position.x = THREE.MathUtils.damp(g.position.x, x, 4, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, y, 4, dt)
    g.position.z = THREE.MathUtils.damp(g.position.z, z, 4, dt)
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 4, dt))

    // Scrolling fast spins and agitates the blob, then it settles.
    const velocity = Math.abs(scrollState.y - scratch.lastY) / Math.max(dt, 1e-3)
    scratch.lastY = scrollState.y
    scratch.speed = THREE.MathUtils.damp(scratch.speed, Math.min(velocity / 2500, 1), 5, dt)

    g.rotation.y += dt * (0.18 + scratch.speed * 2.2)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.25, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.12, 3, dt)
    rings.current.rotation.z += dt * 0.12
    rings.current.rotation.x += dt * 0.07

    const m = material.current
    m.distort = THREE.MathUtils.lerp(a.distort, b.distort, t) + scratch.speed * 0.25
    state.scene.environmentIntensity = THREE.MathUtils.lerp(a.shine, b.shine, t)
    m.color.lerp(scratch.color.lerpColors(colors[i], colors[i + 1], t), 1 - Math.exp(-4 * dt))
  })

  return (
    <group ref={group} position={POSES[0].position} scale={POSES[0].scale}>
      <mesh>
        <icosahedronGeometry args={[1, 32]} />
        <MeshDistortMaterial
          ref={material}
          color={POSES[0].color}
          speed={1.5}
          distort={POSES[0].distort}
          metalness={0.9}
          roughness={0.14}
          clearcoat={1}
          clearcoatRoughness={0.12}
          iridescence={1}
          iridescenceIOR={1.7}
          iridescenceThicknessMinimum={120}
          iridescenceThicknessMaximum={760}
        />
      </mesh>
      <group ref={rings}>
        <mesh rotation={[1.25, 0.2, 0]}>
          <torusGeometry args={[1.62, 0.004, 8, 180]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.4} />
        </mesh>
        <mesh rotation={[0.5, 1.1, 0.4]}>
          <torusGeometry args={[1.9, 0.003, 8, 180]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.2} />
        </mesh>
      </group>
    </group>
  )
}

type Shard = {
  kind: number
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  spin: [number, number]
  wire: boolean
}

function Shards() {
  const group = useRef<THREE.Group>(null!)

  const shards = useMemo<Shard[]>(() => {
    const rand = seeded(7)
    return Array.from({ length: 18 }, (_, i) => {
      // Alternate sides and keep the centre lane clear so they never sit behind the copy for long.
      const side = i % 2 === 0 ? 1 : -1
      return {
        kind: i % 4,
        position: [side * (3.2 + rand() * 4.2), (rand() - 0.5) * 6.5, -4 - i * 2.1 - rand()],
        rotation: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
        scale: 0.45 + rand() * 0.75,
        spin: [(rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5],
        wire: i % 4 === 2,
      }
    })
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    group.current.children.forEach((child, i) => {
      child.rotation.x += shards[i].spin[0] * dt
      child.rotation.y += shards[i].spin[1] * dt
    })
  })

  return (
    <group ref={group}>
      {shards.map((s, i) => (
        <mesh key={i} position={s.position} rotation={s.rotation} scale={s.scale}>
          {s.kind === 0 && <torusGeometry args={[0.6, 0.2, 32, 96]} />}
          {s.kind === 1 && <octahedronGeometry args={[0.75, 0]} />}
          {s.kind === 2 && <icosahedronGeometry args={[0.7, 0]} />}
          {s.kind === 3 && <torusKnotGeometry args={[0.45, 0.15, 160, 24]} />}
          {s.wire ? (
            <meshBasicMaterial color="#9d8cff" wireframe transparent opacity={0.45} />
          ) : (
            <meshStandardMaterial
              color="#16161d"
              metalness={1}
              roughness={0.22}
              flatShading={s.kind === 1 || s.kind === 2}
            />
          )}
        </mesh>
      ))}
    </group>
  )
}

const DUST_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  attribute float aScale;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y += sin(uTime * 0.25 + position.x * 0.6 + position.z * 0.3) * 0.18;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aScale / -mv.z;
    // Fade out in the distance (stands in for fog) and just before passing the camera.
    vAlpha = smoothstep(28.0, 7.0, -mv.z) * smoothstep(0.3, 2.0, -mv.z);
  }
`

const DUST_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * vAlpha);
  }
`

function Dust({ count }: { count: number }) {
  const { positions, scales } = useMemo(() => {
    const rand = seeded(42)
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 30
      positions[i * 3 + 1] = (rand() - 0.5) * 18
      positions[i * 3 + 2] = 5 - rand() * (TRAVEL + 32)
      scales[i] = 0.4 + rand() * 1.2
    }
    return { positions, scales }
  }, [count])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 60 },
      uColor: { value: new THREE.Color('#cfc8ff') },
    }),
    [],
  )

  const material = useRef<THREE.ShaderMaterial>(null!)

  useFrame((state) => {
    const u = material.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uSize.value = 60 * state.viewport.dpr
  })

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={DUST_VERTEX}
        fragmentShader={DUST_FRAGMENT}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/** Everything the camera flies past. Moving the world keeps the blob framed without extra maths. */
function World({ dust }: { dust: number }) {
  const group = useRef<THREE.Group>(null!)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    group.current.position.z = THREE.MathUtils.damp(
      group.current.position.z,
      scrollState.progress * TRAVEL,
      5,
      dt,
    )

    const camera = state.camera
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerState.x * 0.35, 2.5, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointerState.y * 0.22, 2.5, dt)
    camera.lookAt(0, 0, 0)
  })

  return (
    <group ref={group}>
      <Shards />
      <Dust count={dust} />
    </group>
  )
}

export default function Scene({ onReady }: { onReady?: () => void }) {
  const small = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <Canvas
      dpr={[1, small ? 1.5 : 1.75]}
      camera={{ position: [0, 0, 7], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <fog attach="fog" args={[INK, 9, 30]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 6, 5]} intensity={1.4} />

      {/* Studio lighting built from emissive panels, so nothing is fetched from a CDN. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#050508']} />
        <Lightformer form="rect" intensity={4} color="#ffffff" position={[0, 7, 2]} scale={[14, 4]} />
        <Lightformer form="rect" intensity={7} color="#9d8cff" position={[-8, 1, 3]} scale={[2.5, 10]} />
        <Lightformer form="rect" intensity={6} color="#4cc9f0" position={[8, -1, 3]} scale={[2.5, 10]} />
        <Lightformer form="rect" intensity={3} color="#ff9a6b" position={[0, -7, 3]} scale={[12, 1.5]} />
        <Lightformer form="rect" intensity={2} color="#ffffff" position={[5, 4, -7]} scale={[6, 3]} />
      </Environment>

      <Blob />
      <World dust={small ? 900 : 2200} />
    </Canvas>
  )
}
