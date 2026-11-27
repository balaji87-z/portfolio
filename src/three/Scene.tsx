import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState, scrollState } from '../lib/store'

const INK = '#050806'
/** How far the camera appears to fly through the field over the whole page. */
const TRAVEL = 20

type Pose = {
  position: [number, number, number]
  scale: number
  /** 0 is a sealed shell, 1 is fully shattered. */
  shatter: number
  /** Colour of the glowing edges. */
  color: string
  /** Overall brightness. Lower it where copy sits directly on top of the shell. */
  glow: number
}

// One pose per page section, in order: hero, Break, Build, Secure, contact.
// The shell eases between neighbours as you scroll.
const POSES: Pose[] = [
  { position: [2.25, 0.0, 0], scale: 1.5, shatter: 0, color: '#3dff7a', glow: 1 },
  { position: [2.7, 1.2, -0.6], scale: 0.78, shatter: 1, color: '#ff4d5e', glow: 1 },
  { position: [2.7, 0.15, -0.6], scale: 1.15, shatter: 0.38, color: '#ffb547', glow: 1 },
  { position: [2.7, 1.25, -0.6], scale: 0.8, shatter: 0, color: '#3dff7a', glow: 1 },
  { position: [0, 0.1, -2.2], scale: 1.75, shatter: 0, color: '#3dff7a', glow: 0.2 },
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

const SHELL_VERTEX = /* glsl */ `
  uniform float uShatter;
  uniform float uTime;
  attribute vec3 aCenter;
  attribute vec3 aBary;
  attribute float aRand;
  varying vec3 vBary;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vRand;

  mat3 rotation(vec3 axis, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    float t = 1.0 - c;
    return mat3(
      t * axis.x * axis.x + c,          t * axis.x * axis.y + s * axis.z, t * axis.x * axis.z - s * axis.y,
      t * axis.x * axis.y - s * axis.z, t * axis.y * axis.y + c,          t * axis.y * axis.z + s * axis.x,
      t * axis.x * axis.z + s * axis.y, t * axis.y * axis.z - s * axis.x, t * axis.z * axis.z + c
    );
  }

  void main() {
    vec3 outward = normalize(aCenter);

    // Each panel shrinks toward its own centre (leaving seams), then tumbles and drifts outward.
    float seam = 0.06 + 0.02 * sin(uTime * 0.8 + aRand * 6.2832);
    vec3 local = (position - aCenter) * (1.0 - seam - uShatter * 0.2);

    vec3 axis = normalize(vec3(aRand - 0.5, fract(aRand * 7.13) - 0.5, fract(aRand * 13.7) - 0.5) + 0.001);
    mat3 spin = rotation(axis, uShatter * (aRand - 0.5) * 7.0);
    float drift = uShatter * (0.35 + aRand * 1.35 + 0.1 * sin(uTime * 0.6 + aRand * 40.0));

    vec4 mv = modelViewMatrix * vec4(aCenter + outward * drift + spin * local, 1.0);
    vNormal = normalize(normalMatrix * (spin * outward));
    vView = normalize(-mv.xyz);
    vBary = aBary;
    vRand = aRand;
    gl_Position = projectionMatrix * mv;
  }
`

const SHELL_FRAGMENT = /* glsl */ `
  uniform vec3 uEdge;
  uniform vec3 uFace;
  uniform float uTime;
  uniform float uGlow;
  varying vec3 vBary;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vRand;

  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;

    // Distance to the nearest triangle edge, in screen pixels, for a crisp outline at any size.
    vec3 width = fwidth(vBary);
    vec3 near = smoothstep(vec3(0.0), width * 1.5, vBary);
    float edge = 1.0 - min(min(near.x, near.y), near.z);

    float rim = pow(1.0 - abs(dot(n, vView)), 2.5);
    float light = max(dot(n, normalize(vec3(-0.4, 0.7, 0.6))), 0.0);
    // A few panels light up and change every couple of seconds, like status cells.
    float lit = step(0.92, fract(vRand * 91.7 + floor(uTime * 0.5 + vRand * 10.0) * 0.37));

    vec3 face = uFace * (0.5 + 1.4 * light) + uEdge * (rim * 0.45 + lit * 0.4);
    gl_FragColor = vec4(mix(face, uEdge * 1.5, edge) * uGlow, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/** A sphere of separate triangular panels, each knowing its own centre so it can move on its own. */
function shellGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 2)
  const position = geometry.getAttribute('position')
  const faces = position.count / 3
  const centers = new Float32Array(position.count * 3)
  const bary = new Float32Array(position.count * 3)
  const rand = new Float32Array(position.count)
  const random = seeded(11)
  const a = new THREE.Vector3()

  for (let f = 0; f < faces; f++) {
    a.set(0, 0, 0)
    for (let v = 0; v < 3; v++) {
      a.x += position.getX(f * 3 + v) / 3
      a.y += position.getY(f * 3 + v) / 3
      a.z += position.getZ(f * 3 + v) / 3
    }
    const r = random()
    for (let v = 0; v < 3; v++) {
      const i = f * 3 + v
      centers.set([a.x, a.y, a.z], i * 3)
      bary[i * 3 + v] = 1
      rand[i] = r
    }
  }

  geometry.setAttribute('aCenter', new THREE.BufferAttribute(centers, 3))
  geometry.setAttribute('aBary', new THREE.BufferAttribute(bary, 3))
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
  return geometry
}

function Shell() {
  const group = useRef<THREE.Group>(null!)
  const core = useRef<THREE.Mesh>(null!)
  const rings = useRef<THREE.Group>(null!)
  const material = useRef<THREE.ShaderMaterial>(null!)
  const coreMaterial = useRef<THREE.MeshBasicMaterial>(null!)
  const ringMaterials = useRef<THREE.MeshBasicMaterial[]>([])

  const geometry = useMemo(() => shellGeometry(), [])
  const colors = useMemo(() => POSES.map((p) => new THREE.Color(p.color)), [])
  const uniforms = useMemo(
    () => ({
      uShatter: { value: POSES[0].shatter },
      uTime: { value: 0 },
      uGlow: { value: POSES[0].glow },
      uEdge: { value: new THREE.Color(POSES[0].color) },
      uFace: { value: new THREE.Color('#06140c') },
    }),
    [],
  )
  const scratchRef = useRef({ color: new THREE.Color(), lastY: 0, speed: 0 })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const scratch = scratchRef.current
    const stage = Math.min(scrollState.stage, POSES.length - 1)
    const i = Math.min(POSES.length - 2, Math.floor(stage))
    const t = smooth(stage - i)
    const a = POSES[i]
    const b = POSES[i + 1]

    // On portrait screens there is no room beside the text: park the shell near the top, smaller and further back.
    const narrow = state.size.width < state.size.height
    const spread = narrow ? 0.25 : Math.min(1, state.viewport.width / 9.5)
    const x = THREE.MathUtils.lerp(a.position[0], b.position[0], t) * spread
    const y = narrow ? 1.75 : THREE.MathUtils.lerp(a.position[1], b.position[1], t)
    const z = THREE.MathUtils.lerp(a.position[2], b.position[2], t) - (narrow ? 1.5 : 0)
    const scale = narrow
      ? THREE.MathUtils.lerp(0.62, 0.5, Math.min(stage, 1))
      : THREE.MathUtils.lerp(a.scale, b.scale, t)

    const g = group.current
    g.position.x = THREE.MathUtils.damp(g.position.x, x, 4, dt)
    g.position.y = THREE.MathUtils.damp(g.position.y, y, 4, dt)
    g.position.z = THREE.MathUtils.damp(g.position.z, z, 4, dt)
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 4, dt))

    // Scrolling fast spins the shell and loosens its panels, then it settles.
    const velocity = Math.abs(scrollState.y - scratch.lastY) / Math.max(dt, 1e-3)
    scratch.lastY = scrollState.y
    scratch.speed = THREE.MathUtils.damp(scratch.speed, Math.min(velocity / 2500, 1), 5, dt)

    g.rotation.y += dt * (0.16 + scratch.speed * 2)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.25, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.12, 3, dt)
    core.current.rotation.y -= dt * 0.5
    core.current.rotation.x += dt * 0.2
    rings.current.rotation.z += dt * 0.1
    rings.current.rotation.x += dt * 0.06

    const u = material.current.uniforms
    // Past the hero on portrait screens the shell sits behind copy, so it dims and breaks apart less.
    const behindCopy = narrow ? THREE.MathUtils.lerp(0.8, 0.22, Math.min(stage, 1)) : 1
    const glow = THREE.MathUtils.lerp(a.glow, b.glow, t) * behindCopy
    const shatter =
      THREE.MathUtils.lerp(a.shatter, b.shatter, t) * (narrow ? 0.55 : 1) + scratch.speed * 0.12
    u.uTime.value = state.clock.elapsedTime
    u.uShatter.value = THREE.MathUtils.damp(u.uShatter.value, shatter, 5, dt)
    u.uGlow.value = THREE.MathUtils.damp(u.uGlow.value, glow, 4, dt)

    const edge = u.uEdge.value as THREE.Color
    edge.lerp(scratch.color.lerpColors(colors[i], colors[i + 1], t), 1 - Math.exp(-4 * dt))
    coreMaterial.current.color.copy(edge)
    coreMaterial.current.opacity = 0.75 * u.uGlow.value
    ringMaterials.current.forEach((ring, n) => {
      ring.color.copy(edge)
      ring.opacity = (n === 0 ? 0.5 : 0.25) * u.uGlow.value
    })
  })

  return (
    <group ref={group} position={POSES[0].position} scale={POSES[0].scale}>
      <mesh geometry={geometry}>
        <shaderMaterial
          ref={material}
          uniforms={uniforms}
          vertexShader={SHELL_VERTEX}
          fragmentShader={SHELL_FRAGMENT}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* What the shell protects; visible through the seams and once it breaks open. */}
      <mesh ref={core}>
        <icosahedronGeometry args={[0.42, 1]} />
        <meshBasicMaterial ref={coreMaterial} wireframe transparent color={POSES[0].color} />
      </mesh>

      <group ref={rings}>
        {[
          { radius: 1.62, tube: 0.004, rotation: [1.25, 0.2, 0] as const },
          { radius: 1.9, tube: 0.003, rotation: [0.5, 1.1, 0.4] as const },
        ].map((ring, n) => (
          <mesh key={n} rotation={[...ring.rotation]}>
            <torusGeometry args={[ring.radius, ring.tube, 8, 180]} />
            <meshBasicMaterial
              ref={(m) => {
                if (m) ringMaterials.current[n] = m
              }}
              transparent
              color={POSES[0].color}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

type Drifter = {
  kind: number
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  spin: [number, number]
}

/** Sparse wireframe solids the camera passes on the way down the page. */
function Drifters() {
  const group = useRef<THREE.Group>(null!)

  const drifters = useMemo<Drifter[]>(() => {
    const rand = seeded(7)
    return Array.from({ length: 10 }, (_, i) => {
      // Alternate sides and keep the centre lane clear so they never sit behind the copy for long.
      const side = i % 2 === 0 ? 1 : -1
      return {
        kind: i % 3,
        position: [side * (4.6 + rand() * 4), (rand() - 0.5) * 6.5, -5 - i * 3.4 - rand()],
        rotation: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
        scale: 0.35 + rand() * 0.6,
        spin: [(rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5],
      }
    })
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    group.current.children.forEach((child, i) => {
      child.rotation.x += drifters[i].spin[0] * dt
      child.rotation.y += drifters[i].spin[1] * dt
    })
  })

  return (
    <group ref={group}>
      {drifters.map((d, i) => (
        <mesh key={i} position={d.position} rotation={d.rotation} scale={d.scale}>
          {d.kind === 0 && <octahedronGeometry args={[0.75, 0]} />}
          {d.kind === 1 && <icosahedronGeometry args={[0.7, 0]} />}
          {d.kind === 2 && <tetrahedronGeometry args={[0.8, 0]} />}
          <meshBasicMaterial color="#3dff7a" wireframe transparent opacity={0.2} />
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
      uSize: { value: 50 },
      uColor: { value: new THREE.Color('#a8ffc8') },
    }),
    [],
  )

  const material = useRef<THREE.ShaderMaterial>(null!)

  useFrame((state) => {
    const u = material.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uSize.value = 50 * state.viewport.dpr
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

/** Everything the camera flies past. Moving the world keeps the shell framed without extra maths. */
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
      <Drifters />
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
      <Shell />
      <World dust={small ? 700 : 1600} />
    </Canvas>
  )
}
