import type { CSSProperties } from 'react'
import { type Project, projects, site } from '../content'
import { SectionLabel } from './Rich'
import { Tilt } from './Tilt'

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const number = String(index + 1).padStart(2, '0')

  return (
    <li>
      <Tilt className="relative h-full rounded-3xl">
        <a
          href={project.href}
          className="glass group block h-full overflow-hidden rounded-3xl p-3 [transform-style:preserve-3d]"
        >
          <div
            className="cover relative h-[clamp(180px,26vh,300px)] overflow-hidden rounded-2xl"
            style={{ '--a': project.colors[0], '--b': project.colors[1] } as CSSProperties}
          >
            {project.image ? (
              <img
                src={project.image}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <>
                <div className="cover-grid absolute inset-0" />
                <span
                  aria-hidden
                  className="absolute -right-2 -bottom-10 font-serif text-[11rem] leading-none text-white/25 italic transition-transform duration-700 group-hover:-translate-y-3"
                >
                  {number}
                </span>
              </>
            )}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between text-xs">
              <span className="rounded-full bg-black/35 px-3 py-1.5 backdrop-blur">{project.kind}</span>
              <span className="rounded-full bg-black/35 px-3 py-1.5 backdrop-blur">{project.year}</span>
            </div>
          </div>

          <div className="px-3 pt-6 pb-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-3xl font-medium tracking-[-0.03em]">{project.title}</h3>
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-all duration-300 group-hover:rotate-45 group-hover:bg-paper group-hover:text-ink">
                ↗
              </span>
            </div>
            <p className="mt-3 leading-relaxed text-paper/70">{project.summary}</p>
            <h4 className="label mt-7">Tech stack</h4>
            <ul className="mt-3 flex flex-wrap gap-2 text-xs text-paper/85">
              {project.stack.map((item) => (
                <li key={item} className="rounded-full border border-line px-3 py-1.5">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </a>
      </Tilt>
    </li>
  )
}

export function Work() {
  return (
    <section
      id="work"
      data-stage
      className="mx-auto flex min-h-svh max-w-[1600px] flex-col justify-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div data-anim="reveal">
        <SectionLabel index="02">Selected work</SectionLabel>
        <h2 className="mt-5 text-[clamp(2.2rem,5vw,4.5rem)] leading-none font-medium tracking-[-0.04em]">
          What I'm <em className="accent">building</em>
        </h2>
      </div>

      <ul data-anim="stagger" className="mt-12 grid gap-6 lg:grid-cols-2 lg:gap-8">
        {projects.map((project, i) => (
          <ProjectCard key={project.title} project={project} index={i} />
        ))}
      </ul>

      {site.github && (
        <p data-anim="reveal" className="mt-10 text-lg text-paper/75">
          More on{' '}
          <a href={site.github} className="link-line text-paper">
            GitHub →
          </a>
        </p>
      )}
    </section>
  )
}
