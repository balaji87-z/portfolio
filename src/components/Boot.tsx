import { useEffect, useRef, useState } from 'react'
import { site, summary } from '../content'

const STEPS = ['Load typefaces', 'Load the scene', 'Start the renderer', 'Warm up shaders']

/**
 * The entrance: what is being loaded, a bar that fills as it arrives, and a button to go in.
 * Going in is also the click browsers need before they will play sound.
 */
export function Boot({
  ready,
  failed,
  onEnter,
}: {
  /** True once the 3D scene has started drawing. */
  ready: boolean
  /** True if there is no 3D scene to wait for. */
  failed: boolean
  onEnter: (withSound: boolean) => void
}) {
  const [done, setDone] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let live = true
    void document.fonts.ready.then(() => live && setDone((n) => Math.max(n, 1)))
    // Never leave a visitor stuck here: after a while the button works whatever has loaded.
    const giveUp = window.setTimeout(() => live && setDone(STEPS.length), 9000)
    return () => {
      live = false
      window.clearTimeout(giveUp)
    }
  }, [])

  useEffect(() => {
    if (!ready && !failed) return
    // Once the renderer is up, give it a moment to compile what it will draw first.
    const step = window.setTimeout(() => setDone((n) => Math.max(n, 3)), 250)
    const last = window.setTimeout(() => setDone(STEPS.length), failed ? 300 : 1100)
    return () => {
      window.clearTimeout(step)
      window.clearTimeout(last)
    }
  }, [ready, failed])

  const loaded = done >= STEPS.length
  useEffect(() => {
    if (loaded) button.current?.focus({ preventScroll: true })
  }, [loaded])

  const enter = (withSound: boolean) => {
    if (!loaded || leaving) return
    setLeaving(true)
    onEnter(withSound)
  }

  return (
    <div
      data-ui
      role="dialog"
      aria-label="Entrance"
      className={`boot fixed inset-0 z-[70] grid place-items-center px-6 ${leaving ? 'boot-leaving' : ''}`}
    >
      <div className="w-full max-w-md">
        <p className="text-3xl font-medium tracking-[-0.04em]">
          {site.name}
          <span className="text-accent">.</span>
        </p>
        <p className="label mt-2">{site.role} / Break. Build. Secure.</p>

        <ol className="mt-9 space-y-1.5 font-mono text-xs text-mute">
          {STEPS.map((step, i) => (
            <li key={step} className={`flex gap-3 ${i <= done ? 'opacity-100' : 'opacity-30'}`}>
              <span aria-hidden>&gt;</span>
              <span className="flex-1">{step}</span>
              <span className={i < done ? 'text-accent' : ''}>{i < done ? 'OK' : i === done ? '...' : ''}</span>
            </li>
          ))}
        </ol>

        <div
          className="mt-6 h-px bg-white/15"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={STEPS.length}
          aria-valuenow={Math.min(done, STEPS.length)}
        >
          <div
            className="h-px origin-left bg-accent transition-transform duration-700 ease-out"
            style={{ transform: `scaleX(${Math.min(done, STEPS.length) / STEPS.length})` }}
          />
        </div>

        <div className={`mt-9 flex flex-wrap items-center gap-3 transition-opacity duration-500 ${loaded ? '' : 'opacity-35'}`}>
          <button ref={button} type="button" disabled={!loaded} onClick={() => enter(true)} className="btn btn-primary">
            Enter
            <span className="btn-icon" aria-hidden>
              →
            </span>
          </button>
          <button type="button" disabled={!loaded} onClick={() => enter(false)} className="btn h-[3.25rem] px-5">
            Enter without sound
          </button>
        </div>
        <p className="mt-6 text-sm text-mute">Scroll to fly. Drag to turn what you find. Press to break it.</p>
        <p className="mt-8 border-t border-line pt-5 text-sm text-mute">
          Short on time?{' '}
          <a href={summary.href} className="link-line text-paper">
            Read the one-page summary <span aria-hidden>→</span>
          </a>
        </p>
      </div>
    </div>
  )
}
