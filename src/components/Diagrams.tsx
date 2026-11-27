import type { CSSProperties } from 'react'
import { breakSection } from '../content'

/** ZAP-LABS: one cell per lab, stacked by vulnerability class. Cells flash as flags are captured. */
export function LabChart() {
  const { classes } = breakSection
  const total = classes.reduce((sum, c) => sum + c.labs, 0)
  // Index of each class's first lab, so every cell gets its own place in the capture sequence.
  const firstLab = classes.map((_, i) => classes.slice(0, i).reduce((sum, c) => sum + c.labs, 0))

  return (
    <figure className="w-full max-w-lg text-xs text-mute">
      <div className="flex items-center justify-between" aria-hidden>
        <span className="text-sm text-paper">Labs by vulnerability class</span>
        <span className="font-mono text-[11px]">FLAG&#123;…&#125;</span>
      </div>

      <div className="mt-8 grid grid-cols-10 items-end gap-1.5 sm:gap-2.5" aria-hidden>
        {classes.map((c, n) => (
          <div key={c.short} className="flex flex-col-reverse gap-1.5 sm:gap-2.5">
            {Array.from({ length: c.labs }, (_, i) => (
              <span
                key={i}
                className="lab-cell"
                style={{ '--i': ((firstLab[n] + i) * 7) % total } as CSSProperties}
              />
            ))}
          </div>
        ))}
      </div>
      <div
        className="mt-3 grid grid-cols-10 gap-1.5 text-center font-mono text-[8px] tracking-tight sm:gap-2.5 sm:text-[9px]"
        aria-hidden
      >
        {classes.map((c) => (
          <span key={c.short}>{c.short}</span>
        ))}
      </div>

      <div className="mt-8 flex items-center gap-2 border-t border-line pt-4" aria-hidden>
        <span className="size-1.5 rounded-full bg-danger shadow-[0_0_8px_var(--color-danger)]" />
        One cell per lab. A flash is a captured flag.
      </div>

      <figcaption className="sr-only">
        Labs per vulnerability class: {classes.map((c) => `${c.name} ${c.labs}`).join(', ')}.
      </figcaption>
    </figure>
  )
}

// Each row is one request: whether it is an attack, how long its trip takes, and where it rests
// (as a percentage along the lane) when motion is switched off.
const REQUESTS = [
  { attack: true, duration: 3.6, delay: -0.4, rest: 58 },
  { attack: false, duration: 4.4, delay: -2.1, rest: 84 },
  { attack: true, duration: 3.1, delay: -1.6, rest: 22 },
  { attack: false, duration: 5.0, delay: -3.4, rest: 40 },
  { attack: true, duration: 4.1, delay: -2.8, rest: 60 },
  { attack: true, duration: 3.4, delay: -0.9, rest: 35 },
  { attack: false, duration: 4.7, delay: -1.2, rest: 72 },
]

/** kortex-shield: requests reach the firewall; attacks stop there, ordinary traffic carries on. */
export function WafStream() {
  return (
    <figure className="w-full max-w-lg text-xs text-mute">
      <div className="relative h-5" aria-hidden>
        <span className="absolute left-0">Requests</span>
        <span className="absolute left-[62%] -translate-x-1/2 text-sm text-paper">Firewall</span>
        <span className="absolute right-0">Target</span>
      </div>

      <div className="relative mt-4 h-44 overflow-x-clip sm:h-56" aria-hidden>
        {REQUESTS.map((request, i) => (
          <div
            key={i}
            className="absolute inset-x-0 h-px bg-white/[0.07]"
            style={{ top: `${((i + 0.5) / REQUESTS.length) * 100}%` }}
          >
            <span
              className={request.attack ? 'request request-attack' : 'request'}
              style={{
                left: `${request.rest}%`,
                animationDuration: `${request.duration}s`,
                animationDelay: `${request.delay}s`,
              }}
            />
          </div>
        ))}
        <div className="waf-bar absolute inset-y-0 left-[62%]" />
      </div>

      <div className="mt-6 flex justify-between border-t border-line pt-4" aria-hidden>
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-danger shadow-[0_0_8px_var(--color-danger)]" />
          Attack, blocked
        </span>
        <span className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-paper" />
          Benign, passed
        </span>
      </div>

      <figcaption className="sr-only">
        Requests flow toward the firewall. Attacks are stopped at it and ordinary traffic passes
        through to the target.
      </figcaption>
    </figure>
  )
}
