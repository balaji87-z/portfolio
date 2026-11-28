const RINGS = [
  { radius: 1.62, tube: 0.004, opacity: 0.32, rotation: [1.25, 0.2, 0] as const, bead: 0.4 },
  { radius: 1.9, tube: 0.003, opacity: 0.16, rotation: [0.5, 1.1, 0.4] as const, bead: 3.6 },
]

/**
 * Two hair-thin rings around an object, each with a bead riding on it. Put them in a group and
 * turn it to make them orbit.
 */
export function Orbits({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      {RINGS.map((ring) => (
        <mesh key={ring.radius} rotation={[...ring.rotation]}>
          <torusGeometry args={[ring.radius, ring.tube, 8, 180]} />
          <meshBasicMaterial transparent opacity={ring.opacity} color="#dfe8e2" />
          <mesh position={[Math.cos(ring.bead) * ring.radius, Math.sin(ring.bead) * ring.radius, 0]}>
            <sphereGeometry args={[0.016, 12, 12]} />
            <meshBasicMaterial color="#eef4f0" />
          </mesh>
        </mesh>
      ))}
    </group>
  )
}
