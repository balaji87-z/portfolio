import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { session, spin } from '../../lib/session'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { Orbits } from '../Orbits'
import { GREEN, type Keys, pace, seeded, smooth, stateAt, STAGE } from '../journey'
import { METAL } from '../materials'

// The hero: a sealed sphere of panels around a light. Its panels work loose as the camera leaves it.
const LOOSE: Keys = [
  [STAGE.hero, 0],
  [STAGE.break, 0.4],
]
const SIZE = 1.6

// The shell is a standard physically-based material, so it picks up the studio lighting. These
// pieces are spliced into its shaders to move each panel on its own and to light the seams.
const PANEL_VERTEX_HEAD = /* glsl */ `
  uniform float uShatter;
  uniform float uTime;
  uniform vec3 uRayOrigin;
  uniform vec3 uRayDir;
  uniform float uHover;
  attribute vec3 aCenter;
  attribute vec3 aBary;
  attribute float aRand;
  varying vec3 vBary;
  varying float vLift;

  mat3 panelRotation(vec3 axis, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    float t = 1.0 - c;
    return mat3(
      t * axis.x * axis.x + c,          t * axis.x * axis.y + s * axis.z, t * axis.x * axis.z - s * axis.y,
      t * axis.x * axis.y - s * axis.z, t * axis.y * axis.y + c,          t * axis.y * axis.z + s * axis.x,
      t * axis.x * axis.z + s * axis.y, t * axis.y * axis.z - s * axis.x, t * axis.z * axis.z + c
    );
  }
`

const PANEL_VERTEX_NORMAL = /* glsl */ `
  vec3 panelOut = normalize(aCenter);

  // Each panel shrinks toward its own centre (leaving seams), then tumbles and drifts outward.
  float panelSeam = 0.035 + 0.012 * sin(uTime * 0.8 + aRand * 6.2832);
  vec3 panelLocal = (position - aCenter) * (1.0 - panelSeam - uShatter * 0.2);

  vec3 panelAxis = normalize(vec3(aRand - 0.5, fract(aRand * 7.13) - 0.5, fract(aRand * 13.7) - 0.5) + 0.001);
  mat3 panelSpin = panelRotation(panelAxis, uShatter * (aRand - 0.5) * 7.0);
  float panelDrift = uShatter * (0.3 + aRand * 1.15 + 0.1 * sin(uTime * 0.6 + aRand * 40.0));

  // Panels facing the pointer lift off the surface. The ray arrives in this mesh's own space.
  vec3 toCenter = aCenter - uRayOrigin;
  float away = length(toCenter - uRayDir * dot(toCenter, uRayDir));
  float facing = step(dot(panelOut, uRayDir), 0.0);
  vLift = smoothstep(0.5, 0.0, away) * facing * uHover * (1.0 - min(uShatter, 1.0) * 0.85);
  panelDrift += vLift * 0.2;

  vBary = aBary;
  vec3 objectNormal = panelSpin * normal;
`

const PANEL_VERTEX_POSITION = /* glsl */ `
  vec3 transformed = aCenter + panelOut * panelDrift + panelSpin * panelLocal;
`

const PANEL_FRAGMENT_HEAD = /* glsl */ `
  uniform vec3 uEdge;
  varying vec3 vBary;
  varying float vLift;
`

const PANEL_FRAGMENT_EMISSIVE = /* glsl */ `
  // Distance to the nearest triangle edge, in screen pixels, so the lit bevel stays crisp at any size.
  vec3 edgeWidth = fwidth(vBary);
  vec3 edgeNear = smoothstep(vec3(0.0), edgeWidth * 1.3, vBary);
  float edgeLine = 1.0 - min(min(edgeNear.x, edgeNear.y), edgeNear.z);
  totalEmissiveRadiance += uEdge * (edgeLine * 1.5 + vLift * 0.05);
`

type ShellUniforms = {
  uShatter: { value: number }
  uTime: { value: number }
  uEdge: { value: THREE.Color }
  uRayOrigin: { value: THREE.Vector3 }
  uRayDir: { value: THREE.Vector3 }
  uHover: { value: number }
}

function shellMaterial(shatter: number) {
  const uniforms: ShellUniforms = {
    uShatter: { value: shatter },
    uTime: { value: 0 },
    uEdge: { value: new THREE.Color(GREEN) },
    uRayOrigin: { value: new THREE.Vector3(0, 0, 10) },
    uRayDir: { value: new THREE.Vector3(0, 0, -1) },
    uHover: { value: 0 },
  }

  const material = new THREE.MeshPhysicalMaterial({ ...METAL, side: THREE.DoubleSide })
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PANEL_VERTEX_HEAD}`)
      .replace('#include <beginnormal_vertex>', PANEL_VERTEX_NORMAL)
      .replace('#include <begin_vertex>', PANEL_VERTEX_POSITION)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PANEL_FRAGMENT_HEAD}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${PANEL_FRAGMENT_EMISSIVE}`,
      )
  }
  return material
}

/** A sphere of separate triangular panels, each knowing its own centre so it can move on its own. */
function shellGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 2)
  const position = geometry.getAttribute('position')
  const faces = position.count / 3
  const centers = new Float32Array(position.count * 3)
  const bary = new Float32Array(position.count * 3)
  const rand = new Float32Array(position.count)
  const random = seeded(11)
  const a = new THREE.Vector3()

  for (let f = 0; f < faces; f++) {
    a.set(0, 0, 0)
    for (let v = 0; v < 3; v++) {
      a.x += position.getX(f * 3 + v) / 3
      a.y += position.getY(f * 3 + v) / 3
      a.z += position.getZ(f * 3 + v) / 3
    }
    const r = random()
    for (let v = 0; v < 3; v++) {
      const i = f * 3 + v
      centers.set([a.x, a.y, a.z], i * 3)
      bary[i * 3 + v] = 1
      rand[i] = r
    }
  }

  geometry.setAttribute('aCenter', new THREE.BufferAttribute(centers, 3))
  geometry.setAttribute('aBary', new THREE.BufferAttribute(bary, 3))
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
  // Without shared vertices this gives every panel one flat normal, so each reflects as a facet.
  geometry.computeVertexNormals()
  return geometry
}

export function Shell() {
  const group = useRef<THREE.Group>(null!)
  const shell = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>>(null!)
  const rings = useRef<THREE.Group>(null!)

  const geometry = useMemo(() => shellGeometry(), [])
  // The shell waits as scattered panels and pulls itself together once the visitor enters.
  const intro = useMemo(
    () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.25),
    [],
  )
  const material = useMemo(() => shellMaterial(intro), [intro])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => geometry.dispose(), [geometry])

  const scratchRef = useRef({
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    ray: new THREE.Ray(),
    inverse: new THREE.Matrix4(),
    world: new THREE.Vector3(),
  })

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const scratch = scratchRef.current
    const g = group.current
    const loose = stateAt(LOOSE)

    const near = state.camera.position.distanceToSquared(g.getWorldPosition(scratch.world)) < 400
    g.rotation.y += dt * (0.16 + pace.speed * 2) + (near ? spin.velocity * dt : 0)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.25, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.12, 3, dt)
    rings.current.rotation.z += dt * 0.1
    rings.current.rotation.x += dt * 0.06

    const u = shell.current.material.userData.uniforms as ShellUniforms
    const since = session.entered ? (performance.now() - session.enteredAt) / 1000 : 0
    const opening = intro * (1 - smooth(THREE.MathUtils.clamp((since - 0.9) / 2.6, 0, 1)))
    u.uTime.value = state.clock.elapsedTime
    u.uShatter.value = THREE.MathUtils.damp(u.uShatter.value, loose + pace.speed * 0.12 + opening, 5, dt)

    // Hand the shader the pointer's ray in the shell's own space, so the test there is a plain distance.
    scratch.raycaster.setFromCamera(scratch.ndc.set(pointerState.x, pointerState.y), state.camera)
    scratch.inverse.copy(shell.current.matrixWorld).invert()
    scratch.ray.copy(scratch.raycaster.ray).applyMatrix4(scratch.inverse)
    u.uRayOrigin.value.lerp(scratch.ray.origin, 1 - Math.exp(-10 * dt))
    u.uRayDir.value.lerp(scratch.ray.direction, 1 - Math.exp(-10 * dt)).normalize()
    u.uHover.value = THREE.MathUtils.damp(u.uHover.value, pointerState.active ? 1 : 0, 4, dt)
  })

  return (
    <group ref={group} scale={SIZE}>
      {/* The shader moves the panels, so the mesh's own bounds can't be trusted for culling. */}
      <mesh ref={shell} geometry={geometry} material={material} frustumCulled={false} />

      {/* What the shell protects: a light that leaks through the seams and floods out when it breaks open. */}
      <Core color={GREEN} power={3.2} />

      <group ref={rings}>
        <Orbits />
      </group>
    </group>
  )
}
