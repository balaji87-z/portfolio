import type { ReactNode } from 'react'

/**
 * One stop on the flight. The section itself is empty height: scrolling through it moves the
 * camera on. What it says is fixed over the scene and fades in while the camera rests at this stop.
 */
export function Slide({
  id,
  chapter,
  length,
  children,
}: {
  id?: string
  /** Which nav link lights up while this is on screen. */
  chapter: string
  /** How much scrolling it takes to reach the next stop, in screen heights. */
  length: number
  children: ReactNode
}) {
  return (
    <section id={id} data-stage data-chapter={chapter} style={{ height: `${length * 100}svh` }}>
      <div data-slide className="slide">
        <div className="container-page flex h-full flex-col pt-24 pb-7 lg:pb-9">{children}</div>
      </div>
    </section>
  )
}
