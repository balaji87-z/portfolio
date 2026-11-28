import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { quality, qualityTier, setTier, type Tier, TIERS, watchQuality } from '../lib/quality'
import { session } from '../lib/session'
import { FocusPass } from './focus'
import { pace } from './journey'

/**
 * Draws the scene through the post-processing the current quality allows: depth of field on
 * arrival, then bloom so the light in the seams and the hottest reflections glow.
 */
export function Effects() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const setDpr = useThree((state) => state.setDpr)
  const tier = useSyncExternalStore(watchQuality, qualityTier)
  const level = TIERS[tier]

  useEffect(() => setDpr(Math.min(window.devicePixelRatio, level.dpr)), [setDpr, level])

  const { composer, focus } = useMemo(() => {
    // Half-float keeps values above 1 for the bloom to pick up; the samples keep edges antialiased.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: level.samples })
    if (level.focus) target.depthTexture = new THREE.DepthTexture(1, 1)
    const composer = new EffectComposer(gl, target)
    composer.addPass(new RenderPass(scene, camera))
    const focus = level.focus ? new FocusPass() : null
    if (focus) composer.addPass(focus)
    if (level.bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.6, 0.95))
    composer.addPass(new OutputPass())
    return { composer, focus }
  }, [gl, scene, camera, level])

  useEffect(() => {
    composer.setPixelRatio(dpr)
    composer.setSize(size.width, size.height)
  }, [composer, size, dpr])

  // The frame loop adjusts the lens every frame, which it may only do through a ref.
  const lensRef = useRef<FocusPass | null>(null)
  useEffect(() => {
    lensRef.current = focus
    return () => {
      focus?.dispose()
      composer.dispose()
    }
  }, [composer, focus])

  // A positive priority tells React Three Fiber to stop rendering by itself and leave it to this.
  useFrame((state, delta) => {
    const pass = lensRef.current
    if (pass) {
      const lens = state.camera as THREE.PerspectiveCamera
      const u = pass.uniforms
      u.uNear.value = lens.near
      u.uFar.value = lens.far
      u.uFocus.value = pace.focus
      // Sharp throughout while flying; the background softens once the camera has arrived.
      const settled = 1 - THREE.MathUtils.smoothstep(pace.travel, 0.04, 0.4)
      u.uAmount.value = THREE.MathUtils.damp(u.uAmount.value, settled * state.viewport.dpr, 3, Math.min(delta, 0.1))
      pass.enabled = u.uAmount.value > 0.02
    }
    composer.render()
  }, 1)

  return null
}

/** How long the frame rate has to stay low before the quality is stepped down, in seconds. */
const PATIENCE = 2.5
const TOO_SLOW = 34

/** Watches the frame rate and steps the quality down when the machine can't keep up. */
export function Governor() {
  const gl = useThree((state) => state.gl)
  const scratchRef = useRef({ frames: 0, time: 0, slow: 0, grace: 4, readout: null as HTMLElement | null })

  useEffect(() => {
    if (quality.locked) return
    // A browser drawing without a graphics card can only manage the simplest picture.
    const info = gl.getContext().getExtension('WEBGL_debug_renderer_info')
    const renderer = info ? String(gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    if (/swiftshader|llvmpipe|software/i.test(renderer)) setTier(0)
  }, [gl])

  useFrame((_, delta) => {
    const s = scratchRef.current
    // A long gap is a hidden tab or a stall while shaders compile, not a slow machine.
    if (delta > 0.3) return
    s.frames++
    s.time += delta
    if (s.time < 1) return

    const fps = s.frames / s.time
    quality.fps = fps
    s.readout ??= document.querySelector<HTMLElement>('[data-hud="fps"]')
    if (s.readout) s.readout.textContent = `${fps.toFixed(0)} fps \u00b7 q${quality.tier}`

    if (session.entered && !quality.locked && quality.tier > 0) {
      if (s.grace > 0) s.grace -= s.time
      else if (fps < TOO_SLOW) {
        s.slow += s.time
        if (s.slow >= PATIENCE) {
          setTier((quality.tier - 1) as Tier)
          s.slow = 0
          s.grace = 4
        }
      } else s.slow = 0
    }
    s.frames = 0
    s.time = 0
  })

  return null
}
