import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Dark polished metal under a clear coat: mostly black, with sharp reflections of the studio lights. */
export const METAL = {
  color: '#3a403d',
  metalness: 1,
  roughness: 0.2,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
} as const

/**
 * A rounded box that also tells the shader where on the box each point is (-1 to 1 per axis),
 * which is what `edgeLitMetal` needs to find the edges.
 */
export function unitBox(width: number, height: number, depth: number, radius: number) {
  const geometry = new RoundedBoxGeometry(width, height, depth, 3, radius)
  const position = geometry.getAttribute('position')
  const unit = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    unit[i * 3] = position.getX(i) / (width / 2)
    unit[i * 3 + 1] = position.getY(i) / (height / 2)
    unit[i * 3 + 2] = position.getZ(i) / (depth / 2)
  }
  geometry.setAttribute('aUnit', new THREE.BufferAttribute(unit, 3))
  return geometry
}

const EDGE_FRAGMENT = /* glsl */ `
  // Distance to each pair of faces in screen pixels. A point is on an edge when it is close to
  // two of them at once, so the middle distance is the one that matters.
  vec3 unitDist = (1.0 - abs(vUnit)) / max(fwidth(vUnit), vec3(1e-5));
  float unitLo = min(min(unitDist.x, unitDist.y), unitDist.z);
  float unitHi = max(max(unitDist.x, unitDist.y), unitDist.z);
  float edgeLine = 1.0 - smoothstep(0.0, 1.6, unitDist.x + unitDist.y + unitDist.z - unitLo - unitHi);
  totalEmissiveRadiance += uEdge * edgeLine;
`

// With `aLit` (one value per instance), a box can be lit up as a whole: brighter edges and a glow on its faces.
const LIT_FRAGMENT = /* glsl */ `
  totalEmissiveRadiance += uEdge * vLit * (edgeLine * 1.6 + 0.2);
`

/** The metal, with the edges of a `unitBox` lit in `color`. Works on instanced meshes too. */
export function edgeLitMetal(color: string, studio: THREE.Texture | null, { strength = 1.2, lit = false } = {}) {
  // Darker, and reflecting less of the studio, than the shell's panels: these are big flat
  // faces, and one that mirrors a studio light head-on would turn solid white.
  const uniforms = { uEdge: { value: new THREE.Color(color).multiplyScalar(strength) } }
  const material = new THREE.MeshPhysicalMaterial({
    ...METAL,
    color: '#262c2a',
    clearcoat: 0.5,
    envMap: studio,
    envMapIntensity: 0.5,
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 aUnit;\nvarying vec3 vUnit;${lit ? '\nattribute float aLit;\nvarying float vLit;' : ''}`,
      )
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvUnit = aUnit;${lit ? '\nvLit = aLit;' : ''}`)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uEdge;\nvarying vec3 vUnit;${lit ? '\nvarying float vLit;' : ''}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${EDGE_FRAGMENT}${lit ? LIT_FRAGMENT : ''}`,
      )
  }
  // Three caches compiled shaders by this key; without it this could be handed the plain metal's.
  material.customProgramCacheKey = () => (lit ? 'edge-lit-each' : 'edge-lit')
  return material
}
