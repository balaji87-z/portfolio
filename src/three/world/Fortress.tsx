import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { cue } from '../../lib/sound'
import { AMBER, FORT, GREEN, type Keys, SCREENS, seeded, SITES, STAGE, stateAt } from '../journey'
import { archMaterial, archTime } from './arch'

// The fortress: an outer wall across the valley, a hall of machines behind it, and a vault at
// the far end. The first project blows a hole in the wall, and the camera goes in through it.

const HEIGHT = 22
const HALL_LENGTH = FORT.wallZ - FORT.vaultZ
const HALL_MIDDLE = (FORT.wallZ + FORT.vaultZ) / 2

/** The wall gives way while the first project bursts. */
const BREACH: Keys = [
  [STAGE.break + 0.3, 0],
  [STAGE.breakBody, 1],
]

const BLOCK = [2.6, 2.2, 2.2] as const

type Block = {
  home: THREE.Vector3
  /** How much of the blast reaches it: 1 at the middle of the hole, 0 outside it. */
  hit: number
  /** The way it is thrown, and how far. */
  out: THREE.Vector3
  axis: THREE.Vector3
  turn: number
}

function blocks() {
  const random = seeded(61)
  const list: Block[] = []
  const columns = Math.ceil((FORT.halfWidth * 2 + 6) / BLOCK[0])
  const rows = Math.round(HEIGHT / BLOCK[1])
  const centre = new THREE.Vector3(...FORT.breach)
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column <= columns; column++) {
      // Laid like bricks: every other row is shifted by half a block.
      const x = (column - columns / 2) * BLOCK[0] + (row % 2 ? BLOCK[0] / 2 : 0)
      const home = new THREE.Vector3(x, (row + 0.5) * BLOCK[1], FORT.wallZ)
      const away = home.clone().sub(centre)
      const distance = away.length()
      const hit = 1 - THREE.MathUtils.smoothstep(distance, FORT.breachRadius * 0.72, FORT.breachRadius * 1.25)
      // Thrown outward from the middle of the hole and a little inward, so the way through stays clear.
      const out = (distance > 0.5 ? away.normalize() : new THREE.Vector3(random() - 0.5, random() - 0.5, 0).normalize())
        .add(new THREE.Vector3((random() - 0.5) * 0.7, (random() - 0.5) * 0.7, -0.25 - random() * 0.9))
        .normalize()
        .multiplyScalar(5 + random() * 9)
      list.push({
        home,
        hit,
        out,
        axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
        turn: (random() - 0.5) * 6,
      })
    }
  }
  return list
}

function OuterWall() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const layout = useMemo(() => blocks(), [])
  const geometry = useMemo(() => new THREE.BoxGeometry(BLOCK[0] * 0.985, BLOCK[1] * 0.985, BLOCK[2]), [])
  const material = useMemo(
    () => archMaterial({ color: '#2a3331', half: [BLOCK[0] / 2, BLOCK[1] / 2, BLOCK[2] / 2], seams: 0.16 }),
    [],
  )
  const cap = useMemo(() => archMaterial({ color: '#1d2422', half: [1, 0.7, 1.5], strip: 2.6, stripWidth: 0.3 }), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => cap.dispose(), [cap])

  const scratchRef = useRef({
    drawn: -1,
    matrix: new THREE.Matrix4(),
    position: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
    scale: new THREE.Vector3(1, 1, 1),
  })

  useFrame((state) => {
    const s = scratchRef.current
    const breach = stateAt(BREACH)
    const time = state.clock.elapsedTime
    // Only the loose blocks keep moving, and only once there are any.
    if (breach === s.drawn && breach === 0) return
    if (s.drawn < 0.08 && breach >= 0.08 && s.drawn >= 0) cue('breach')
    s.drawn = breach

    layout.forEach((block, i) => {
      const loose = breach * block.hit
      s.position.copy(block.home)
      s.rotation.identity()
      if (loose > 0) {
        const drift = 1 + 0.04 * Math.sin(time * 0.5 + i)
        s.position.addScaledVector(block.out, loose * drift)
        s.rotation.setFromAxisAngle(block.axis, loose * block.turn + 0.1 * Math.sin(time * 0.3 + i) * loose)
      }
      mesh.current.setMatrixAt(i, s.matrix.compose(s.position, s.rotation, s.scale))
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, material, layout.length]} frustumCulled={false} />
      {/* A lit beam along the top, which also hides the ragged brickwork at the ends. */}
      <mesh position={[0, HEIGHT + 0.7, FORT.wallZ]} material={cap}>
        <boxGeometry args={[FORT.halfWidth * 2 + 12, 1.4, 3]} />
      </mesh>
    </>
  )
}

/** The floor, the side walls and the beams overhead. */
function Hall() {
  const materials = useMemo(
    () => ({
      floor: archMaterial({ color: '#121716', glow: '#8fb3a6', grid: 0.22 }),
      wall: archMaterial({ color: '#242c2a', half: [1.2, HEIGHT / 2, 1], strip: 0.9, stripAt: 0.7, stripWidth: 0.16 }),
      beam: archMaterial({ color: '#1a201f', half: [1, 0.55, 0.55], strip: 0.45, stripWidth: 0.07, glow: AMBER }),
    }),
    [],
  )
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])

  const beams = useMemo(
    () => Array.from({ length: 6 }, (_, i) => FORT.wallZ - 14 - i * ((HALL_LENGTH - 24) / 5)),
    [],
  )

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, HALL_MIDDLE]} material={materials.floor}>
        <planeGeometry args={[FORT.halfWidth * 2, HALL_LENGTH]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (FORT.halfWidth + 1.2), HEIGHT / 2, HALL_MIDDLE]} material={materials.wall}>
          <boxGeometry args={[2.4, HEIGHT, HALL_LENGTH + 2]} />
        </mesh>
      ))}
      {beams.map((z) => (
        <mesh key={z} position={[0, HEIGHT - 1.5, z]} material={materials.beam}>
          <boxGeometry args={[FORT.halfWidth * 2, 1.1, 1.1]} />
        </mesh>
      ))}
    </>
  )
}

const RACK = [1.5, 5.4, 2.7] as const

/** Rows of machines down both sides of the hall: the inner workings. */
function Racks() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const places = useMemo(() => {
    const keepClear = [...Object.values(SITES), ...Object.values(SCREENS)]
    const list: [number, number][] = []
    for (let z = FORT.wallZ - 9; z > FORT.vaultZ + 7; z -= 5.4) {
      for (const x of [15, 21.5, 28, 34.5]) {
        for (const side of [-1, 1]) {
          const clear = keepClear.every(([sx, , sz]) => Math.hypot(sx - x * side, sz - z) > 13)
          if (clear) list.push([x * side, z])
        }
      }
    }
    return list
  }, [])
  const geometry = useMemo(() => new THREE.BoxGeometry(...RACK), [])
  const material = useMemo(
    () =>
      archMaterial({
        color: '#171d1c',
        half: [RACK[0] / 2, RACK[1] / 2, RACK[2] / 2],
        seams: 0.05,
        lamps: 1.5,
        glow: AMBER,
        glowB: GREEN,
      }),
    [],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4()
    places.forEach(([x, z], i) => mesh.current.setMatrixAt(i, matrix.makeTranslation(x, RACK[1] / 2, z)))
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [places])

  return <instancedMesh ref={mesh} args={[geometry, material, places.length]} />
}

/** The door rolls aside as the camera leaves the last project for the vault. */
const DOOR: Keys = [
  [STAGE.secureProof + 0.02, 0],
  [STAGE.secureProof + 0.42, 1],
]

const BOLTS = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2)

/** The wall at the end of the hall, the round door in it, and the chamber behind. */
function Vault() {
  const door = useRef<THREE.Group>(null!)
  const opened = useRef(0)

  const wall = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-FORT.halfWidth - 3, 0)
    shape.lineTo(FORT.halfWidth + 3, 0)
    shape.lineTo(FORT.halfWidth + 3, HEIGHT + 4)
    shape.lineTo(-FORT.halfWidth - 3, HEIGHT + 4)
    shape.closePath()
    const hole = new THREE.Path()
    hole.absarc(FORT.door[0], FORT.door[1], FORT.doorRadius, 0, Math.PI * 2, true)
    shape.holes.push(hole)
    return new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: false, curveSegments: 48 })
  }, [])
  useEffect(() => () => wall.dispose(), [wall])

  const materials = useMemo(
    () => ({
      wall: archMaterial({ color: '#262f2d' }),
      door: archMaterial({ color: '#3a4643' }),
      chamber: archMaterial({ color: '#1a2120', glow: GREEN, slits: 0.24, side: THREE.BackSide }),
      floor: archMaterial({ color: '#101514', glow: GREEN, grid: 0.16 }),
    }),
    [],
  )
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])
  const glow = useMemo(() => new THREE.Color(GREEN).multiplyScalar(0.3), [])

  useFrame(() => {
    const open = stateAt(DOOR)
    if (opened.current < 0.05 && open >= 0.05) cue('breach')
    opened.current = open
    // It rolls: the further it has moved, the further it has turned.
    door.current.position.x = FORT.door[0] - open * FORT.doorRadius * 2.5
    door.current.rotation.z = open * 2.5
  })

  // Leaves a gap in the chamber wall where it meets the door.
  const gap = Math.asin((FORT.doorRadius + 3) / FORT.chamberRadius)

  return (
    <>
      <mesh geometry={wall} material={materials.wall} position={[0, 0, FORT.vaultZ]} />

      <group ref={door} position={[FORT.door[0], FORT.door[1], FORT.vaultZ + 1.9]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.door}>
          <cylinderGeometry args={[FORT.doorRadius + 0.5, FORT.doorRadius + 0.5, 1.2, 64]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.5]} material={materials.door}>
          <cylinderGeometry args={[FORT.doorRadius * 0.62, FORT.doorRadius * 0.7, 0.9, 64]} />
        </mesh>
        {[0.74, 0.3].map((size) => (
          <mesh key={size} position={[0, 0, size > 0.5 ? 0.62 : 0.97]}>
            <torusGeometry args={[FORT.doorRadius * size, 0.022, 8, 96]} />
            <meshBasicMaterial color={glow} />
          </mesh>
        ))}
        {BOLTS.map((angle) => (
          <mesh
            key={angle}
            position={[Math.cos(angle) * FORT.doorRadius * 0.87, Math.sin(angle) * FORT.doorRadius * 0.87, 0.7]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.door}
          >
            <cylinderGeometry args={[0.32, 0.32, 0.5, 6]} />
          </mesh>
        ))}
        {/* The handle: three spokes. */}
        {[0, 1, 2].map((n) => (
          <mesh key={n} position={[0, 0, 1.05]} rotation={[0, 0, (n / 3) * Math.PI]} material={materials.door}>
            <boxGeometry args={[FORT.doorRadius * 0.56, 0.22, 0.22]} />
          </mesh>
        ))}
      </group>

      <mesh position={[FORT.chamber[0], HEIGHT / 2 + 2, FORT.chamber[2]]} material={materials.chamber}>
        <cylinderGeometry
          args={[FORT.chamberRadius, FORT.chamberRadius, HEIGHT + 4, 96, 1, true, gap, Math.PI * 2 - gap * 2]}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[FORT.chamber[0], 0, FORT.chamber[2]]} material={materials.floor}>
        <circleGeometry args={[FORT.chamberRadius, 96]} />
      </mesh>
    </>
  )
}

export function Fortress() {
  useFrame((state) => {
    archTime.value = state.clock.elapsedTime
  })

  return (
    <>
      <OuterWall />
      <Hall />
      <Racks />
      <Vault />
    </>
  )
}
