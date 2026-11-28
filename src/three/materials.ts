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
export function unitBox(width: number, height: number, depth: number, radius: number, seed?: number) {
  const geometry = new RoundedBoxGeometry(width, height, depth, 3, radius)
  const position = geometry.getAttribute('position')
  const unit = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    unit[i * 3] = position.getX(i) / (width / 2)
    unit[i * 3 + 1] = position.getY(i) / (height / 2)
    unit[i * 3 + 2] = position.getZ(i) / (depth / 2)
  }
  geometry.setAttribute('aUnit', new THREE.BufferAttribute(unit, 3))
  // Tells one box from another in a material's surface detail. An instanced mesh gives its
  // boxes their own `aSeed` instead.
  if (seed !== undefined) {
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(position.count).fill(seed), 1))
  }
  return geometry
}

/**
 * What is machined into the faces of a box: seams, slots, lettering. `fragment` is GLSL that
 * runs once per pixel with these to read:
 *   `face`      where on the face the pixel is, -1 to 1 each way, upright seen from outside
 *   `faceAxis`  which pair of faces it is on: 0 for x, 1 for y, 2 for z
 *   `faceSide`  which of the pair: 1 or -1
 *   `faceFlat`  1 on the flat of a face, 0 on its rounded edges
 *   `vSeed`     the box's own number
 * and these to write: `detailDark` (0 to 1, how far the metal is cut away to black) and
 * `detailGlow` (light added on top).
 */
export type Detail = {
  /** Names the compiled shader, so two details never share one. */
  key: string
  /** Uniforms and functions the fragment needs. */
  head?: string
  fragment: string
  uniforms?: Record<string, THREE.IUniform>
}

const FACE_FRAGMENT = /* glsl */ `
  vec3 unitAbs = abs(vUnit);
  vec2 face;
  float faceAxis;
  if (unitAbs.x > unitAbs.y && unitAbs.x > unitAbs.z) {
    face = vec2(-vUnit.z * sign(vUnit.x), vUnit.y);
    faceAxis = 0.0;
  } else if (unitAbs.y > unitAbs.z) {
    face = vec2(vUnit.x, -vUnit.z * sign(vUnit.y));
    faceAxis = 1.0;
  } else {
    face = vec2(vUnit.x * sign(vUnit.z), vUnit.y);
    faceAxis = 2.0;
  }
  // Which of the pair: 1 for the face on the positive side, -1 for the one opposite.
  float faceSide = sign(dot(vUnit, vec3(equal(vec3(faceAxis), vec3(0.0, 1.0, 2.0)))));
  float faceFlat = step(0.999, max(unitAbs.x, max(unitAbs.y, unitAbs.z)));
`

/** Shared by every surface detail: lines and shapes with edges one pixel soft. */
const DETAIL_HEAD = /* glsl */ `
  float detailDark = 0.0;
  vec3 detailGlow = vec3(0.0);

  // 1 where d is within width of zero, falling to 0 over a pixel.
  float detailLine(float d, float width) {
    // Capped, because a pattern that repeats makes the distance jump where it starts again.
    float soft = clamp(fwidth(d), 1e-5, 0.04);
    return 1.0 - smoothstep(width - soft, width + soft, abs(d));
  }

  // 1 where d is negative (inside a shape), falling to 0 over a pixel.
  float detailFill(float d) {
    float soft = clamp(fwidth(d), 1e-5, 0.04);
    return 1.0 - smoothstep(-soft, soft, d);
  }

  // Distance to a box of the given half-size with rounded corners; negative inside.
  float detailBox(vec2 point, vec2 size, float radius) {
    vec2 q = abs(point) - size + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  float detailHash(float n) {
    return fract(sin(n * 12.9898) * 43758.5453);
  }
`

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
export function edgeLitMetal(
  color: string,
  studio: THREE.Texture | null,
  { strength = 1.2, lit = false, detail }: { strength?: number; lit?: boolean; detail?: Detail } = {},
) {
  // Darker, and reflecting less of the studio, than the shell's panels: these are big flat
  // faces, and one that mirrors a studio light head-on would turn solid white.
  const uniforms = { uEdge: { value: new THREE.Color(color).multiplyScalar(strength) }, ...detail?.uniforms }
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
        `#include <common>\nattribute vec3 aUnit;\nvarying vec3 vUnit;${lit ? '\nattribute float aLit;\nvarying float vLit;' : ''}${detail ? '\nattribute float aSeed;\nvarying float vSeed;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvUnit = aUnit;${lit ? '\nvLit = aLit;' : ''}${detail ? '\nvSeed = aSeed;' : ''}`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uEdge;\nvarying vec3 vUnit;${lit ? '\nvarying float vLit;' : ''}${detail ? `\nvarying float vSeed;\n${DETAIL_HEAD}\n${detail.head ?? ''}` : ''}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${EDGE_FRAGMENT}${lit ? LIT_FRAGMENT : ''}${detail ? `\n${FACE_FRAGMENT}\n${detail.fragment}` : ''}`,
      )
    if (detail) {
      // The cut goes on after the lighting, so that it takes the reflections away with it.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight = outgoingLight * (1.0 - clamp(detailDark, 0.0, 1.0)) + detailGlow;\n#include <opaque_fragment>`,
      )
    }
  }
  // Three caches compiled shaders by this key; without it this could be handed the plain metal's.
  material.customProgramCacheKey = () => `edge-lit${lit ? '-each' : ''}${detail ? `-${detail.key}` : ''}`
  return material
}
