import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { breakSection } from '../../content'
import { changed, onSceneClick, play, session, setHover, spin as drag } from '../../lib/session'
import { cue } from '../../lib/sound'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { formAt, type Keys, pace, RED, seeded, solidAt, STAGE, stateAt } from '../journey'
import { type Detail, edgeLitMetal, unitBox } from '../materials'
import { GlassCase } from '../parts/GlassCase'
import { Swarm } from '../parts/Swarm'
import { StudioLight } from '../studio'

// Break: ZAP-LABS itself. A block of twenty cubes, one per lab, sealed in glass. The glass
// shatters and the block bursts as the camera comes round to the project, after which each
// cube can be pointed at to see which lab it is, and clicked to capture it.
const BURST: Keys = [
  [STAGE.break + 0.3, 0],
  [STAGE.breakBody, 1],
  [STAGE.breakProof, 1.35],
]
const SHATTER: Keys = [
  [STAGE.break + 0.25, 0],
  [STAGE.break + 0.8, 1],
]
const SIZE = 0.78
const PITCH = 0.66
const CUBE = PITCH * 0.94
const GLASS: [number, number, number] = [2.5, 2.5, 2.5]

type Cell = {
  home: THREE.Vector3
  /** The way it flies when the block bursts. */
  out: THREE.Vector3
  axis: THREE.Vector3
  /** How far it flies and how much it tumbles, relative to the others. */
  reach: number
  spin: number
  phase: number
}

/** A 3 by 3 by 3 block with its middle and the middle of each face left out leaves exactly twenty. */
function cells() {
  const random = seeded(7)
  const list: Cell[] = []
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if ([x, y, z].filter((n) => n === 0).length >= 2) continue
        const home = new THREE.Vector3(x, y, z).multiplyScalar(PITCH)
        const jitter = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5)
        list.push({
          home,
          out: home.clone().normalize().addScaledVector(jitter, 0.6).normalize(),
          axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
          reach: 0.5 + random() * 0.95,
          spin: (random() - 0.5) * 3.2,
          phase: random() * Math.PI * 2,
        })
      }
    }
  }
  return list
}

const LAYOUT = cells()

/** A random point on the surface of the block, for the particles to gather on. */
function onBlock(random: () => number, out: THREE.Vector3) {
  const cell = LAYOUT[Math.floor(random() * LAYOUT.length)]
  out.set(random() - 0.5, random() - 0.5, random() - 0.5)
  const axis = Math.floor(random() * 3)
  out.setComponent(axis, random() < 0.5 ? -0.5 : 0.5)
  out.multiplyScalar(CUBE).add(cell.home).applyEuler(STANCE).multiplyScalar(SIZE)
}

const ATLAS = { columns: 5, rows: 4, cell: 128 }

/** The lab numbers, 01 to 20, on one sheet for the cubes to carry on their faces. */
function numberSheet() {
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS.columns * ATLAS.cell
  canvas.height = ATLAS.rows * ATLAS.cell
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 4
  const draw = () => {
    const context = canvas.getContext('2d')!
    context.fillStyle = '#000'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#fff'
    context.font = `500 ${ATLAS.cell * 0.62}px 'Geist Mono Variable', ui-monospace, monospace`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    LAYOUT.forEach((_, i) => {
      context.fillText(
        String(i + 1).padStart(2, '0'),
        ((i % ATLAS.columns) + 0.5) * ATLAS.cell,
        (Math.floor(i / ATLAS.columns) + 0.54) * ATLAS.cell,
      )
    })
    texture.needsUpdate = true
  }
  draw()
  return { texture, draw }
}

/** Each cube is a crate: a panel set into every face, a bolt in each corner, and its lab's number. */
function crate(numbers: THREE.Texture): Detail {
  return {
    key: 'crate',
    uniforms: { uNumbers: { value: numbers } },
    head: /* glsl */ `uniform sampler2D uNumbers;`,
    fragment: /* glsl */ `
      float seam = detailLine(detailBox(face, vec2(0.76), 0.12), 0.011);
      float bolt = detailFill(length(abs(face) - 0.875) - 0.032);

      // The number is on the four sides. Top and bottom are vents.
      float side = step(0.5, abs(faceAxis - 1.0));
      vec2 inCell = face / 0.92 + 0.5;
      vec2 inside = step(vec2(0.0), inCell) * step(inCell, vec2(1.0));
      float lab = floor(vSeed + 0.5);
      vec2 cell = vec2(mod(lab, ${ATLAS.columns}.0), floor(lab / ${ATLAS.columns}.0));
      vec2 sheet = vec2((cell.x + inCell.x) / ${ATLAS.columns}.0, 1.0 - (cell.y + 1.0 - inCell.y) / ${ATLAS.rows}.0);
      float number = texture2D(uNumbers, sheet).r * inside.x * inside.y * side;

      vec2 slot = vec2(face.x, abs(fract(face.y * 5.0) - 0.5) * 0.2);
      float vent = detailFill(detailBox(slot, vec2(0.44, 0.036), 0.036)) * step(abs(face.y), 0.42) * (1.0 - side);

      detailDark = faceFlat * max(max(seam, bolt), vent) * 0.92;
      // The number is faint until its cube is pointed at or captured.
      detailGlow = uEdge * faceFlat * (number * (0.1 + vLit * 0.9) + seam * 0.05);
    `,
  }
}

/** Stood on a corner, so three faces show at once. */
const STANCE = new THREE.Euler(0.62, 0.78, 0)

function describe(index: number) {
  const lab = breakSection.labs[index]
  return {
    title: lab.title,
    lines: [
      `Lab ${String(index + 1).padStart(2, '0')} \u00b7 ${lab.group}`,
      play.captured.has(index) ? 'Flag captured' : `${lab.level} \u00b7 ${lab.points} pts`,
    ],
  }
}

export function Range() {
  const group = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const spin = useRef<THREE.Group>(null!)
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const glass = useRef(0)

  const geometry = useMemo(() => {
    const box = unitBox(CUBE, CUBE, CUBE, 0.045)
    box.setAttribute('aLit', new THREE.InstancedBufferAttribute(new Float32Array(LAYOUT.length), 1))
    box.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from(LAYOUT, (_, i) => i), 1))
    return box
  }, [])
  const studio = use(StudioLight)
  const numbers = useMemo(() => numberSheet(), [])
  const material = useMemo(
    () => edgeLitMetal(RED, studio, { lit: true, detail: crate(numbers.texture) }),
    [studio, numbers],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => numbers.texture.dispose(), [numbers])
  // The font the numbers are set in may arrive after they were first drawn.
  useEffect(() => {
    let live = true
    void document.fonts.ready.then(() => live && numbers.draw())
    return () => {
      live = false
    }
  }, [numbers])

  const scratchRef = useRef({
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
    scale: new THREE.Vector3(),
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    hits: [] as THREE.Intersection[],
    hovered: -1,
    /** Whether the cubes can be touched right now: burst open, with the camera beside them. */
    live: false,
    camera: null as THREE.Camera | null,
  })

  /** Which cube, if any, is under a point on the screen. */
  const cubeAt = (x: number, y: number) => {
    const s = scratchRef.current
    if (!s.camera) return -1
    s.raycaster.setFromCamera(s.ndc.set(x, y), s.camera)
    // The cubes move every frame, so the bounds Three keeps for the whole mesh are out of date.
    mesh.current.boundingSphere = null
    s.hits.length = 0
    mesh.current.raycast(s.raycaster, s.hits)
    s.hits.sort((a, b) => a.distance - b.distance)
    return s.hits[0]?.instanceId ?? -1
  }

  useEffect(
    () =>
      onSceneClick((x, y) => {
        const s = scratchRef.current
        if (!s.live) return false
        // Whatever is lit up under the pointer is what gets captured, even if the block has
        // drifted a hair since it was lit.
        const index = s.hovered >= 0 ? s.hovered : cubeAt(x, y)
        if (index < 0) return false
        if (play.captured.has(index)) play.captured.delete(index)
        else {
          play.captured.add(index)
          cue('capture')
        }
        play.hover = pointerState.active ? describe(index) : null
        changed()
        return true
      }),
    [],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const s = scratchRef.current
    const g = group.current
    const burst = stateAt(BURST) + pace.speed * 0.12
    const time = state.clock.elapsedTime
    glass.current = stateAt(SHATTER)
    s.camera = state.camera

    const form = formAt(g, state)
    body.current.scale.setScalar(Math.max(0.001, solidAt(form)))
    const near = form > 0.98
    s.live = near && burst > 0.6 && session.entered

    // Pointing at a cube holds the block still, so it can be clicked.
    const pointing = s.live && pointerState.active && !pointerState.overUi && !drag.dragging
    const hovered = pointing ? cubeAt(pointerState.x, pointerState.y) : -1
    if (hovered !== s.hovered || (hovered >= 0 && play.action !== 'capture')) {
      if (hovered >= 0) setHover(describe(hovered), 'capture')
      else if (s.hovered >= 0) setHover(null, '')
      s.hovered = hovered
    }

    spin.current.rotation.y += dt * ((hovered >= 0 ? 0.01 : 0.14) + pace.speed * 2) + (near ? drag.velocity * dt : 0)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, pointerState.y * -0.2, 3, dt)
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, pointerState.x * -0.1, 3, dt)

    const lit = geometry.getAttribute('aLit') as THREE.InstancedBufferAttribute
    LAYOUT.forEach((cell, i) => {
      const drift = burst * cell.reach * (1 + 0.06 * Math.sin(time * 0.6 + cell.phase))
      s.position.copy(cell.home).addScaledVector(cell.out, drift)
      s.rotation.setFromAxisAngle(cell.axis, burst * (cell.spin + 0.2 * Math.sin(time * 0.4 + cell.phase)))
      s.scale.setScalar(1 - 0.08 * Math.min(burst, 1) + (i === hovered ? 0.1 : 0))
      mesh.current.setMatrixAt(i, s.matrix.compose(s.position, s.rotation, s.scale))

      const target = play.captured.has(i) ? 1 : i === hovered ? 0.5 : 0
      lit.setX(i, THREE.MathUtils.damp(lit.getX(i), target, 10, dt))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    lit.needsUpdate = true
  })

  return (
    <group ref={group}>
      <Swarm sample={onBlock} count={900} color={RED} seed={11} />
      <group ref={body} scale={0.001}>
        <group ref={spin} scale={SIZE}>
          <group rotation={STANCE}>
            {/* The cubes move every frame, so the mesh's own bounds can't be trusted for culling. */}
            <instancedMesh ref={mesh} args={[geometry, material, LAYOUT.length]} frustumCulled={false} />
            <Core color={RED} halo={1.8} power={14} />
            <GlassCase size={GLASS} panes={3} open={glass} tint="#ffe3e6" vanish seed={19} />
          </group>
        </group>
      </group>
    </group>
  )
}
