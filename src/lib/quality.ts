// How much the scene draws. It starts from a guess about the device and steps down if the
// frame rate can't keep up, so a weak machine gets a simpler picture instead of a slow one.

export type Tier = 0 | 1 | 2

export const TIERS = [
  // Low: no post-processing extras, native-resolution-or-less, half the particles.
  { dpr: 1, bloom: false, focus: false, glass: false, samples: 0, density: 0.45 },
  // Medium: bloom, but no depth of field and no see-through glass (both draw the scene twice).
  { dpr: 1.25, bloom: true, focus: false, glass: false, samples: 2, density: 0.7 },
  // High: everything.
  { dpr: 1.6, bloom: true, focus: true, glass: true, samples: 4, density: 1 },
] as const

function guess(): Tier {
  if (typeof window === 'undefined') return 1
  const forced = new URLSearchParams(window.location.search).get('quality')
  if (forced === 'low') return 0
  if (forced === 'medium') return 1
  if (forced === 'high') return 2

  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const cores = navigator.hardwareConcurrency ?? 4
  if (small || cores <= 4) return 1
  return 2
}

export const quality = {
  tier: guess(),
  /** True when the tier came from `?quality=`, in which case it is left alone. */
  locked: typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('quality'),
  /** Frames per second, averaged over the last second or so. Shown with `?fps`. */
  fps: 0,
}

const listeners = new Set<() => void>()

export function watchQuality(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const qualityTier = () => quality.tier

export function setTier(tier: Tier) {
  if (tier === quality.tier) return
  quality.tier = tier
  listeners.forEach((listener) => listener())
}
