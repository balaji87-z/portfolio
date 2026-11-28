import type { RootState } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState } from '../lib/store'

// The page is one flight: up a valley to a fortress, through its wall, across the hall inside
// and into the vault at the far end. The objects stand at fixed places along the way, and
// scrolling moves the camera from one camera position (a "shot") to the next. There is one shot
// per `data-stage` element on the page, in page order.

export const GREEN = '#52f59b'
export const RED = '#ff4d5e'
export const AMBER = '#ffb547'

/** Index of each `data-stage` element. */
export const STAGE = {
  hero: 0,
  break: 1,
  breakBody: 2,
  breakProof: 3,
  build: 4,
  buildBody: 5,
  secure: 6,
  secureBody: 7,
  secureProof: 8,
  about: 9,
  contact: 10,
} as const

type Vec3 = [number, number, number]

/** Where each object stands. The ground is at y = 0 and the flight runs toward -z. */
export const SITES = {
  shell: [0, 3.4, 0],
  range: [7, 3.5, -62],
  stack: [-6, 3.3, -134],
  shield: [0, 3.9, -198],
  portal: [0, 5.4, -258],
} satisfies Record<string, Vec3>

/** The floating screens that show each project's proof. */
export const SCREENS = {
  zap: [9, 5.4, -98],
  kortex: [-9.5, 5.2, -203],
} satisfies Record<string, Vec3>

/** The fortress. Its outer wall crosses the valley just behind the first project. */
export const FORT = {
  wallZ: -74,
  /** Where the wall is blown open, and how wide. The camera flies through the middle of it. */
  breach: [9.5, 5, -74] as Vec3,
  breachRadius: 8,
  halfWidth: 40,
  /** The wall at the far end of the hall, with the vault door in it. */
  vaultZ: -216,
  door: [0, 6.6, -216] as Vec3,
  doorRadius: 6.6,
  /** The round chamber behind the door. */
  chamber: [0, 0, -254] as Vec3,
  chamberRadius: 38,
}

export type Shot = {
  /** What the camera looks at. */
  target: Vec3
  /** Where the camera is, relative to the target. */
  from: Vec3
  /**
   * Moves the target off the middle of the screen, as a fraction of the screen's width and height.
   * [0.2, 0] puts it right of centre, leaving the left for copy.
   */
  shift: [number, number]
  /** The same for portrait screens, where the copy sits below the object. */
  narrowShift?: [number, number]
  /** On portrait screens the camera stands this many times further back, so the object fits the width. */
  narrowDistance?: number
  /** A point the camera passes through on its way here, such as a hole in a wall. */
  via?: Vec3
}

export const SHOTS: Shot[] = [
  { target: SITES.shell, from: [-2.6, 0.5, 7.4], shift: [0.2, 0.02] },
  // Break: the block in its glass, against the wall. Then round to the other side as it bursts
  // and takes the wall with it.
  { target: SITES.range, from: [-3.6, 0.9, 8.8], shift: [0.2, 0.02] },
  { target: SITES.range, from: [3.2, 0.5, 7.8], shift: [0, 0.03], narrowShift: [0, 0.37], narrowDistance: 2.7 },
  // Through the hole to the screen showing the range itself.
  { target: SCREENS.zap, from: [-2.9, -0.5, 8.5], shift: [0.14, 0], narrowShift: [0, 0.24], narrowDistance: 2.5, via: FORT.breach },
  // Build: looking down on the loose layers, then level with the finished stack.
  { target: SITES.stack, from: [3.6, 2.6, 8.2], shift: [0.2, 0.02] },
  { target: SITES.stack, from: [-2.6, 1.3, 7.2], shift: [0.23, 0.02], narrowShift: [0, 0.33], narrowDistance: 2.3 },
  // Secure: low and to one side while the gate is open, then square on once it has closed.
  { target: SITES.shield, from: [-4.4, -0.8, 8.2], shift: [0.2, 0.02] },
  { target: SITES.shield, from: [1.6, 0.3, 8], shift: [0, 0.03], narrowShift: [0, 0.37], narrowDistance: 2.7 },
  { target: SCREENS.kortex, from: [3.1, -0.4, 8.5], shift: [0.14, 0], narrowShift: [0, 0.24], narrowDistance: 2.5 },
  // Through the vault door. The rings from one side, then straight on so they frame the headline.
  { target: SITES.portal, from: [-7.5, 0.2, 11], shift: [0.2, 0], narrowShift: [0, 0.3], narrowDistance: 2.4, via: FORT.door },
  { target: SITES.portal, from: [0, 0, 11.2], shift: [0, 0], narrowShift: [0, 0.08], narrowDistance: 2.4 },
]

/** `narrowDistance` for shots that don't set it. */
export const NARROW_DISTANCE = 2

/**
 * The camera rests at each shot for this much of a stage either side of it, so the copy can be
 * read while the scene holds still. It travels in the scroll that is left.
 */
const HOLD = 0.24

export const smooth = (t: number) => t * t * (3 - 2 * t)

/** How far along the flight we are: a shot index plus eased progress toward the next one. */
export function flightAt(stage: number) {
  const last = SHOTS.length - 1
  const i = Math.min(last - 1, Math.floor(Math.min(stage, last)))
  const t = smooth(THREE.MathUtils.clamp((stage - i - HOLD) / (1 - 2 * HOLD), 0, 1))
  return i + t
}

/** Shared between the camera and the objects, and refreshed once a frame by the camera. */
export const pace = {
  /** How fast the page is being scrolled, 0 to 1. Fast scrolling spins the objects and loosens them. */
  speed: 0,
  lastY: 0,
  /** The value of `flightAt` for the current scroll position. */
  at: 0,
  /** How fast the camera itself is moving, 0 at rest to 1 in full flight. */
  travel: 0,
  /** Which way it is moving. */
  heading: new THREE.Vector3(0, 0, -1),
  /** How far the camera is from what it is looking at. */
  focus: 8,
}

export function updatePace(dt: number) {
  const velocity = Math.abs(scrollState.y - pace.lastY) / Math.max(dt, 1e-3)
  pace.lastY = scrollState.y
  pace.speed = THREE.MathUtils.damp(pace.speed, Math.min(velocity / 2500, 1), 5, dt)
  pace.at = flightAt(scrollState.stage)
}

/** An object's state at given points of the flight, as [where, value] pairs in order. */
export type Keys = readonly (readonly [number, number])[]

/** The value of `keys` at the current point of the flight, eased between neighbours. */
export function stateAt(keys: Keys) {
  const at = pace.at
  if (at <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    if (at <= keys[i][0]) {
      const [a, from] = keys[i - 1]
      const [b, to] = keys[i]
      return THREE.MathUtils.lerp(from, to, smooth((at - a) / (b - a)))
    }
  }
  return keys[keys.length - 1][1]
}

const world = new THREE.Vector3()

/**
 * How near the camera is to an object, in the terms the shots are written in: on portrait
 * screens the camera stands further back at every stop, and that extra distance is taken out.
 */
export function reach(object: THREE.Object3D, root: RootState) {
  const distance = root.camera.position.distanceTo(object.getWorldPosition(world))
  return root.size.width < root.size.height ? distance / 2.4 : distance
}

/**
 * How far an object has come together, from 0 (a cloud of particles, seen from a distance) to
 * 1 (solid, by the time the camera reaches it).
 */
export function formAt(object: THREE.Object3D, root: RootState) {
  return 1 - THREE.MathUtils.smoothstep(reach(object, root), 17, 52)
}

/** The size an object's solid body is drawn at while it comes together. */
export const solidAt = (form: number) => THREE.MathUtils.smoothstep(form, 0.62, 1)

// Seeded so the layout is identical on every load.
export function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
