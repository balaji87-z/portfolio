// What the visitor has done this visit: entered the site, touched the objects. The 3D scene
// writes to it every frame, so it is a plain object; the few parts of the interface that show
// it subscribe with `watch`.

export const session = {
  /** False while the entrance screen is up. The flight and its sound start on entering. */
  entered: false,
  /** `performance.now()` at the moment of entering. */
  enteredAt: 0,
}

export type Hover = { title: string; lines: string[] }

export const play = {
  /** Which ZAP-LABS labs have been captured, by index. */
  captured: new Set<number>(),
  blocked: 0,
  passed: 0,
  /** What the pointer is over in the scene, if anything. */
  hover: null as Hover | null,
  /** What a click would do right now: nothing, capture a lab, or fire an attack at the gate. */
  action: '' as '' | 'capture' | 'fire',
}

/** Turning an object by dragging: how fast it is turning, and whether a drag is under way. */
export const spin = { velocity: 0, dragging: false }

const listeners = new Set<() => void>()
let version = 0

/** Call after changing `play`, so the interface redraws. */
export function changed() {
  version++
  listeners.forEach((listener) => listener())
}

export function watch(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const snapshot = () => version

/** Sets what the pointer is over, redrawing only if it changed. */
export function setHover(hover: Hover | null, action: (typeof play)['action']) {
  if (play.hover?.title === hover?.title && play.action === action && play.hover?.lines[1] === hover?.lines[1]) return
  play.hover = hover
  play.action = action
  changed()
}

/** Clicks on the scene, for the objects to act on. Each is handled by whichever object claims it. */
type Click = (x: number, y: number) => boolean
const clicks = new Set<Click>()

export function onSceneClick(handler: Click) {
  clicks.add(handler)
  return () => {
    clicks.delete(handler)
  }
}

export function sceneClick(x: number, y: number) {
  for (const handler of clicks) if (handler(x, y)) return
}
