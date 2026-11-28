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
  varying float vRand;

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
  vRand = aRand;
  vec3 objectNormal = panelSpin * normal;
`

const PANEL_VERTEX_POSITION = /* glsl */ `
  vec3 transformed = aCenter + panelOut * panelDrift + panelSpin * panelLocal;
`

const PANEL_FRAGMENT_HEAD = /* glsl */ `
  uniform vec3 uEdge;
  uniform float uTime;
  varying vec3 vBary;
  varying float vLift;
  varying float vRand;
  float panelCut = 0.0;
  vec3 panelGlow = vec3(0.0);

  // 1 where d is within width of zero, falling to 0 over a pixel.
  float panelLine(float d, float width) {
    float soft = clamp(fwidth(d), 1e-5, 0.03);
    return 1.0 - smoothstep(width - soft, width + soft, abs(d));
  }
`

const PANEL_FRAGMENT_EMISSIVE = /* glsl */ `
  // Distance to the nearest triangle edge, in screen pixels, so the lit bevel stays crisp at any size.
  // The sides and back of a panel carry 1 everywhere, which is no edge at all.
  vec3 edgeWidth = max(fwidth(vBary) * 1.3, vec3(1e-4));
  vec3 edgeNear = smoothstep(vec3(0.0), edgeWidth, vBary);
  float edgeLine = 1.0 - min(min(edgeNear.x, edgeNear.y), edgeNear.z);
  totalEmissiveRadiance += uEdge * (edgeLine * 1.5 + vLift * 0.05);

  // What is machined into the face of a panel. How far in from its edges a point is: 0 at an
  // edge, a third at the middle.
  float panelIn = min(min(vBary.x, vBary.y), vBary.z);
  float panelFace = step(panelIn, 0.34);
  float panelKind = fract(vRand * 7.31);

  // Every panel has a line cut just inside its edge. Some have a second, some a row of vents,
  // and a few carry a lamp.
  float groove = panelLine(panelIn - 0.075, 0.006);
  float second = panelLine(panelIn - 0.2, 0.005) * step(0.42, panelKind) * step(panelKind, 0.62);
  float slats = panelLine(abs(fract(vBary.x * 16.0) - 0.5) / 16.0, 0.007)
    * step(0.14, panelIn) * step(vBary.x, 0.56) * step(panelKind, 0.3);
  float lamp = panelLine(length(vBary - 1.0 / 3.0), 0.028) * step(0.3, panelKind) * step(panelKind, 0.42);
  float pulse = 0.55 + 0.45 * sin(uTime * (0.5 + vRand * 1.6) + vRand * 40.0);

  // The sides are kept dark: they face the light inside, and polished would throw it back as glare.
  panelCut = mix(0.72, max(max(groove, second), slats) * 0.9, panelFace);
  panelGlow = uEdge * panelFace * (lamp * pulse * 0.8 + (groove + second) * 0.035);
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

  const material = new THREE.MeshPhysicalMaterial({ ...METAL })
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
      // The cut goes on after the lighting, so that it takes the reflections away with it.
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight = outgoingLight * (1.0 - panelCut) + panelGlow;\n#include <opaque_fragment>`,
      )
  }
  return material
}

/** How thick a panel is, and how far its back is drawn in from its face, as shares of its size. */
const PLATE = { depth: 0.045, taper: 0.14 }

/**
 * A sphere of separate triangular panels, each knowing its own centre so it can move on its own.
 * Every panel is a plate with a face, a back and three sides.
 */
function shellGeometry() {
  const source = new THREE.IcosahedronGeometry(1, 2)
  const from = source.getAttribute('position')
  const faces = from.count / 3
  // A face, a back, and two triangles for each of the three sides.
  const count = faces * 24
  const positions = new Float32Array(count * 3)
  const centers = new Float32Array(count * 3)
  const bary = new Float32Array(count * 3)
  const rand = new Float32Array(count)
  const random = seeded(11)
  const center = new THREE.Vector3()
  const front = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const back = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const corner = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  const none = [1, 1, 1]

  let at = 0
  for (let f = 0; f < faces; f++) {
    center.set(0, 0, 0)
    front.forEach((point, v) => center.addScaledVector(point.fromBufferAttribute(from, f * 3 + v), 1 / 3))
    back.forEach((point, v) => point.copy(front[v]).lerp(center, PLATE.taper).multiplyScalar(1 - PLATE.depth))
    const r = random()
    const add = (point: THREE.Vector3, edges: number[]) => {
      positions.set([point.x, point.y, point.z], at * 3)
      centers.set([center.x, center.y, center.z], at * 3)
      bary.set(edges, at * 3)
      rand[at++] = r
    }

    // Only the face knows where its edges are: that is where the seams are lit.
    front.forEach((point, v) => add(point, corner[v]))
    ;[back[0], back[2], back[1]].forEach((point) => add(point, none))
    for (let v = 0; v < 3; v++) {
      const next = (v + 1) % 3
      ;[front[next], front[v], back[v], front[next], back[v], back[next]].forEach((point) => add(point, none))
    }
  }
  source.dispose()

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aCenter', new THREE.BufferAttribute(centers, 3))
  geometry.setAttribute('aBary', new THREE.BufferAttribute(bary, 3))
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
  // Without shared vertices this gives every face of a panel one flat normal, so each reflects
  // as a facet.
  geometry.computeVertexNormals()
  return geometry
}

const CAGE = { radius: 0.56, strut: 0.011, node: 0.03 }
const UP = new THREE.Vector3(0, 1, 0)

/** Where the struts and joints of the frame around the core go: the edges and corners of a coarser sphere. */
function cageLayout() {
  const source = new THREE.IcosahedronGeometry(CAGE.radius, 1)
  const from = source.getAttribute('position')
  const key = (point: THREE.Vector3) => `${point.x.toFixed(3)},${point.y.toFixed(3)},${point.z.toFixed(3)}`
  const nodes = new Map<string, THREE.Vector3>()
  const struts = new Map<string, THREE.Matrix4>()
  const points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const middle = new THREE.Vector3()
  const along = new THREE.Vector3()
  const turn = new THREE.Quaternion()
  const size = new THREE.Vector3()

  for (let f = 0; f < from.count / 3; f++) {
    points.forEach((point, v) => point.fromBufferAttribute(from, f * 3 + v))
    points.forEach((point, v) => {
      const a = key(point)
      if (!nodes.has(a)) nodes.set(a, point.clone())
      const other = points[(v + 1) % 3]
      const b = key(other)
      const name = a < b ? `${a}|${b}` : `${b}|${a}`
      if (struts.has(name)) return
      along.copy(other).sub(point)
      const length = along.length()
      turn.setFromUnitVectors(UP, along.normalize())
      middle.copy(point).add(other).multiplyScalar(0.5)
      struts.set(name, new THREE.Matrix4().compose(middle, turn, size.set(1, length, 1)))
    })
  }
  source.dispose()
  return { nodes: [...nodes.values()], struts: [...struts.values()] }
}

export function Shell() {
  const group = useRef<THREE.Group>(null!)
  const shell = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>>(null!)
  const rings = useRef<THREE.Group>(null!)
  const frame = useRef<THREE.Group>(null!)
  const struts = useRef<THREE.InstancedMesh>(null!)
  const joints = useRef<THREE.InstancedMesh>(null!)

  const geometry = useMemo(() => shellGeometry(), [])
  const cage = useMemo(() => cageLayout(), [])
  useEffect(() => {
    const matrix = new THREE.Matrix4()
    cage.struts.forEach((strut, i) => struts.current.setMatrixAt(i, strut))
    cage.nodes.forEach((node, i) => joints.current.setMatrixAt(i, matrix.makeTranslation(node.x, node.y, node.z)))
    struts.current.instanceMatrix.needsUpdate = true
    joints.current.instanceMatrix.needsUpdate = true
  }, [cage])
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
    // The frame turns the other way inside the shell, so the two slide past each other in the seams.
    frame.current.rotation.y -= dt * 0.42
    frame.current.rotation.x += dt * 0.09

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

      {/* A frame around the light, seen through the seams and laid bare when the panels part. */}
      <group ref={frame}>
        <instancedMesh ref={struts} args={[undefined, undefined, cage.struts.length]} frustumCulled={false}>
          <cylinderGeometry args={[CAGE.strut, CAGE.strut, 1, 6, 1, true]} />
          <meshPhysicalMaterial {...METAL} color="#5b635e" roughness={0.3} />
        </instancedMesh>
        <instancedMesh ref={joints} args={[undefined, undefined, cage.nodes.length]} frustumCulled={false}>
          <sphereGeometry args={[CAGE.node, 12, 10]} />
          <meshPhysicalMaterial {...METAL} color="#5b635e" roughness={0.3} />
        </instancedMesh>
      </group>

      <group ref={rings}>
        <Orbits />
      </group>
    </group>
  )
}
