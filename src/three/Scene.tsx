import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { pointerState, scrollState } from '../lib/store'

const INK = '#060807'
/** How far the camera appears to fly through the field over the whole page. */
const TRAVEL = 20

type Pose = {
  position: [number, number, number]
  scale: number
  /** 0 is a sealed shell, 1 is fully shattered. */
  shatter: number
  /** Colour of the light inside the shell, which shows along the seams. */
  color: string
  /** Overall brightness on wide screens. Lower it where copy sits directly on top of the shell. */
  glow: number
  /** Brightness on portrait screens, where the shell is parked at the top behind whatever scrolls past. */
  narrowGlow: number
}

const GREEN = '#52f59b'
const RED = '#ff4d5e'
const AMBER = '#ffb547'

// One pose per `data-stage` element, in page order. Each chapter has two: its opening, where the
// shell is the subject, and its body, where the shell gets out of the way. The shell eases between
// neighbours as you scroll.
const POSES: Pose[] = [
  // Hero: sealed.
  { position: [2.4, 0, 0], scale: 1.6, shatter: 0, color: GREEN, glow: 1, narrowGlow: 0.9 },
  // Break: blown apart, then it leaves over the top as the project scrolls in.
  { position: [2.35, 0.5, -0.2], scale: 1.05, shatter: 1, color: RED, glow: 1.25, narrowGlow: 1 },
  { position: [2.6, 4.8, -0.6], scale: 0.9, shatter: 0.9, color: RED, glow: 0.7, narrowGlow: 0.14 },
  // Build: comes back half-assembled and keeps closing up beside the stack list.
  { position: [2.4, 0.5, -0.2], scale: 1.0, shatter: 0.5, color: AMBER, glow: 1, narrowGlow: 0.85 },
  { position: [3.0, 0.1, -0.4], scale: 1.1, shatter: 0.2, color: AMBER, glow: 1, narrowGlow: 0.14 },
  // Secure: sealed again.
  { position: [2.35, 0.55, -0.2], scale: 1.25, shatter: 0, color: GREEN, glow: 1, narrowGlow: 0.85 },
  { position: [2.6, 4.8, -0.6], scale: 0.9, shatter: 0, color: GREEN, glow: 0.7, narrowGlow: 0.14 },
  // Contact: large and dim behind the headline.
  { position: [0, 0.1, -2.2], scale: 1.75, shatter: 0, color: GREEN, glow: 0.09, narrowGlow: 0.07 },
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

// The shell is a standard physically-based material, so it picks up the studio lighting. These
// pieces are spliced into its shaders to move each panel on its own and to light the seams.
const PANEL_VERTEX_HEAD = /* glsl */ `
  uniform float uShatter;
  uniform float uTime;
  uniform vec3 uRayOrigin;
  uniform vec3 uRayDir;
  uniform float uHover;
  attribute vec3 aCenter;
  attribute vec3 aBary;
  attribute float aRand;
  varying vec3 vBary;
  varying float vLift;

  mat3 panelRotation(vec3 axis, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    float t = 1.0 - c;
    return mat3(
      t * axis.x * axis.x + c,          t * axis.x * axis.y + s * axis.z, t * axis.x * axis.z - s * axis.y,
      t * axis.x * axis.y - s * axis.z, t * axis.y * axis.y + c,          t * axis.y * axis.z + s * axis.x,
      t * axis.x * axis.z + s * axis.y, t * axis.y * axis.z - s * axis.x, t * axis.z * axis.z + c
    );
  }
`

const PANEL_VERTEX_NORMAL = /* glsl */ `
  vec3 panelOut = normalize(aCenter);

  // Each panel shrinks toward its own centre (leaving seams), then tumbles and drifts outward.
  float panelSeam = 0.035 + 0.012 * sin(uTime * 0.8 + aRand * 6.2832);
  vec3 panelLocal = (position - aCenter) * (1.0 - panelSeam - uShatter * 0.2);

  vec3 panelAxis = normalize(vec3(aRand - 0.5, fract(aRand * 7.13) - 0.5, fract(aRand * 13.7) - 0.5) + 0.001);
  mat3 panelSpin = panelRotation(panelAxis, uShatter * (aRand - 0.5) * 7.0);
  float panelDrift = uShatter * (0.3 + aRand * 1.15 + 0.1 * sin(uTime * 0.6 + aRand * 40.0));

  // Panels facing the pointer lift off the surface. The ray arrives in this mesh's own space.
  vec3 toCenter = aCenter - uRayOrigin;
  float away = length(toCenter - uRayDir * dot(toCenter, uRayDir));
  float facing = step(dot(panelOut, uRayDir), 0.0);
  vLift = smoothstep(0.5, 0.0, away) * facing * uHover * (1.0 - min(uShatter, 1.0) * 0.85);
  panelDrift += vLift * 0.2;

  vBary = aBary;
  vec3 objectNormal = panelSpin * normal;
`

const PANEL_VERTEX_POSITION = /* glsl */ `
  vec3 transformed = aCenter + panelOut * panelDrift + panelSpin * panelLocal;
`

const PANEL_FRAGMENT_HEAD = /* glsl */ `
  uniform vec3 uEdge;
  uniform float uGlow;
  varying vec3 vBary;
  varying float vLift;
`

const PANEL_FRAGMENT_EMISSIVE = /* glsl */ `
  // Distance to the nearest triangle edge, in screen pixels, so the lit bevel stays crisp at any size.
  vec3 edgeWidth = fwidth(vBary);
  vec3 edgeNear = smoothstep(vec3(0.0), edgeWidth * 1.3, vBary);
  float edgeLine = 1.0 - min(min(edgeNear.x, edgeNear.y), edgeNear.z);
  totalEmissiveRadiance += uEdge * uGlow * (edgeLine * 1.5 + vLift * 0.05);
`

type ShellUniforms = {
  uShatter: { value: number }
  uTime: { value: number }
  uGlow: { value: number }
  uEdge: { value: THREE.Color }
  uRayOrigin: { value: THREE.Vector3 }
  uRayDir: { value: THREE.Vector3 }
  uHover: { value: number }
}

function shellMaterial(shatter: number) {
  const uniforms: ShellUniforms = {
    uShatter: { value: shatter },
    uTime: { value: 0 },
    uGlow: { value: POSES[0].glow },
    uEdge: { value: new THREE.Color(POSES[0].color) },
    uRayOrigin: { value: new THREE.Vector3(0, 0, 10) },
    uRayDir: { value: new THREE.Vector3(0, 0, -1) },
    uHover: { value: 0 },
  }

  // Dark polished metal under a clear coat: mostly black, with sharp reflections of the studio lights.
  const material = new THREE.MeshPhysicalMaterial({
    color: '#3a403d',
    metalness: 1,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  })
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PANEL_VERTEX_HEAD}`)
      .replace('#include <beginnormal_vertex>', PANEL_VERTEX_NORMAL)
      .replace('#include <begin_vertex>', PANEL_VERTEX_POSITION)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PANEL_FRAGMENT_HEAD}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${PANEL_FRAGMENT_EMISSIVE}`,
      )
  }
  return material
}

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
  // Without shared vertices this gives every panel one flat normal, so each reflects as a facet.
  geometry.computeVertexNormals()
  return geometry
}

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

function Shell() {
  const group = useRef<THREE.Group>(null!)
  const shell = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>>(null!)
  const rings = useRef<THREE.Group>(null!)
  const light = useRef<THREE.PointLight>(null!)
  const coreMaterial = useRef<THREE.MeshBasicMaterial>(null!)
  const haloMaterial = useRef<THREE.SpriteMaterial>(null!)
  const ringMaterials = useRef<THREE.MeshBasicMaterial[]>([])

  const geometry = useMemo(() => shellGeometry(), [])
  const colors = useMemo(() => POSES.map((p) => new THREE.Color(p.color)), [])
  // On load the shell starts as scattered panels and pulls itself together.
  const intro = useMemo(
    () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.15),
    [],
  )
  const material = useMemo(() => shellMaterial(POSES[0].shatter + intro), [intro])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => geometry.dispose(), [geometry])
  const halo = useMemo(() => haloTexture(), [])
  useEffect(() => () => halo.dispose(), [halo])

  const scratchRef = useRef({
    color: new THREE.Color(),
    lastY: 0,
    speed: 0,
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    ray: new THREE.Ray(),
    inverse: new THREE.Matrix4(),
  })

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
    const scale = THREE.MathUtils.lerp(a.scale, b.scale, t) * (narrow ? 0.42 : 1)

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
    rings.current.rotation.z += dt * 0.1
    rings.current.rotation.x += dt * 0.06

    const u = shell.current.material.userData.uniforms as ShellUniforms
    const glow = narrow
      ? THREE.MathUtils.lerp(a.narrowGlow, b.narrowGlow, t)
      : THREE.MathUtils.lerp(a.glow, b.glow, t)
    const opening = intro * (1 - smooth(THREE.MathUtils.clamp((state.clock.elapsedTime - 0.4) / 2.2, 0, 1)))
    const shatter =
      THREE.MathUtils.lerp(a.shatter, b.shatter, t) * (narrow ? 0.55 : 1) +
      scratch.speed * 0.12 +
      opening
    u.uTime.value = state.clock.elapsedTime
    u.uShatter.value = THREE.MathUtils.damp(u.uShatter.value, shatter, 5, dt)
    u.uGlow.value = THREE.MathUtils.damp(u.uGlow.value, glow, 4, dt)

    // Hand the shader the pointer's ray in the shell's own space, so the test there is a plain distance.
    scratch.raycaster.setFromCamera(scratch.ndc.set(pointerState.x, pointerState.y), state.camera)
    scratch.inverse.copy(shell.current.matrixWorld).invert()
    scratch.ray.copy(scratch.raycaster.ray).applyMatrix4(scratch.inverse)
    u.uRayOrigin.value.lerp(scratch.ray.origin, 1 - Math.exp(-10 * dt))
    u.uRayDir.value.lerp(scratch.ray.direction, 1 - Math.exp(-10 * dt)).normalize()
    u.uHover.value = THREE.MathUtils.damp(u.uHover.value, pointerState.active ? 1 : 0, 4, dt)

    const edge = u.uEdge.value
    edge.lerp(scratch.color.lerpColors(colors[i], colors[i + 1], t), 1 - Math.exp(-4 * dt))

    // The same brightness dims the reflections, the seams, the core and its light together.
    const brightness = u.uGlow.value
    state.scene.environmentIntensity = brightness
    coreMaterial.current.color.copy(edge).multiplyScalar(1.5 * brightness)
    haloMaterial.current.color.copy(edge)
    haloMaterial.current.opacity = 0.55 * brightness
    light.current.color.copy(edge)
    light.current.intensity = 8 * brightness
    ringMaterials.current.forEach((ring, n) => {
      ring.opacity = (n === 0 ? 0.32 : 0.16) * brightness
    })
  })

  return (
    <group ref={group} position={POSES[0].position} scale={POSES[0].scale}>
      <mesh ref={shell} geometry={geometry} material={material} />

      {/* What the shell protects: a light that leaks through the seams and floods out when it breaks open. */}
      <mesh>
        <sphereGeometry args={[0.13, 32, 32]} />
        <meshBasicMaterial ref={coreMaterial} color={POSES[0].color} />
      </mesh>
      <sprite scale={1.5}>
        <spriteMaterial
          ref={haloMaterial}
          map={halo}
          color={POSES[0].color}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight ref={light} color={POSES[0].color} intensity={8} decay={2} />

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
              color="#dfe8e2"
            />
          </mesh>
        ))}
      </group>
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
    gl_PointSize = min(uSize * aScale / -mv.z, uSize * 0.22);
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
      uSize: { value: 38 },
      uColor: { value: new THREE.Color('#aab8b0') },
    }),
    [],
  )

  const material = useRef<THREE.ShaderMaterial>(null!)

  useFrame((state) => {
    const u = material.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uSize.value = 38 * state.viewport.dpr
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
      <Dust count={dust} />
    </group>
  )
}

/** Studio lighting for the metal to reflect: a few bright panels in a dark room, baked once. */
function Studio() {
  const gl = useThree((state) => state.gl)

  const environment = useMemo(() => {
    const room = new THREE.Scene()
    const plane = new THREE.PlaneGeometry(1, 1)
    const materials: THREE.Material[] = []
    const panel = (
      intensity: number,
      position: [number, number, number],
      size: [number, number],
      color = '#ffffff',
    ) => {
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
      material.color.set(color).multiplyScalar(intensity)
      materials.push(material)
      const mesh = new THREE.Mesh(plane, material)
      mesh.position.set(...position)
      mesh.scale.set(size[0], size[1], 1)
      mesh.lookAt(0, 0, 0)
      room.add(mesh)
    }

    panel(3, [-5, 6, 5], [7, 5]) // key, high and to the left
    panel(11, [7, 1, 3], [0.9, 9]) // tall strip, for a sharp streak on the right
    panel(3, [1, -3, 8], [9, 1.2], '#dff5ea') // low strip in front
    panel(2.5, [0, 3, -8], [12, 4], '#cfe3ff') // cool rim from behind
    panel(0.25, [0, -7, 0], [14, 14]) // faint floor bounce

    const pmrem = new THREE.PMREMGenerator(gl)
    const target = pmrem.fromScene(room, 0.02)
    pmrem.dispose()
    plane.dispose()
    materials.forEach((material) => material.dispose())
    return target
  }, [gl])

  useEffect(() => () => environment.dispose(), [environment])

  return <primitive object={environment.texture} attach="environment" />
}

/** Renders through a bloom pass, so the light in the seams and the hottest reflections glow. */
function Effects() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)

  const composer = useMemo(() => {
    // Half-float keeps values above 1 for the bloom to pick up; the samples keep edges antialiased.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
    const composer = new EffectComposer(gl, target)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.6, 0.95))
    composer.addPass(new OutputPass())
    return composer
  }, [gl, scene, camera])

  useEffect(() => {
    composer.setPixelRatio(dpr)
    composer.setSize(size.width, size.height)
  }, [composer, size, dpr])

  useEffect(() => () => composer.dispose(), [composer])

  // A positive priority tells React Three Fiber to stop rendering by itself and leave it to this.
  useFrame(() => composer.render(), 1)

  return null
}

export default function Scene({ onReady }: { onReady?: () => void }) {
  const small = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 7], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <color attach="background" args={[INK]} />
      <fog attach="fog" args={[INK, 9, 30]} />
      <Studio />
      <Shell />
      <World dust={small ? 260 : 620} />
      <Effects />
    </Canvas>
  )
}
