import type { ReactNode } from 'react'
import type { Project, Tone } from '../content'
import { rise } from '../lib/rise'
import { moveSpotlight } from '../lib/spotlight'
import { toneScope } from '../lib/tone'
import { Slide } from './Slide'
import { Status } from './Status'

function Stack({ items }: { items: string[] }) {
  return (
    <>
      <h4 className="label">Built with</h4>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li key={item} className="chip">
            {item}
          </li>
        ))}
      </ul>
    </>
  )
}

/** One project: what it is on one side of its object, how it is built on the other. */
export function Feature({
  chapter,
  tone,
  project,
  play,
  children,
}: {
  chapter: string
  tone: Tone
  project: Project
  /** Which object's controls and score to show under it. */
  play: 'break' | 'secure'
  /** The diagram shown with the project. */
  children: ReactNode
}) {
  return (
    <Slide chapter={chapter} length={1.7}>
      <div
        className={`${toneScope[tone]} mt-auto grid gap-3 lg:my-auto lg:grid-cols-[minmax(0,25rem)_1fr_minmax(0,25rem)] lg:items-center lg:gap-4`}
      >
        <article
          onPointerMove={moveSpotlight}
          className="card flex flex-col rounded-[1.75rem] p-5 sm:p-8"
          {...rise(0)}
        >
          <p className="chip self-start">
            <span className="size-1.5 rounded-full bg-(--tone)" aria-hidden />
            {project.kind}
          </p>
          <h3 className="sheen mt-5 self-start text-[2.75rem] leading-none font-medium tracking-[-0.045em] sm:text-6xl">
            {project.title}
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed text-paper/75 sm:mt-4 sm:text-base">
            {project.summary}
          </p>

          <dl className="mt-5 grid grid-cols-3 divide-x divide-line border-y border-line sm:mt-6">
            {project.metrics.map((metric) => (
              <div
                key={metric.label}
                className="flex flex-col-reverse justify-end gap-1.5 py-3 pl-4 first:pl-0 sm:py-4"
              >
                <dt className="text-xs leading-snug text-mute">{metric.label}</dt>
                <dd className="text-3xl font-medium tracking-[-0.04em] sm:text-4xl">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Beside the diagram on wide screens. On narrow ones it is a line of text, which leaves
              room above the card for the object. */}
          <div className="mt-5 lg:hidden">
            <h4 className="label">Built with</h4>
            <p className="mt-2 text-sm leading-relaxed text-paper/80">{project.stack.join(' \u00b7 ')}</p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 sm:mt-7">
            <a href={project.href} className="btn btn-primary">
              {project.linkLabel}
              <span className="btn-icon" aria-hidden>
                ↗
              </span>
            </a>
            <a href={project.writeup} className="btn h-[3.25rem] px-5">
              Write-up
              <span aria-hidden>→</span>
            </a>
          </div>
        </article>

        {/* Under the object on wide screens, above the card on narrow ones. */}
        <div className="order-first self-end lg:order-none" {...rise(2)}>
          <Status kind={play} />
        </div>

        <aside
          onPointerMove={moveSpotlight}
          className="card hidden rounded-[1.75rem] p-2.5 lg:block"
          {...rise(1)}
        >
          <div className="well grid place-items-center rounded-[1.25rem] p-6">{children}</div>
          <div className="p-5 pb-4">
            <Stack items={project.stack} />
          </div>
        </aside>
      </div>
    </Slide>
  )
}
