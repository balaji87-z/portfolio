import type { ReactNode } from 'react'
import type { Project, Tone } from '../content'
import { toneText } from '../lib/tone'
import { ChapterHead } from './Rich'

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
    <section id={id} data-stage className="container-page py-24 lg:py-32">
      <ChapterHead index={index} word={word} tone={tone} line={line} />

      <article
        data-anim="reveal"
        className="panel mt-12 grid overflow-hidden lg:mt-16 lg:grid-cols-[5fr_6fr]"
      >
        <div className="flex flex-col p-6 sm:p-8 lg:p-10">
          <p className="label">{project.kind}</p>
          <h3 className="mt-3 text-4xl font-medium tracking-[-0.03em] sm:text-5xl">
            {project.title}
          </h3>
          <p className="mt-4 max-w-lg leading-relaxed text-paper/75">{project.summary}</p>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-line py-5">
            {project.metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col-reverse justify-end gap-1.5">
                <dt className="text-xs leading-snug text-mute">{metric.label}</dt>
                <dd className={`font-mono text-2xl sm:text-3xl ${toneText[tone]}`}>{metric.value}</dd>
              </div>
            ))}
          </dl>

          <h4 className="label mt-8">Tech stack</h4>
          <ul className="mt-3 flex flex-wrap gap-1.5 font-mono text-xs text-paper/85">
            {project.stack.map((item) => (
              <li key={item} className="rounded border border-line px-2.5 py-1">
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-8">
            <a href={project.href} className="btn">
              {project.linkLabel} <span aria-hidden>↗</span>
            </a>
          </div>
        </div>

        <div className="grid place-items-center border-t border-line bg-black/35 p-6 sm:p-8 lg:border-t-0 lg:border-l lg:p-10">
          {children}
        </div>
      </article>
    </section>
  )
}
