import * as THREE from 'three'
import { FORT, seeded, SITES, smooth } from '../journey'

// The ground: a valley that leads up to the fortress, with mountains on both sides and a summit
// behind it.

const SIZE = 256
const lattice = (() => {
  const random = seeded(101)
  return Float32Array.from({ length: SIZE * SIZE }, () => random())
})()

const at = (x: number, y: number) => lattice[(y & (SIZE - 1)) * SIZE + (x & (SIZE - 1))]

/** Smooth noise between 0 and 1. */
function noise(x: number, y: number) {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const u = smooth(x - x0)
  const v = smooth(y - y0)
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * u
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * u
  return top + (bottom - top) * v
}

/** Several layers of noise, each finer and fainter than the last. Between 0 and 1. */
function layered(x: number, y: number, layers: number) {
  let sum = 0
  let weight = 0
  let scale = 1
  for (let i = 0; i < layers; i++) {
    sum += noise(x * scale + i * 17.3, y * scale - i * 9.1) / scale
    weight += 1 / scale
    scale *= 2.07
  }
  return sum / weight
}

const ramp = (from: number, to: number, value: number) =>
  smooth(THREE.MathUtils.clamp((value - from) / (to - from), 0, 1))

const STOPS = Object.values(SITES)
  .map(([x, , z]) => ({ x, z }))
  .sort((a, b) => b.z - a.z)

/** The x of the middle of the valley at a given z. It passes under every object. */
export function valleyX(z: number) {
  if (z >= STOPS[0].z) return STOPS[0].x
  for (let i = 1; i < STOPS.length; i++) {
    if (z >= STOPS[i].z) {
      const a = STOPS[i - 1]
      const b = STOPS[i]
      return a.x + (b.x - a.x) * smooth((a.z - z) / (a.z - b.z))
    }
  }
  return STOPS[STOPS.length - 1].x
}

const LAST = STOPS[STOPS.length - 1].z

/** The far end of the fortress: the back of the round chamber. */
const FORT_END = FORT.chamber[2] - FORT.chamberRadius - 4

export function heightAt(x: number, z: number) {
  // The fortress has a floor of its own; the ground under it is sunk out of sight.
  if (z < FORT.wallZ - 1 && z > FORT_END && Math.abs(x) < FORT.halfWidth + 2) return -3

  const side = Math.abs(x - valleyX(z))
  const wall = ramp(10, 64, side)
  // Folding the noise about its middle turns its soft hills into sharp ridges.
  const ridge = 1 - Math.abs(2 * layered(x * 0.011, z * 0.011, 4) - 1)
  const crags = layered(x * 0.06, z * 0.06, 3)

  let height = wall ** 1.6 * (10 + 62 * ridge ** 1.5) + wall * 7 * crags
  // Broken ground beside the path, which itself is left smooth.
  height += ramp(5.5, 16, side) * (1 - wall) * 1.5 * layered(x * 0.17, z * 0.17, 2)
  // The summit at the end, and a lower wall behind the start.
  height += ramp(LAST - 26, LAST - 110, z) * (26 + 64 * ridge + 10 * crags)
  height += ramp(34, 110, z) * (20 + 40 * ridge)
  // Never quite flat, so even the valley floor is made of facets that catch the light differently.
  height += 0.4 * noise(x * 0.31, z * 0.31)
  return height
}

const ROCK = new THREE.Color('#222c2a')
const SNOW = new THREE.Color('#a9bbb5')
/** The way to the moon: low, ahead and off to one side, so every ridge has a lit face and a dark one. */
export const MOON = new THREE.Vector3(-0.3, 0.27, -0.92).normalize()

/**
 * The ground as separate flat triangles, each already shaded. Lighting it for real would also
 * light the polished objects, which would glare; this way they keep their own studio lighting.
 */
export function terrainGeometry() {
  const width = 420
  const depth = 460
  const cell = 2.3
  const grid = new THREE.PlaneGeometry(width, depth, Math.round(width / cell), Math.round(depth / cell))
  grid.rotateX(-Math.PI / 2)
  grid.translate(0, 0, LAST / 2)
  const heights = grid.getAttribute('position')
  // Nudging every point off the grid keeps the facets from lining up into a visible pattern.
  const random = seeded(5)
  for (let i = 0; i < heights.count; i++) {
    const x = heights.getX(i) + (random() - 0.5) * cell * 0.7
    const z = heights.getZ(i) + (random() - 0.5) * cell * 0.7
    heights.setXYZ(i, x, heightAt(x, z), z)
  }
  const geometry = grid.toNonIndexed()
  grid.dispose()

  const position = geometry.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const color = new THREE.Color()
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(position, i + 1)
    c.fromBufferAttribute(position, i + 2)
    normal.subVectors(b, a).cross(c.sub(a)).normalize()
    const x = (a.x + b.x) / 2
    const z = (a.z + b.z) / 2
    const height = Math.max(a.y, b.y)

    // Snow lies above a line that wanders a little, and not on the steepest faces.
    const snow = ramp(11, 28, height + 9 * (noise(x * 0.09, z * 0.09) - 0.5)) * ramp(0.35, 0.7, normal.y)
    const sky = 0.3 + 0.7 * (normal.y * 0.5 + 0.5)
    const moon = Math.max(0, normal.dot(MOON))
    const light = 0.42 * sky + 2.6 * moon
    color.copy(ROCK).lerp(SNOW, snow).multiplyScalar(light)
    for (let v = 0; v < 3; v++) color.toArray(colors, (i + v) * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.deleteAttribute('normal')
  geometry.deleteAttribute('uv')
  return geometry
}
