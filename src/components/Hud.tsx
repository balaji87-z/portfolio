/**
 * Instrument readouts at the edges of the screen, as if the page were the view from something
 * flying. The camera fills in the numbers every few frames.
 */
export function Hud() {
  const showRate = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('fps')

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30">
      <span className="hud-corner top-3 left-3 border-t border-l" />
      <span className="hud-corner top-3 right-3 border-t border-r" />
      <span className="hud-corner bottom-3 left-3 border-b border-l" />
      <span className="hud-corner right-3 bottom-3 border-r border-b" />

      <p className="hud-readout">
        <span>
          X <b data-hud="x">+000.0</b>
        </span>
        <span>
          Y <b data-hud="y">+000.0</b>
        </span>
        <span>
          Z <b data-hud="z">+000.0</b>
        </span>
        <span>
          Vel <b data-hud="vel">00.0</b>
        </span>
        <span>
          Stop <b data-hud="stop">01 / 11</b>
        </span>
      </p>

      {showRate && <p data-hud="fps" className="absolute bottom-4 left-10 font-mono text-[11px] text-accent" />}
    </div>
  )
}
