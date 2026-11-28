import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { spin as drag } from '../../lib/session'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { AMBER, formAt, type Keys, pace, seeded, solidAt, stateAt, STAGE } from '../journey'
import { type Detail, edgeLitMetal, METAL, unitBox } from '../materials'
import { GlassCase } from '../parts/GlassCase'
import { Swarm } from '../parts/Swarm'
import { StudioLight } from '../studio'

// Build: four layers, one per group in the stack list. They hang loose while the chapter opens
// and settle into a stack beside the list, as the glass closes round them.
const APART: Keys = [
  [STAGE.build + 0.1, 1],
  [STAGE.buildBody, 0],
]
const SIZE = 0.95

const LAYERS = 4
const WIDTH = 2
const THICK = 0.2
/** Distance between layers once the stack has settled. Leaves a slit for the light. */
const PITCH = 0.31

/** Small blocks on the top layer, as [x, z, width, height, depth]. */
const MODULES: [number, number, number, number, number][] = [
  [-0.45, -0.4, 0.62, 0.16, 0.5],
  [0.42, -0.5, 0.36, 0.26, 0.36],
  [0.5, 0.38, 0.5, 0.1, 0.62],
  [-0.5, 0.45, 0.3, 0.12, 0.3],
]

const GLASS: [number, number, number] = [2.6, 1.9, 2.6]

/** The posts each layer stands on: how far in from the corner, and how thick. */
const POST = { at: WIDTH / 2 - 0.16, radius: 0.034 }
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const

/** The time the ports blink to. */
const CLOCK = { value: 0 }

/** Boxes numbered from here up are the blocks on the top layer, which are left plainer. */
const MODULE_SEED = 10

/**
 * Each layer is a board: a plate set into the top, split into tiles, some of them vented and
 * some carrying a chip; and a row of ports along every side, a few of them live.
 */
function board(): Detail {
  return {
    key: 'board',
    uniforms: { uTime: CLOCK },
    head: /* glsl */ `uniform float uTime;`,
    fragment: /* glsl */ `
      float layer = step(vSeed, ${MODULE_SEED - 0.5});
      float flatways = 1.0 - step(0.5, abs(faceAxis - 1.0));

      float plate = detailLine(detailBox(face, vec2(0.9), 0.04), 0.005);
      vec2 inTile = fract(face * 1.5 + 0.5) - 0.5;
      vec2 tile = floor(face * 1.5 + 0.5);
      float inPlate = step(max(abs(face.x), abs(face.y)), 0.9);
      float joints = detailLine((0.5 - max(abs(inTile.x), abs(inTile.y))) / 1.5, 0.004) * inPlate;

      float kind = detailHash(tile.x * 3.0 + tile.y * 7.0 + vSeed * 13.0 + 5.0);
      vec2 slot = vec2(inTile.x, abs(fract(inTile.y * 9.0) - 0.5) / 9.0) / 1.5;
      float vents = detailFill(detailBox(slot, vec2(0.2, 0.011), 0.011)) * step(abs(inTile.y), 0.33) * step(kind, 0.34);
      float chip = detailLine(detailBox(inTile / 1.5, vec2(0.15), 0.02), 0.005) * step(0.74, kind);
      float lamp = detailFill(length(inTile / 1.5 - vec2(0.105, 0.105)) - 0.014) * step(0.74, kind);

      float along = (face.x * 0.5 + 0.5) * 18.0;
      vec2 port = vec2(abs(fract(along) - 0.5) / 9.0, face.y * ${(THICK / 2).toFixed(3)});
      float inRow = step(abs(face.x), 0.9);
      float hole = detailFill(detailBox(port, vec2(0.034, 0.024), 0.008)) * inRow;
      float which = floor(along) + faceAxis * 40.0 + faceSide * 20.0 + vSeed * 160.0;
      float live = step(detailHash(which), 0.2);
      float pulse = 0.5 + 0.5 * sin(uTime * (0.6 + 2.4 * detailHash(which + 0.5)) + which);
      float lit = detailFill(length(port) - 0.01) * inRow * live * (0.3 + 0.7 * pulse);

      float cut = mix(hole, max(max(plate, joints), max(vents, chip)), flatways);
      float module = detailLine(detailBox(face, vec2(0.82), 0.06), 0.012) * flatways;
      detailDark = faceFlat * mix(module, cut, layer) * 0.92;
      detailGlow = uEdge * faceFlat * layer * mix(lit * 0.75, lamp * 0.5 + (plate + joints) * 0.03, flatways);
    `,
  }
}

/** A random point on one of the layers, for the particles to gather on. */
function onLayers(random: () => number, out: THREE.Vector3) {
  const level = Math.floor(random() * LAYERS) - (LAYERS - 1) / 2
  out.set((random() - 0.5) * WIDTH, level * PITCH + (random() - 0.5) * THICK, (random() - 0.5) * WIDTH)
  out.multiplyScalar(SIZE)
}

export function Stack() {
  const group = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const glass = useRef(1)
  const spin = useRef<THREE.Group>(null!)
  const layers = useRef<THREE.Mesh[]>([])

  // One per layer, each with its own number, so that no two boards are laid out alike.
  const slabs = useMemo(() => Array.from({ length: LAYERS }, (_, i) => unitBox(WIDTH, THICK, WIDTH, 0.045, i)), [])
  const modules = useMemo(() => MODULES.map(([, , w, h, d], n) => unitBox(w, h, d, 0.025, MODULE_SEED + n)), [])
  const post = useMemo(() => new THREE.CylinderGeometry(POST.radius, POST.radius, PITCH - THICK + 0.02, 16), [])
  const studio = use(StudioLight)
  const detail = useMemo(() => board(), [])
  const material = useMemo(() => edgeLitMetal(AMBER, studio, { detail }), [studio, detail])
  const steel = useMemo(
    () => new THREE.MeshPhysicalMaterial({ ...METAL, color: '#565d59', roughness: 0.32, envMap: studio, envMapIntensity: 0.6 }),
    [studio],
  )
  useEffect(() => () => slabs.forEach((geometry) => geometry.dispose()), [slabs])
  useEffect(() => () => modules.forEach((geometry) => geometry.dispose()), [modules])
  useEffect(() => () => post.dispose(), [post])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => steel.dispose(), [steel])

  // Where each layer sits, and which way it has turned, before the stack comes together.
  const loose = useMemo(() => {
    const random = seeded(23)
    return Array.from({ length: LAYERS }, () => ({
      x: (random() - 0.5) * 0.9,
      z: (random() - 0.5) * 0.9,
      turn: (random() - 0.5) * 1.6,
      phase: random() * Math.PI * 2,
    }))
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const g = group.current
    const apart = stateAt(APART) + pace.speed * 0.12
    const time = state.clock.elapsedTime
    glass.current = Math.min(1, apart)
    CLOCK.value = time

    const form = formAt(g, state)
    body.current.scale.setScalar(Math.max(0.001, solidAt(form)))
    spin.current.rotation.y += dt * (0.14 + pace.speed * 2) + (form > 0.98 ? drag.velocity * dt : 0)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.2, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.1, 3, dt)

    layers.current.forEach((layer, i) => {
      const from = loose[i]
      const level = i - (LAYERS - 1) / 2
      layer.position.set(
        from.x * apart,
        level * (PITCH + apart * 0.5) + apart * 0.05 * Math.sin(time * 0.7 + from.phase),
        from.z * apart,
      )
      layer.rotation.y = from.turn * apart
    })
  })

  return (
    <group ref={group}>
      <Swarm sample={onLayers} count={800} color={AMBER} seed={29} />
      <group ref={body} scale={0.001}>
      <group ref={spin} scale={SIZE}>
        {Array.from({ length: LAYERS }, (_, i) => (
          <mesh
            key={i}
            ref={(mesh) => {
              if (mesh) layers.current[i] = mesh
            }}
            geometry={slabs[i]}
            material={material}
          >
            {/* The posts it stands on. They hang under it while the stack is apart. */}
            {i > 0 &&
              CORNERS.map(([x, z]) => (
                <mesh
                  key={`${x}${z}`}
                  geometry={post}
                  material={steel}
                  position={[x * POST.at, -PITCH / 2, z * POST.at]}
                />
              ))}
            {i === LAYERS - 1 &&
              MODULES.map(([x, z, , h], n) => (
                <mesh
                  key={n}
                  geometry={modules[n]}
                  material={material}
                  position={[x, THICK / 2 + h / 2 - 0.01, z]}
                />
              ))}
          </mesh>
        ))}
        {/* Sits in the slit between the two middle layers. */}
        <Core color={AMBER} radius={0.045} halo={1.3} power={1.6} />
        <GlassCase size={GLASS} panes={2} open={glass} tint="#fff3df" seed={41} />
      </group>
      </group>
    </group>
  )
}
