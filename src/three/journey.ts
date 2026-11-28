import type { RootState } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState } from '../lib/store'

// The page is a flight past a row of objects, one per chapter. Each object waits far off in the
// fog, arrives as its chapter opens, and is left behind over the camera's shoulder afterwards.

export const GREEN = '#52f59b'
export const RED = '#ff4d5e'
export const AMBER = '#ffb547'

/** Index of each `data-stage` element, in page order. Chapters have an opening and a body. */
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

/** Where the camera sits on the z axis, looking down it. */
export const CAMERA_Z = 7
/** Deep enough for the fog to hide an object completely. */
export const AHEAD = -34
/** Behind the camera. */
export const BEHIND = 11

type Vec3 = [number, number, number]

export type Key = {
  /** The page stage at which the object is exactly here. Fractions fall between two stages. */
  at: number
  position: Vec3
  /** Position on portrait screens. Left out, the object parks near the top, above the copy. */
  narrow?: Vec3
  scale: number
  /** What this means is up to the object: how shattered, how spread out, how open. */
  state: number
}

export type Flight = { started: boolean; state: number }

export const newFlight = (): Flight => ({ started: false, state: 0 })

export const smooth = (t: number) => t * t * (3 - 2 * t)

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

/** On portrait screens there is no room beside the text, so objects are smaller and further back. */
const NARROW_SCALE = 0.42
const NARROW_DEPTH = 1.5
const NARROW_Y = 1.75

const from = new THREE.Vector3()
const to = new THREE.Vector3()

function place(key: Key, narrow: boolean, spread: number, out: THREE.Vector3) {
  if (!narrow) return out.set(key.position[0] * spread, key.position[1], key.position[2])
  if (key.narrow) return out.set(...key.narrow)
  // Raised in proportion to its distance, so it stays at the same height on screen while it
  // approaches instead of rising up through the copy.
  const z = key.position[2] - NARROW_DEPTH
  const distance = Math.max(1, (CAMERA_Z - z) / (CAMERA_Z + NARROW_DEPTH))
  return out.set(key.position[0] * 0.25, NARROW_Y * distance, z)
}

/**
 * Moves `group` to where its keys put it at the current scroll position, easing between
 * neighbouring keys, and returns the object's eased `state`.
 */
export function fly(group: THREE.Group, keys: Key[], flight: Flight, root: RootState, dt: number) {
  const stage = scrollState.stage
  let i = 0
  while (i < keys.length - 2 && stage >= keys[i + 1].at) i++
  const a = keys[i]
  const b = keys[i + 1]
  const t = smooth(THREE.MathUtils.clamp((stage - a.at) / (b.at - a.at), 0, 1))

  const narrow = root.size.width < root.size.height
  const spread = Math.min(1, root.viewport.width / 9.5)
  place(a, narrow, spread, from).lerp(place(b, narrow, spread, to), t)
  const scale = THREE.MathUtils.lerp(a.scale, b.scale, t) * (narrow ? NARROW_SCALE : 1)
  const state = THREE.MathUtils.lerp(a.state, b.state, t)

  if (!flight.started) {
    flight.started = true
    flight.state = state
    group.position.copy(from)
    group.scale.setScalar(scale)
    return state
  }

  group.position.x = THREE.MathUtils.damp(group.position.x, from.x, 4, dt)
  group.position.y = THREE.MathUtils.damp(group.position.y, from.y, 4, dt)
  group.position.z = THREE.MathUtils.damp(group.position.z, from.z, 4, dt)
  group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scale, 4, dt))
  flight.state = THREE.MathUtils.damp(flight.state, state, 5, dt)
  return flight.state
}

/** How fast the page is being scrolled, 0 to 1. Scrolling fast spins the objects and loosens them. */
export const pace = { speed: 0, lastY: 0 }

export function updatePace(dt: number) {
  const velocity = Math.abs(scrollState.y - pace.lastY) / Math.max(dt, 1e-3)
  pace.lastY = scrollState.y
  pace.speed = THREE.MathUtils.damp(pace.speed, Math.min(velocity / 2500, 1), 5, dt)
}
