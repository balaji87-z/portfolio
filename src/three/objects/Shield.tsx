import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { changed, onSceneClick, play, session, setHover, spin as drag } from '../../lib/session'
import { cue } from '../../lib/sound'
import { pointerState } from '../../lib/store'
import { Core } from '../Core'
import { Orbits } from '../Orbits'
import { FORT, formAt, GREEN, type Keys, pace, RED, seeded, SITES, solidAt, stateAt, STAGE } from '../journey'
import { METAL } from '../materials'
import { Swarm } from '../parts/Swarm'
import { StudioLight } from '../studio'

// Secure: kortex-shield, as the gate in front of the vault. It hangs in pieces while its chapter
// opens and closes up as the camera comes round to the project. Traffic streams through it the
// whole time: ordinary requests pass, attacks stop at it. A click fires an attack of your own.
const OPEN: Keys = [
  [STAGE.secure + 0.1, 1],
  [STAGE.secureBody, 0],
]

/** The shield's outline, or one half of it. `size` scales it about its centre. */
function outline(size: number, half?: 1 | -1) {
  const shape = new THREE.Shape()
  const side = (direction: number) => {
    const k = size * direction
    shape.quadraticCurveTo(0.45 * k, 0.96 * size, 0.85 * k, 0.72 * size)
    shape.lineTo(0.85 * k, -0.05 * size)
    shape.bezierCurveTo(0.85 * k, -0.6 * size, 0.42 * k, -0.92 * size, 0, -1.14 * size)
  }
  shape.moveTo(0, size)
  side(half ?? 1)
  if (half) {
    shape.lineTo(0, size)
    return shape
  }
  // The other side is the same curve walked back up, so draw it mirrored and in reverse.
  shape.bezierCurveTo(-0.42 * size, -0.92 * size, -0.85 * size, -0.6 * size, -0.85 * size, -0.05 * size)
  shape.lineTo(-0.85 * size, 0.72 * size)
  shape.quadraticCurveTo(-0.45 * size, 0.96 * size, 0, size)
  return shape
}

function plate(shape: THREE.Shape, depth: number, bevel: number) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    // Keeps the bevel inside the outline instead of growing the plate.
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 28,
  })
}

/** A second, smaller plate on each front half, set back from the seam, so the face steps up twice. */
const RAISED = { size: 0.5, inset: 0.055, lift: 0.075 }
/** The studs round the rim of the back plate. */
const STUDS = 34
/** The lock where the two halves meet. */
const LOCK = { y: 0.12, z: 0.165 }

/** Where requests come from, where the gate stops them, and where the ones let through end up. */
const START = 30
const GATE = 0.75
const DOOR = new THREE.Vector3(0, FORT.door[1] - SITES.shield[1], FORT.vaultZ - SITES.shield[2] + 2)
/** The share of a request's trip that is spent reaching the gate. */
const REACH = (START - GATE) / (START - DOOR.z)

const LANES = 26
const SHOTS = 5
const RIPPLES = 6

type Lane = {
  /** Where on the face of the shield it arrives. */
  x: number
  y: number
  period: number
  offset: number
  /** How far along it was on the last frame, to tell when it crosses the gate. */
  last: number
}

function lanes() {
  const random = seeded(31)
  return Array.from({ length: LANES }, (): Lane => ({
    x: (random() - 0.5) * 1.25,
    y: (random() - 0.5) * 1.5 - 0.05,
    period: 5 + random() * 5,
    offset: random(),
    last: 0,
  }))
}

/** Whether a lane's request is an attack on a given trip. Changes from one trip to the next. */
const hostile = (lane: number, trip: number) => Math.abs(Math.sin(lane * 12.9898 + trip * 78.233) * 43758.5453) % 1 < 0.42

/** A random point inside the shield's outline, for the particles to gather on. */
function onShield(random: () => number, out: THREE.Vector3) {
  for (;;) {
    out.set((random() - 0.5) * 1.7, random() * 2.14 - 1.14, (random() - 0.5) * 0.3)
    // The outline is straight-sided above the shoulder and narrows to a point below it.
    const below = Math.max(0, -0.05 - out.y) / 1.09
    if (Math.abs(out.x) < 0.85 * (1 - below ** 1.6) && out.y < 0.98 - Math.abs(out.x) * 0.3) return
  }
}

const FORWARD = new THREE.Vector3(0, 0, 1)

export function Shield() {
  const group = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const sway = useRef<THREE.Group>(null!)
  const orbits = useRef<THREE.Group>(null!)
  const back = useRef<THREE.Mesh>(null!)
  const left = useRef<THREE.Mesh>(null!)
  const right = useRef<THREE.Mesh>(null!)
  const lock = useRef<THREE.Group>(null!)
  const studs = useRef<THREE.InstancedMesh>(null!)
  const traffic = useRef<THREE.InstancedMesh>(null!)
  const ripples = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]>([])
  // Given to the plates themselves so their reflections can be turned down: they are big and
  // flat, and one that mirrors a studio light head-on turns solid white.
  const studio = use(StudioLight)

  const geometry = useMemo(
    () => ({
      back: plate(outline(1), 0.1, 0.045),
      left: plate(outline(0.8, -1), 0.05, 0.035),
      right: plate(outline(0.8, 1), 0.05, 0.035),
      raisedLeft: plate(outline(RAISED.size, -1), 0.03, 0.02),
      raisedRight: plate(outline(RAISED.size, 1), 0.03, 0.02),
      stud: new THREE.SphereGeometry(0.019, 12, 8),
      lock: new THREE.CylinderGeometry(0.13, 0.155, 0.08, 6),
      lamp: new THREE.CylinderGeometry(0.055, 0.055, 0.02, 6),
      light: new THREE.ShapeGeometry(outline(0.825), 28),
      request: new THREE.SphereGeometry(1, 8, 8),
      ripple: new THREE.RingGeometry(0.82, 1, 40),
    }),
    [],
  )
  useEffect(() => () => Object.values(geometry).forEach((g) => g.dispose()), [geometry])
  useEffect(() => {
    // Evenly round the rim, sitting on the face of the back plate.
    const matrix = new THREE.Matrix4()
    outline(0.912)
      .getSpacedPoints(STUDS)
      .slice(0, STUDS)
      .forEach((point, i) => studs.current.setMatrixAt(i, matrix.makeTranslation(point.x, point.y, 0.145)))
    studs.current.instanceMatrix.needsUpdate = true
  }, [])
  const colors = useMemo(
    () => ({
      glow: new THREE.Color(GREEN).multiplyScalar(1.5),
      attack: new THREE.Color(RED).multiplyScalar(1.7),
      benign: new THREE.Color('#dfe9e4').multiplyScalar(1.1),
    }),
    [],
  )

  const scratchRef = useRef({
    lanes: lanes(),
    /** Attacks fired by the visitor: where each started, where it lands and when it set off. */
    shots: Array.from({ length: SHOTS }, () => ({ from: new THREE.Vector3(), to: new THREE.Vector3(), start: -10, landed: true })),
    ripples: Array.from({ length: RIPPLES }, () => ({ start: -10 })),
    nextRipple: 0,
    nextShot: 0,
    time: 0,
    live: false,
    camera: null as THREE.Camera | null,
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    target: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
    scale: new THREE.Vector3(),
    direction: new THREE.Vector3(),
    origin: new THREE.Vector3(),
  })

  /** A ring spreading over the face of the shield from where something hit it. */
  const ripple = (x: number, y: number) => {
    const s = scratchRef.current
    const slot = s.nextRipple++ % RIPPLES
    s.ripples[slot].start = s.time
    ripples.current[slot]?.position.set(x, y, GATE + 0.02)
  }

  useEffect(
    () =>
      onSceneClick((x, y) => {
        const s = scratchRef.current
        if (!s.live || !s.camera) return false
        // It sets off from just in front of the camera, along the line of the click.
        s.raycaster.setFromCamera(s.ndc.set(x, y), s.camera)
        const shot = s.shots[s.nextShot++ % SHOTS]
        shot.from.copy(s.raycaster.ray.origin).addScaledVector(s.raycaster.ray.direction, 1.5)
        group.current.worldToLocal(shot.from)
        shot.to.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.1, GATE)
        shot.start = s.time
        shot.landed = false
        return true
      }),
    [],
  )

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const s = scratchRef.current
    const g = group.current
    const open = stateAt(OPEN) + pace.speed * 0.1
    const time = state.clock.elapsedTime
    s.time = time
    s.camera = state.camera

    const form = formAt(g, state)
    const solid = solidAt(form)
    body.current.scale.setScalar(Math.max(0.001, solid))
    // The gate can be fired at while the camera is at either of its two stops.
    const live = session.entered && pace.at > STAGE.secure - 0.4 && pace.at < STAGE.secureBody + 0.4
    if (live !== s.live) {
      s.live = live
      if (!live && play.action === 'fire') setHover(null, '')
    }
    if (live) setHover(null, pointerState.active && !pointerState.overUi ? 'fire' : '')

    // A shield seen edge-on is a line, so it swings from side to side instead of spinning.
    sway.current.rotation.y = Math.sin(time * 0.4) * 0.22 + open * 0.5
    body.current.rotation.y += (form > 0.98 ? drag.velocity * dt : 0) - body.current.rotation.y * Math.min(1, dt * 1.2)
    body.current.rotation.x = THREE.MathUtils.damp(body.current.rotation.x, pointerState.y * -0.2, 3, dt)
    orbits.current.rotation.z += dt * 0.1
    orbits.current.rotation.x += dt * 0.06

    // The layers hang apart until the shield closes: back plate, light, then the two front halves.
    back.current.position.z = -0.2 - open * 0.45
    left.current.position.set(-0.012 - open * 0.3, 0, 0.045 + open * 0.45)
    right.current.position.set(0.012 + open * 0.3, 0, 0.045 + open * 0.45)
    // The lock rides out with the halves and turns shut as they meet.
    lock.current.position.z = LOCK.z + open * 0.62
    lock.current.rotation.z = open * 1.6

    let counted = false
    s.lanes.forEach((lane, i) => {
      const trip = time / lane.period + lane.offset
      const u = trip % 1
      const attack = hostile(i, Math.floor(trip))
      // Requests fan in from across the hall, and the ones let through close on the vault door.
      s.target.set(lane.x, lane.y, GATE)
      if (u < REACH) {
        const t = u / REACH
        s.position.set(lane.x * 11, lane.y * 2.4 + 0.6, START).lerp(s.target, t)
        s.direction.copy(s.target).sub(s.position)
        s.scale.set(0.02, 0.02, 0.42).multiplyScalar(Math.min(1, t * 6))
      } else if (attack) {
        // Stopped: it flares where it lands and is gone.
        const after = (u - REACH) * lane.period
        s.position.copy(s.target)
        s.direction.copy(FORWARD)
        s.scale.setScalar(0.11 * Math.max(0, 1 - after * 3.5))
      } else {
        const t = (u - REACH) / (1 - REACH)
        s.position.copy(s.target).lerp(DOOR, t)
        s.direction.copy(DOOR).sub(s.target)
        s.scale.set(0.02, 0.02, 0.42).multiplyScalar(1 - t * t)
      }
      s.rotation.setFromUnitVectors(FORWARD, s.direction.normalize())
      s.scale.multiplyScalar(solid)
      traffic.current.setMatrixAt(i, s.matrix.compose(s.position, s.rotation, s.scale))
      traffic.current.setColorAt(i, attack ? colors.attack : colors.benign)

      if (live && lane.last < REACH && u >= REACH && solid > 0.99) {
        if (attack) {
          play.blocked++
          ripple(lane.x, lane.y)
          cue('block')
        } else {
          play.passed++
          cue('pass')
        }
        counted = true
      }
      lane.last = u
    })

    s.shots.forEach((shot, n) => {
      const t = (time - shot.start) / 0.5
      if (t >= 1 && !shot.landed) {
        shot.landed = true
        play.blocked++
        ripple(shot.to.x, shot.to.y)
        cue('block')
        counted = true
      }
      if (t < 1) {
        s.position.copy(shot.from).lerp(shot.to, t * t)
        s.direction.copy(shot.to).sub(shot.from).normalize()
        s.scale.set(0.035, 0.035, 0.7)
      } else {
        s.position.copy(shot.to)
        s.direction.copy(FORWARD)
        s.scale.setScalar(0.2 * Math.max(0, 1 - (t - 1) * 1.6))
      }
      s.rotation.setFromUnitVectors(FORWARD, s.direction)
      traffic.current.setMatrixAt(LANES + n, s.matrix.compose(s.position, s.rotation, s.scale))
      traffic.current.setColorAt(LANES + n, colors.attack)
    })
    traffic.current.instanceMatrix.needsUpdate = true
    if (traffic.current.instanceColor) traffic.current.instanceColor.needsUpdate = true
    if (counted) changed()

    ripples.current.forEach((ring, n) => {
      const t = (time - s.ripples[n].start) / 0.6
      ring.visible = t >= 0 && t < 1
      ring.scale.setScalar(0.08 + t * 0.55)
      ring.material.opacity = (1 - t) * 0.9
    })
  })

  return (
    <group ref={group}>
      <Swarm sample={onShield} count={800} color={GREEN} seed={37} />

      <group ref={body} scale={0.001}>
        <group ref={sway}>
          <mesh ref={back} geometry={geometry.back} position={[0, 0, -0.2]}>
            <meshPhysicalMaterial {...METAL} envMap={studio} envMapIntensity={0.55} />
            <instancedMesh ref={studs} args={[geometry.stud, undefined, STUDS]} frustumCulled={false}>
              <meshPhysicalMaterial {...METAL} color="#565d59" envMap={studio} envMapIntensity={0.7} />
            </instancedMesh>
          </mesh>
          {/* Shows as a lit line around the front plates and down the seam between them. */}
          <mesh geometry={geometry.light} position={[0, 0, -0.02]}>
            <meshBasicMaterial color={colors.glow} />
          </mesh>
          <mesh ref={left} geometry={geometry.left}>
            <meshPhysicalMaterial {...METAL} envMap={studio} envMapIntensity={0.55} />
            <mesh geometry={geometry.raisedLeft} position={[-RAISED.inset, -0.03, RAISED.lift]}>
              <meshPhysicalMaterial {...METAL} envMap={studio} envMapIntensity={0.55} />
            </mesh>
          </mesh>
          <mesh ref={right} geometry={geometry.right}>
            <meshPhysicalMaterial {...METAL} envMap={studio} envMapIntensity={0.55} />
            <mesh geometry={geometry.raisedRight} position={[RAISED.inset, -0.03, RAISED.lift]}>
              <meshPhysicalMaterial {...METAL} envMap={studio} envMapIntensity={0.55} />
            </mesh>
          </mesh>
          {/* The lock over the seam: a six-sided boss with a lit centre. */}
          <group ref={lock} position={[0, LOCK.y, LOCK.z]}>
            <mesh geometry={geometry.lock} rotation={[Math.PI / 2, 0, 0]}>
              <meshPhysicalMaterial {...METAL} color="#4a514d" envMap={studio} envMapIntensity={0.6} flatShading />
            </mesh>
            <mesh geometry={geometry.lamp} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.035]}>
              <meshBasicMaterial color={colors.glow} />
            </mesh>
          </group>
          {/* Behind the shield, so it is lit from the back. */}
          <group position={[0, 0, -0.75]}>
            <Core color={GREEN} radius={0.07} halo={2.6} power={6} />
          </group>
        </group>

        <group ref={orbits}>
          <Orbits />
        </group>
      </group>

      {/* Requests on their way to the vault, and the attacks the visitor fires. */}
      <instancedMesh ref={traffic} args={[geometry.request, undefined, LANES + SHOTS]} frustumCulled={false}>
        <meshBasicMaterial />
      </instancedMesh>
      {Array.from({ length: RIPPLES }, (_, n) => (
        <mesh
          key={n}
          ref={(mesh) => {
            if (mesh) ripples.current[n] = mesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
          }}
          geometry={geometry.ripple}
          visible={false}
        >
          <meshBasicMaterial color={colors.attack} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  )
}
