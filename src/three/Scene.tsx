import { Canvas, useThree } from '@react-three/fiber'
import { type ReactNode, useEffect, useMemo, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { breakSection } from '../content'
import { qualityTier, TIERS, watchQuality } from '../lib/quality'
import { drawResults } from './chart'
import { Effects, Governor } from './Effects'
import { AMBER, GREEN, RED, SCREENS, SHOTS, SITES, STAGE } from './journey'
import { Portal } from './objects/Portal'
import { Range } from './objects/Range'
import { Shell } from './objects/Shell'
import { Shield } from './objects/Shield'
import { Stack } from './objects/Stack'
import { Screen } from './parts/Screen'

import { CursorLight } from './world/CursorLight'
import { Fortress } from './world/Fortress'
import { HAZE, Sky, Snow, Terrain } from './world/Landscape'
import { Rig } from './world/Rig'
import { Streaks } from './world/Streaks'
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

export default function Scene({ onReady }: { onReady?: () => void }) {
  const tier = useSyncExternalStore(watchQuality, qualityTier)
  const images = useMemo(() => breakSection.proof.images.map((path) => import.meta.env.BASE_URL + path), [])
  const video = useMemo(
    () => ({
      src: import.meta.env.BASE_URL + breakSection.proof.video.src,
      webm: import.meta.env.BASE_URL + breakSection.proof.video.webm,
      poster: import.meta.env.BASE_URL + breakSection.proof.video.poster,
    }),
    [],
  )

  return (
    <Canvas
      dpr={1}
      camera={{ fov: 38, near: 0.1, far: 420 }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      onCreated={onReady}
    >
      <color attach="background" args={[HAZE]} />
      <fog attach="fog" args={[HAZE, 14, 190]} />
      <Rig />
      <Governor />

      <Sky />
      <Terrain />
      <Fortress />
      <Snow count={Math.round(1100 * TIERS[tier].density)} />
      <Streaks />
      <CursorLight />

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

        {/* Proof: the range's own pages, and the firewall's measured baseline. */}
        <Screen at={SCREENS.zap} stage={STAGE.breakProof} toward={SHOTS[STAGE.breakProof].from} color={RED} images={images} video={video} />
        <Screen at={SCREENS.kortex} stage={STAGE.secureProof} toward={SHOTS[STAGE.secureProof].from} color={GREEN} draw={drawResults} />
      </Studio>

      <Effects />
    </Canvas>
  )
}
