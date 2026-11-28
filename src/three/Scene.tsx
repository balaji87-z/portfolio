import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { type ReactNode, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { AMBER, GREEN, RED, SITES } from './journey'
import { Portal } from './objects/Portal'
import { Range } from './objects/Range'
import { Shell } from './objects/Shell'
import { Shield } from './objects/Shield'
import { Stack } from './objects/Stack'

import { HAZE, Sky, Snow, Terrain } from './world/Landscape'
import { Rig } from './world/Rig'
import { Site } from './world/Site'
import { StudioLight } from './studio'

/** Studio lighting for the metal to reflect: a few bright panels in a dark room, baked once. */
function Studio({ children }: { children: ReactNode }) {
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

  return (
    <StudioLight value={environment.texture}>
      <primitive object={environment.texture} attach="environment" />
      {children}
    </StudioLight>
  )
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
      camera={{ fov: 38, near: 0.1, far: 420 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <color attach="background" args={[HAZE]} />
      <fog attach="fog" args={[HAZE, 14, 190]} />
      <Rig />

      <Sky />
      <Terrain />
      <Snow count={small ? 500 : 1100} />

      {/* One object per chapter, in the order the camera reaches them. */}
      <Studio>
      <Site at={SITES.shell} color={GREEN}>
        <Shell />
      </Site>
      <Site at={SITES.range} color={RED}>
        <Range />
      </Site>
      <Site at={SITES.stack} color={AMBER}>
        <Stack />
      </Site>
      <Site at={SITES.shield} color={GREEN}>
        <Shield />
      </Site>
      <Site at={SITES.portal} color={GREEN} plinth={false}>
        <Portal />
      </Site>
      </Studio>

      <Effects />
    </Canvas>
  )
}
