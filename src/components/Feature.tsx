import type { ReactNode } from 'react'
import type { Project, Tone } from '../content'
import { moveSpotlight } from '../lib/spotlight'
import { toneScope } from '../lib/tone'
import { Chapter } from './Chapter'

/** A motto section built around one project: the word, then the project beside its diagram. */
export function Feature({
  id,
  index,
  word,
  tone,
  line,
  project,
  children,
}: {
  id: string
  index: string
  word: string
  tone: Tone
  line: string
  project: Project
  /** The diagram shown beside the project. */
  children: ReactNode
}) {
  return (
    <Chapter id={id} index={index} word={word} tone={tone} line={line}>
      <article
        data-anim="reveal"
        onPointerMove={moveSpotlight}
        className={`card ${toneScope[tone]} grid rounded-[1.75rem] p-2 sm:p-3 lg:grid-cols-[11fr_10fr]`}
      >
        <div className="flex flex-col p-5 sm:p-8 lg:p-10">
          <p className="chip self-start">
            <span className="size-1.5 rounded-full bg-(--tone)" aria-hidden />
            {project.kind}
          </p>
          <h3 className="sheen mt-6 self-start text-5xl leading-none font-medium tracking-[-0.045em] sm:text-6xl lg:text-7xl">
            {project.title}
          </h3>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-paper/70">
            {project.summary}
          </p>

          <dl className="mt-9 grid grid-cols-3 divide-x divide-line border-y border-line">
            {project.metrics.map((metric) => (
              <div
                key={metric.label}
                className="flex flex-col-reverse justify-end gap-2 py-5 pl-4 first:pl-0 sm:pl-6"
              >
                <dt className="text-xs leading-snug text-mute">{metric.label}</dt>
                <dd className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>

          <h4 className="label mt-9">Built with</h4>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {project.stack.map((item) => (
              <li key={item} className="chip">
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-10">
            <a href={project.href} className="btn btn-primary">
              {project.linkLabel}
              <span className="btn-icon" aria-hidden>
                ↗
              </span>
            </a>
          </div>
        </div>

        <div className="well grid min-h-72 place-items-center rounded-[1.25rem] p-6 sm:p-10">
          {children}
        </div>
      </article>
    </Chapter>
  )
}
