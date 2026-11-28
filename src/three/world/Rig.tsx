import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { session, spin } from '../../lib/session'
import { setTravel } from '../../lib/sound'
import { pointerState } from '../../lib/store'
import { NARROW_DISTANCE, pace, type Shot, SHOTS, smooth, updatePace } from '../journey'

const UP = new THREE.Vector3(0, 1, 0)

/** How far to the side the camera swings to get round an object it is leaving. */
const CLEARANCE = 6.5

const signed = (n: number, digits: number) =>
  (n < 0 ? '\u2212' : '+') + Math.abs(n).toFixed(1).padStart(digits, '0')

/** Moves the camera along the flight as the page scrolls. */
export function Rig() {
  // Until the visitor enters, the camera waits high and far back. Then it settles into the first shot.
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
    last: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    roll: 0,
    frame: 0,
    readouts: null as Record<string, HTMLElement | null> | null,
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
      s.a.add(s.targetA)
      s.b.add(s.targetB)
      if (to.via) {
        // Through a gap: bend the path so that its midpoint is the middle of the gap.
        s.bend.fromArray(to.via).multiplyScalar(2).addScaledVector(s.a, -0.5).addScaledVector(s.b, -0.5)
      } else {
        // Out to one side of the object being left, then on to the next.
        s.bend.set(Math.sign(from.from[0] || 1) * CLEARANCE, 1.2, -4).add(s.targetA)
      }
      const u = 1 - t
      s.a.multiplyScalar(u * u).addScaledVector(s.bend, 2 * u * t).addScaledVector(s.b, t * t)
    }
    s.targetA.lerp(s.targetB, t)
    frame(from, s.shiftA).lerp(frame(to, s.shiftB), t)

    const since = session.entered ? (performance.now() - session.enteredAt) / 1000 : 0
    const settle = intro * (1 - smooth(THREE.MathUtils.clamp((since - 0.2) / 3.6, 0, 1)))
    if (settle > 0) {
      s.a.sub(s.targetA).multiplyScalar(1 + settle * 2.2).add(s.targetA)
      s.a.y += settle * 9
    }

    if (!s.started) {
      s.started = true
      s.position.copy(s.a)
      s.last.copy(s.a)
      s.target.copy(s.targetA)
      s.shift.copy(s.shiftA)
    }
    // The camera trails a little behind the scroll, which takes the edges off its movement.
    const ease = 1 - Math.exp(-4.5 * dt)
    s.position.lerp(s.a, ease)
    s.target.lerp(s.targetA, ease)
    s.shift.lerp(s.shiftA, ease)

    // How fast, and which way, the camera is going: the streaks, the wind and the lens all follow it.
    s.velocity.subVectors(s.position, s.last).divideScalar(Math.max(dt, 1e-3))
    s.last.copy(s.position)
    const speed = s.velocity.length()
    pace.travel = THREE.MathUtils.damp(pace.travel, THREE.MathUtils.smoothstep(speed, 1.5, 24), 6, dt)
    if (speed > 0.5) pace.heading.copy(s.velocity).divideScalar(speed)
    pace.focus = s.position.distanceTo(s.target)
    setTravel(session.entered ? pace.travel : 0)
    spin.velocity *= Math.exp(-(spin.dragging ? 10 : 2) * dt)

    camera.position.copy(s.position)
    camera.lookAt(s.target)
    // Lean toward the pointer, still looking at the same thing.
    s.right.setFromMatrixColumn(camera.matrixWorld, 0)
    camera.position.addScaledVector(s.right, pointerState.x * 0.4).addScaledVector(UP, pointerState.y * 0.25)
    camera.lookAt(s.target)
    // Bank into turns, like something that flies.
    const sideways = s.velocity.dot(s.right)
    s.roll = THREE.MathUtils.damp(s.roll, THREE.MathUtils.clamp(-sideways * 0.012, -0.22, 0.22), 3, dt)
    camera.rotateZ(s.roll)

    // The view widens at speed.
    camera.fov = THREE.MathUtils.damp(camera.fov, 38 + pace.travel * 9 + pace.speed * 3, 4, dt)
    const { width, height } = state.size
    camera.setViewOffset(width, height, -s.shift.x * width, s.shift.y * height, width, height)
    // The objects aim rays through the camera later in this same frame, so it has to be final now.
    camera.updateMatrixWorld()

    // The readouts at the edge of the screen.
    if (s.frame++ % 5 === 0) {
      s.readouts ??= Object.fromEntries(
        ['x', 'y', 'z', 'vel'].map((name) => [name, document.querySelector<HTMLElement>(`[data-hud="${name}"]`)]),
      )
      const r = s.readouts
      if (r.x) r.x.textContent = signed(s.position.x, 5)
      if (r.y) r.y.textContent = signed(s.position.y, 5)
      if (r.z) r.z.textContent = signed(s.position.z, 5)
      if (r.vel) r.vel.textContent = speed.toFixed(1).padStart(4, '0')
    }
  })

  return null
}
