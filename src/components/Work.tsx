import type { CSSProperties } from 'react'
import { type Project, projects, site } from '../content'
import { SectionLabel } from './Rich'
import { Tilt } from './Tilt'

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const number = String(index + 1).padStart(2, '0')

  return (
    <li className="w-full shrink-0 lg:w-[clamp(400px,36vw,580px)]">
      <Tilt className="relative rounded-3xl">
        <a
          href={project.href}
          className="glass group block overflow-hidden rounded-3xl p-3 [transform-style:preserve-3d]"
        >
          <div
            className="cover relative h-[clamp(200px,38vh,400px)] overflow-hidden rounded-2xl"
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
            <ul className="mt-5 flex flex-wrap gap-2 text-xs text-paper/80">
              {project.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-line px-3 py-1.5">
                  {tag}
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
  const github = site.socials.find((s) => s.label === 'GitHub')

  return (
    <section id="work" data-stage>
      {/* On wide screens this block pins and the cards travel sideways as you scroll. */}
      <div
        data-anim="pin-x"
        className="flex flex-col justify-center gap-10 overflow-hidden py-28 lg:h-svh lg:py-0 lg:pt-16"
      >
        <div className="mx-auto flex w-full max-w-[1600px] items-end justify-between gap-8 px-5 sm:px-8 lg:px-12">
          <div>
            <SectionLabel index="02">Selected work</SectionLabel>
            <h2 className="mt-5 text-[clamp(2.2rem,5vw,4.5rem)] leading-none font-medium tracking-[-0.04em]">
              Things I've <em className="accent">shipped</em>
            </h2>
          </div>
          <div className="hidden w-48 pb-3 lg:block" aria-hidden>
            <div className="h-px bg-line">
              <div data-track-progress className="h-px origin-left scale-x-0 bg-paper" />
            </div>
          </div>
        </div>

        <ul
          data-track
          className="flex flex-col gap-6 px-5 will-change-transform sm:px-8 lg:w-max lg:flex-row lg:gap-8 lg:px-12"
        >
          {projects.map((project, i) => (
            <ProjectCard key={project.title} project={project} index={i} />
          ))}
          {github && (
            <li className="flex shrink-0 items-center lg:w-[clamp(280px,24vw,380px)] lg:pl-6">
              <a href={github.href} className="group block py-6">
                <span className="label">More</span>
                <span className="mt-3 block text-4xl leading-tight font-medium tracking-[-0.03em]">
                  The rest lives on{' '}
                  <span className="link-line">
                    GitHub{' '}
                    <span className="inline-block transition-transform group-hover:translate-x-1.5">
                      →
                    </span>
                  </span>
                </span>
              </a>
            </li>
          )}
        </ul>
      </div>
    </section>
  )
}
