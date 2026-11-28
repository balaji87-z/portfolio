import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { formAt, pace, solidAt } from '../journey'

const WIDTH = 5.6
const HEIGHT = 3.5
/** Seconds each picture is shown for, and how long the change takes. */
const HOLD = 4.2
const FADE = 0.9

/**
 * A screen floating in the scene, showing either a set of pictures in turn or something drawn
 * for it. It turns to face `toward`, which is where the camera stands to look at it.
 */
export function Screen({
  at,
  stage,
  toward,
  color,
  images,
  draw,
}: {
  at: [number, number, number]
  /** The stop this screen belongs to. It is only there while the camera is at or near that stop. */
  stage: number
  toward: [number, number, number]
  color: string
  images?: string[]
  /** Draws the screen's contents on a canvas, for a screen with no pictures. */
  draw?: (context: CanvasRenderingContext2D, width: number, height: number) => void
}) {
  const group = useRef<THREE.Group>(null!)
  const front = useRef<THREE.MeshBasicMaterial>(null!)
  const back = useRef<THREE.MeshBasicMaterial>(null!)

  const textures = useMemo(() => {
    if (images) {
      const loader = new THREE.TextureLoader()
      return images.map((url) => {
        const texture = loader.load(url)
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 4
        return texture
      })
    }
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 1000
    draw?.(canvas.getContext('2d')!, canvas.width, canvas.height)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return [texture]
  }, [images, draw])
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures])

  // The fonts the drawing uses may arrive after it was first drawn.
  useEffect(() => {
    if (!draw) return
    let live = true
    void document.fonts.ready.then(() => {
      if (!live) return
      const texture = textures[0] as THREE.CanvasTexture
      const canvas = texture.image as HTMLCanvasElement
      const context = canvas.getContext('2d')!
      context.clearRect(0, 0, canvas.width, canvas.height)
      draw(context, canvas.width, canvas.height)
      texture.needsUpdate = true
    })
    return () => {
      live = false
    }
  }, [draw, textures])

  const glow = useMemo(() => new THREE.Color(color).multiplyScalar(1.2), [color])

  useFrame((state) => {
    const time = state.clock.elapsedTime
    const g = group.current
    g.position.y = at[1] + Math.sin(time * 0.6) * 0.07
    const here = 1 - THREE.MathUtils.smoothstep(Math.abs(pace.at - stage), 0.5, 0.92)
    g.scale.setScalar(Math.max(0.001, solidAt(formAt(g, state)) * here))

    if (textures.length > 1) {
      const turn = Math.floor(time / HOLD)
      const within = time - turn * HOLD
      const next = textures[(turn + 1) % textures.length]
      const current = textures[turn % textures.length]
      if (back.current.map !== current) back.current.map = current
      if (front.current.map !== next) front.current.map = next
      front.current.opacity = THREE.MathUtils.smoothstep(within, HOLD - FADE, HOLD)
    }
  })

  return (
    <group ref={group} position={at} rotation={[0, Math.atan2(toward[0], toward[2]), 0]}>
      {/* A hairline of light round the edge, then the housing, then the picture. */}
      <mesh position={[0, 0, -0.07]}>
        <planeGeometry args={[WIDTH + 0.34, HEIGHT + 0.34]} />
        <meshBasicMaterial color={glow} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[WIDTH + 0.28, HEIGHT + 0.28, 0.08]} />
        <meshBasicMaterial color="#070a09" />
      </mesh>
      <mesh>
        <planeGeometry args={[WIDTH, HEIGHT]} />
        <meshBasicMaterial ref={back} map={textures[0]} color="#c9cfcc" />
      </mesh>
      {textures.length > 1 && (
        <mesh position={[0, 0, 0.004]}>
          <planeGeometry args={[WIDTH, HEIGHT]} />
          <meshBasicMaterial ref={front} map={textures[1]} color="#c9cfcc" transparent opacity={0} />
        </mesh>
      )}
      {/* A thin line of light down to the floor, as if it were projected from there. */}
      <mesh position={[0, -(HEIGHT / 2 + at[1]) / 2, -0.05]}>
        <cylinderGeometry args={[0.012, 0.012, at[1] - HEIGHT / 2, 6]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} />
      </mesh>
    </group>
  )
}
