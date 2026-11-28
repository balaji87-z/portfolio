import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointerState } from '../../lib/store'
import { NARROW_DISTANCE, pace, type Shot, SHOTS, smooth, updatePace } from '../journey'

const UP = new THREE.Vector3(0, 1, 0)

/** How far to the side the camera swings to get round an object it is leaving. */
const CLEARANCE = 6.5

/** Moves the camera along the flight as the page scrolls. */
export function Rig() {
  // On load the camera starts high and far back and settles into the first shot.
  const intro = useMemo(
    () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1),
    [],
  )

  const scratchRef = useRef({
    started: false,
    position: new THREE.Vector3(),
    target: new THREE.Vector3(),
    shift: new THREE.Vector2(),
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
    bend: new THREE.Vector3(),
    targetA: new THREE.Vector3(),
    targetB: new THREE.Vector3(),
    shiftA: new THREE.Vector2(),
    shiftB: new THREE.Vector2(),
    right: new THREE.Vector3(),
  })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const s = scratchRef.current
    const camera = state.camera as THREE.PerspectiveCamera
    updatePace(dt)

    const narrow = state.size.width < state.size.height
    const i = Math.min(SHOTS.length - 2, Math.floor(pace.at))
    const t = pace.at - i
    const from = SHOTS[i]
    const to = SHOTS[i + 1]

    const stand = (shot: Shot, out: THREE.Vector3) =>
      out.fromArray(shot.from).multiplyScalar(narrow ? (shot.narrowDistance ?? NARROW_DISTANCE) : 1)
    const frame = (shot: Shot, out: THREE.Vector2) =>
      out.fromArray(narrow ? (shot.narrowShift ?? [0, 0.2]) : shot.shift)

    s.targetA.fromArray(from.target)
    s.targetB.fromArray(to.target)
    stand(from, s.a)
    stand(to, s.b)

    if (from.target === to.target) {
      // Two shots of the same object: swing round it rather than cutting straight across.
      const radius = THREE.MathUtils.lerp(s.a.length(), s.b.length(), t)
      const angle = s.a.angleTo(s.b)
      s.bend.crossVectors(s.a, s.b).normalize()
      s.a.applyAxisAngle(s.bend, angle * t).setLength(radius).add(s.targetA)
    } else {
      // On to the next object: out to one side of the one being left, then down the valley.
      s.bend.set(Math.sign(s.a.x || 1) * CLEARANCE, 1.2, -4).add(s.targetA)
      s.a.add(s.targetA)
      s.b.add(s.targetB)
      const u = 1 - t
      s.a.multiplyScalar(u * u).addScaledVector(s.bend, 2 * u * t).addScaledVector(s.b, t * t)
    }
    s.targetA.lerp(s.targetB, t)
    frame(from, s.shiftA).lerp(frame(to, s.shiftB), t)

    const settle = intro * (1 - smooth(THREE.MathUtils.clamp((state.clock.elapsedTime - 0.3) / 3.4, 0, 1)))
    if (settle > 0) {
      s.a.sub(s.targetA).multiplyScalar(1 + settle * 1.5).add(s.targetA)
      s.a.y += settle * 7
    }

    if (!s.started) {
      s.started = true
      s.position.copy(s.a)
      s.target.copy(s.targetA)
      s.shift.copy(s.shiftA)
    }
    // The camera trails a little behind the scroll, which takes the edges off its movement.
    const ease = 1 - Math.exp(-4.5 * dt)
    s.position.lerp(s.a, ease)
    s.target.lerp(s.targetA, ease)
    s.shift.lerp(s.shiftA, ease)

    camera.position.copy(s.position)
    camera.lookAt(s.target)
    // Lean toward the pointer, still looking at the same thing.
    s.right.setFromMatrixColumn(camera.matrixWorld, 0)
    camera.position.addScaledVector(s.right, pointerState.x * 0.4).addScaledVector(UP, pointerState.y * 0.25)
    camera.lookAt(s.target)

    // The view widens a little at speed.
    camera.fov = THREE.MathUtils.damp(camera.fov, 38 + pace.speed * 6, 4, dt)
    const { width, height } = state.size
    camera.setViewOffset(width, height, -s.shift.x * width, s.shift.y * height, width, height)
  })

  return null
}
