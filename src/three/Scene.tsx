import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { pointerState, scrollState } from '../lib/store'
import { CAMERA_Z, seeded, updatePace } from './journey'
import { Portal } from './objects/Portal'
import { Range } from './objects/Range'
import { Shell } from './objects/Shell'
import { Shield } from './objects/Shield'
import { Stack } from './objects/Stack'

const INK = '#060807'
/** How far the dust slides past the camera over the whole page. */
const TRAVEL = 20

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

/** The dust the camera flies through, and the camera's own slight lean toward the pointer. */
function World({ dust }: { dust: number }) {
  const group = useRef<THREE.Group>(null!)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    updatePace(dt)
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
      camera={{ position: [0, 0, CAMERA_Z], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <color attach="background" args={[INK]} />
      <fog attach="fog" args={[INK, 9, 30]} />
      <Studio />
      <World dust={small ? 260 : 620} />
      {/* One object per chapter, in the order the page flies past them. */}
      <Shell />
      <Range />
      <Stack />
      <Shield />
      <Portal />
      <Effects />
    </Canvas>
  )
}
