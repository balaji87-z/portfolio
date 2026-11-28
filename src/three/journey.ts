import * as THREE from 'three'
import { scrollState } from '../lib/store'

// The page is one flight down a valley. The objects stand in it at fixed places, and scrolling
// moves the camera from one camera position (a "shot") to the next. There is one shot per
// `data-stage` element on the page, in page order.

export const GREEN = '#52f59b'
export const RED = '#ff4d5e'
export const AMBER = '#ffb547'

/** Index of each `data-stage` element. Chapters have two: the word, then the project. */
export const STAGE = {
  hero: 0,
  break: 1,
  breakBody: 2,
  build: 3,
  buildBody: 4,
  secure: 5,
  secureBody: 6,
  contact: 7,
} as const

type Vec3 = [number, number, number]

/** Where each object stands. The valley floor is at y = 0 and the valley runs toward -z. */
export const SITES = {
  shell: [0, 3.4, 0],
  range: [7, 3.1, -62],
  stack: [-6, 2.9, -124],
  shield: [6, 3.1, -186],
  portal: [0, 4.9, -252],
} satisfies Record<string, Vec3>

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
}

export const SHOTS: Shot[] = [
  { target: SITES.shell, from: [-2.6, 0.5, 7.4], shift: [0.2, 0.02] },
  // Break: the block from a distance, then round to the other side as it bursts.
  { target: SITES.range, from: [-3.4, 1.1, 8.6], shift: [0.2, 0.02] },
  { target: SITES.range, from: [3.2, 0.5, 7.8], shift: [0, 0.03], narrowShift: [0, 0.37], narrowDistance: 2.7 },
  // Build: looking down on the loose layers, then level with the finished stack.
  { target: SITES.stack, from: [3.6, 2.6, 8.2], shift: [0.2, 0.02] },
  { target: SITES.stack, from: [-2.6, 1.3, 7.2], shift: [0.23, 0.02], narrowShift: [0, 0.33], narrowDistance: 2.3 },
  // Secure: low and to one side while it is open, then square on once it has closed.
  { target: SITES.shield, from: [-4.2, -0.6, 8], shift: [0.2, 0.02] },
  { target: SITES.shield, from: [2.4, 0.4, 7.8], shift: [0, 0.03], narrowShift: [0, 0.37], narrowDistance: 2.7 },
  // Contact: straight on, so the rings frame the headline.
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
