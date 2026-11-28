import { useFrame } from '@react-three/fiber'
import { type RefObject, use, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { qualityTier, TIERS, watchQuality } from '../../lib/quality'
import { seeded } from '../journey'
import { StudioLight } from '../studio'

type Piece = {
  home: THREE.Vector3
  /** Which way the tile faces when the case is closed, and its width, height and thickness. */
  facing: THREE.Quaternion
  size: THREE.Vector3
  out: THREE.Vector3
  axis: THREE.Vector3
  turn: number
}

const THICK = 0.05
const X = new THREE.Vector3(1, 0, 0)
const Y = new THREE.Vector3(0, 1, 0)

/** The six sides of the case: which way each faces, and which of the case's dimensions it spans. */
const SIDES = [
  { normal: [0, 0, 1], turn: new THREE.Quaternion(), across: 0, up: 1, deep: 2 },
  { normal: [0, 0, -1], turn: new THREE.Quaternion().setFromAxisAngle(Y, Math.PI), across: 0, up: 1, deep: 2 },
  { normal: [1, 0, 0], turn: new THREE.Quaternion().setFromAxisAngle(Y, Math.PI / 2), across: 2, up: 1, deep: 0 },
  { normal: [-1, 0, 0], turn: new THREE.Quaternion().setFromAxisAngle(Y, -Math.PI / 2), across: 2, up: 1, deep: 0 },
  { normal: [0, 1, 0], turn: new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2), across: 0, up: 2, deep: 1 },
  { normal: [0, -1, 0], turn: new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2), across: 0, up: 2, deep: 1 },
] as const

/**
 * A glass case around an object, made of separate panes. `open` says how far the panes have
 * come away: 0 is a sealed case, 1 is fully open.
 */
export function GlassCase({
  size,
  panes,
  open,
  tint,
  vanish = false,
  seed = 3,
}: {
  size: [number, number, number]
  /** Panes along each edge of each side. */
  panes: number
  open: RefObject<number>
  tint: string
  /** Whether the panes shrink away to nothing once the case is fully open. */
  vanish?: boolean
  seed?: number
}) {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const tier = useSyncExternalStore(watchQuality, qualityTier)
  const real = TIERS[tier].glass
  const studio = use(StudioLight)

  const layout = useMemo(() => {
    const random = seeded(seed)
    const list: Piece[] = []
    for (const side of SIDES) {
      const normal = new THREE.Vector3(...side.normal)
      const across = new THREE.Vector3(1, 0, 0).applyQuaternion(side.turn)
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(side.turn)
      const width = size[side.across] / panes
      const height = size[side.up] / panes
      for (let a = 0; a < panes; a++) {
        for (let b = 0; b < panes; b++) {
          const home = normal
            .clone()
            .multiplyScalar(size[side.deep] / 2)
            .addScaledVector(across, (a - (panes - 1) / 2) * width)
            .addScaledVector(up, (b - (panes - 1) / 2) * height)
          const jitter = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5)
          list.push({
            home,
            facing: side.turn,
            size: new THREE.Vector3(width * 0.985, height * 0.985, THICK),
            // Mostly straight out from its side, and away from the middle of it.
            out: normal
              .clone()
              .addScaledVector(home.clone().normalize(), 0.8)
              .addScaledVector(jitter, 0.9)
              .normalize()
              .multiplyScalar(1.3 + random() * 2.6),
            axis: jitter.clone().normalize(),
            turn: (random() - 0.5) * 4.5,
          })
        }
      }
    }
    return list
  }, [panes, size, seed])

  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  useEffect(() => () => geometry.dispose(), [geometry])

  // Real glass bends what is behind it, which means drawing the scene a second time. Where
  // that is too costly it is a clear pane that only reflects.
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: tint,
        roughness: 0.04,
        metalness: 0,
        // Given the studio lighting itself, so that its reflections can be turned down: a
        // pane that mirrors a studio light head-on would turn solid white.
        envMap: studio,
        envMapIntensity: 0.16,
        ...(real
          ? { transmission: 1, thickness: 0.25, ior: 1.45 }
          : { transparent: true, opacity: 0.13, depthWrite: false }),
      }),
    [real, tint, studio],
  )
  useEffect(() => () => material.dispose(), [material])

  const scratchRef = useRef({
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
    scale: new THREE.Vector3(),
    world: new THREE.Vector3(),
    frames: 0,
  })

  useFrame((state) => {
    const s = scratchRef.current
    const amount = THREE.MathUtils.clamp(open.current ?? 0, 0, 1)
    const time = state.clock.elapsedTime
    // Out of sight, or gone: don't make the renderer draw the scene twice for nothing.
    const distance = state.camera.position.distanceTo(mesh.current.getWorldPosition(s.world))
    // The first frames draw it wherever it is, so its shader is ready before it is needed.
    mesh.current.visible = s.frames++ < 3 || (distance < 46 && !(vanish && amount >= 1))
    if (!mesh.current.visible) return

    const shrink = vanish ? 1 - THREE.MathUtils.smoothstep(amount, 0.55, 1) : 1
    layout.forEach((piece, i) => {
      const drift = amount * (1 + 0.05 * Math.sin(time * 0.6 + i * 1.7))
      s.position.copy(piece.home).addScaledVector(piece.out, drift)
      s.rotation.setFromAxisAngle(piece.axis, amount * piece.turn).multiply(piece.facing)
      s.scale.copy(piece.size).multiplyScalar(shrink)
      mesh.current.setMatrixAt(i, s.matrix.compose(s.position, s.rotation, s.scale))
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geometry, material, layout.length]} frustumCulled={false} />
}
