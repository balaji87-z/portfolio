import * as THREE from 'three'
import { MOON } from './terrain'

// The fortress is drawn with its own simple material rather than a physically-based one. Real
// lights would also fall on the polished objects and wash them out, so here the moonlight is
// worked out in the shader, and the lit details (seams, lamps, strips) are drawn in as well.

const VERTEX = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  uniform vec3 uHalf;
  varying vec3 vUnit;
  varying vec3 vWorld;
  varying vec3 vFacing;
  varying vec2 vUv;
  varying float vSeed;

  void main() {
    vec4 local = vec4(position, 1.0);
    vec3 facing = normal;
    vSeed = 0.5;
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      facing = mat3(instanceMatrix) * facing;
      vSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    #endif
    vec4 world = modelMatrix * local;
    vWorld = world.xyz;
    vFacing = normalize(mat3(modelMatrix) * facing);
    vUnit = position / uHalf;
    vUv = uv;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 uColor;
  uniform vec3 uMoon;
  uniform vec3 uGlow;
  uniform vec3 uGlowB;
  uniform float uTime;
  uniform float uSeams;
  uniform float uLamps;
  uniform float uStrip;
  uniform vec2 uStripAt;
  uniform float uGrid;
  uniform float uSlits;
  varying vec3 vUnit;
  varying vec3 vWorld;
  varying vec3 vFacing;
  varying vec2 vUv;
  varying float vSeed;

  float hash(float n) {
    return fract(sin(n) * 43758.5453);
  }

  void main() {
    vec3 facing = normalize(vFacing);
    if (!gl_FrontFacing) facing = -facing;
    float sky = 0.3 + 0.7 * (facing.y * 0.5 + 0.5);
    float moon = max(dot(facing, uMoon), 0.0);
    vec3 color = uColor * (0.55 * sky + 1.7 * moon) * (0.8 + 0.4 * vSeed);
    vec3 lit = vec3(0.0);

    // Seams: each block is darker toward its edges, with a hairline of light on the edge itself.
    if (uSeams > 0.0) {
      vec3 inset = 1.0 - abs(vUnit);
      float lo = min(min(inset.x, inset.y), inset.z);
      float hi = max(max(inset.x, inset.y), inset.z);
      float edge = inset.x + inset.y + inset.z - lo - hi;
      color *= 0.45 + 0.55 * smoothstep(0.0, 0.14, edge);
      lit += uGlow * uSeams * (1.0 - smoothstep(0.0, 0.035, edge));
    }

    // Lamps: rows of small lights down the sides of a rack, each blinking to its own rhythm.
    if (uLamps > 0.0 && abs(facing.x) > 0.5) {
      vec2 cell = vec2(vUnit.z * 2.0 + 2.0, vUnit.y * 9.0 + 9.0);
      vec2 id = floor(cell);
      vec2 at = fract(cell) - 0.5;
      float n = hash(id.x * 7.3 + id.y * 31.7 + vSeed * 97.0);
      float on = step(0.45, n) * step(0.25, fract(n * 13.0 + uTime * (0.15 + n * 0.5)));
      float lamp = (1.0 - smoothstep(0.1, 0.2, abs(at.x))) * (1.0 - smoothstep(0.08, 0.16, abs(at.y)));
      lit += mix(uGlow, uGlowB, step(0.86, hash(n * 5.1))) * lamp * on * uLamps;
    }

    // A strip of light along the length of a wall or beam.
    if (uStrip > 0.0) {
      float band = 1.0 - smoothstep(uStripAt.y * 0.6, uStripAt.y, abs(vUnit.y - uStripAt.x));
      lit += uGlow * band * uStrip * step(abs(facing.y), 0.5);
    }

    // Floor: a faint grid, which fades out before it can shimmer in the distance.
    if (uGrid > 0.0) {
      vec2 lines = abs(fract(vWorld.xz / 4.0 - 0.5) - 0.5) / fwidth(vWorld.xz / 4.0);
      float line = 1.0 - min(min(lines.x, lines.y), 1.0);
      lit += uGlow * line * uGrid * smoothstep(70.0, 12.0, vFogDepth);
    }

    // Tall slits of light around the wall of the chamber.
    if (uSlits > 0.0) {
      float slit = 1.0 - smoothstep(0.0, 0.018, abs(fract(vUv.x * 36.0) - 0.5));
      lit += uGlow * slit * uSlits * smoothstep(0.05, 0.3, vUv.y) * smoothstep(0.95, 0.5, vUv.y);
    }

    gl_FragColor = vec4(color + lit, 1.0);
    #include <fog_fragment>
  }
`

/** One clock for every fortress material, advanced once a frame. */
export const archTime = { value: 0 }

type Options = {
  color?: string
  /** Colour of whatever is lit, and a second colour for the odd lamp. */
  glow?: string
  glowB?: string
  /** Half the size of the box the material is on, for the details that need to know where its edges are. */
  half?: [number, number, number]
  seams?: number
  lamps?: number
  strip?: number
  /** Where the strip runs, from -1 (bottom) to 1 (top), and how thick it is in world units. */
  stripAt?: number
  stripWidth?: number
  grid?: number
  slits?: number
  side?: THREE.Side
}

export function archMaterial({
  color = '#232b29',
  glow = '#9fb6ae',
  glowB = glow,
  half = [1, 1, 1],
  seams = 0,
  lamps = 0,
  strip = 0,
  stripAt = 0,
  stripWidth = 0.12,
  grid = 0,
  slits = 0,
  side = THREE.FrontSide,
}: Options = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uColor: { value: new THREE.Color(color) },
      uMoon: { value: MOON },
      uGlow: { value: new THREE.Color(glow) },
      uGlowB: { value: new THREE.Color(glowB) },
      uHalf: { value: new THREE.Vector3(...half) },
      uTime: archTime,
      uSeams: { value: seams },
      uLamps: { value: lamps },
      uStrip: { value: strip },
      uStripAt: { value: new THREE.Vector2(stripAt, stripWidth / half[1]) },
      uGrid: { value: grid },
      uSlits: { value: slits },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    fog: true,
    side,
  })
}
