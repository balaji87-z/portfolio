import { useSyncExternalStore } from 'react'
import { breakSection } from '../content'
import { play, snapshot, watch } from '../lib/session'

const pad = (n: number, width: number) => String(n).padStart(width, '0')

/**
 * Under a project's object: what can be done to it, and the running score. `kind` picks which
 * of the two objects this is about.
 */
export function Status({ kind }: { kind: 'break' | 'secure' }) {
  useSyncExternalStore(watch, snapshot)

  return kind === 'break' ? (
    <p className="status">
      <span className="pointer-coarse:hidden">Each cube is a lab. Point to read it, click to capture its flag, drag to turn.</span>
      <span className="hidden pointer-coarse:inline">Each cube is a lab. Tap one to capture its flag, drag to turn.</span>
      <b>
        Flags {pad(play.captured.size, 2)} / {breakSection.labs.length}
      </b>
    </p>
  ) : (
    <p className="status">
      <span className="pointer-coarse:hidden">Requests are streaming through the gate. Click to fire an attack at it.</span>
      <span className="hidden pointer-coarse:inline">Requests are streaming through the gate. Tap to fire an attack at it.</span>
      <b>
        Blocked {pad(play.blocked, 3)} <i>/</i> Passed {pad(play.passed, 3)}
      </b>
    </p>
  )
}
