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
  video,
  draw,
}: {
  at: [number, number, number]
  /** The stop this screen belongs to. It is only there while the camera is at or near that stop. */
  stage: number
  toward: [number, number, number]
  color: string
  images?: string[]
  /** A recording to play while the camera is here, and the still to show until it does. */
  video?: { src: string; webm: string; poster: string }
  /** Draws the screen's contents on a canvas, for a screen with no pictures. */
  draw?: (context: CanvasRenderingContext2D, width: number, height: number) => void
}) {
  const group = useRef<THREE.Group>(null!)
  const front = useRef<THREE.MeshBasicMaterial>(null!)
  const back = useRef<THREE.MeshBasicMaterial>(null!)

  const textures = useMemo(() => {
    if (images) {
      const loader = new THREE.TextureLoader()
      return (video ? [video.poster] : images).map((url) => {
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
  }, [images, video, draw])
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures])

  // The recording is only fetched once the camera first comes near, and only plays while it is here.
  const film = useRef<{ element: HTMLVideoElement; texture: THREE.VideoTexture; playing: boolean; shown: boolean } | null>(null)
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useEffect(
    () => () => {
      film.current?.element.pause()
      film.current?.element.removeAttribute('src')
      film.current?.texture.dispose()
      film.current = null
    },
    [video],
  )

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

    if (video && !still) {
      if (!film.current && here > 0) {
        const element = document.createElement('video')
        element.src = element.canPlayType('video/mp4; codecs="avc1.640028"') ? video.src : video.webm
        element.muted = true
        element.loop = true
        element.playsInline = true
        element.preload = 'auto'
        const texture = new THREE.VideoTexture(element)
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 4
        film.current = { element, texture, playing: false, shown: false }
      }
      const reel = film.current
      if (reel) {
        const play = here > 0.5
        if (play !== reel.playing) {
          reel.playing = play
          if (play) {
            reel.element.currentTime = 0
            // A browser may refuse to play; the still stays up if it does.
            void reel.element.play().catch(() => {})
          } else reel.element.pause()
        }
        if (!reel.shown && reel.playing && reel.element.readyState >= 2 && reel.element.currentTime > 0) {
          reel.shown = true
          back.current.map = reel.texture
          back.current.needsUpdate = true
        }
      }
    }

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
