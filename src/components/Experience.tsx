import { experience } from '../content'
import { SectionLabel } from './Rich'

export function Experience() {
  return (
    <section
      id="experience"
      data-stage
      className="mx-auto flex min-h-svh max-w-[1600px] flex-col justify-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div className="lg:ml-auto lg:w-[62%]">
        <div data-anim="reveal">
          <SectionLabel index="04">Experience</SectionLabel>
          <h2 className="mt-5 text-[clamp(2.2rem,5vw,4.5rem)] leading-none font-medium tracking-[-0.04em]">
            What I'm <em className="accent">working on</em>
          </h2>
        </div>

        <ol data-anim="stagger" className="mt-14">
          {experience.map((job) => (
            <li
              key={job.role}
              className="group grid gap-2 border-t border-line py-7 transition-colors last:border-b hover:bg-white/[0.03] md:grid-cols-[9rem_1fr] md:gap-8 md:px-4"
            >
              <p className="pt-1.5 text-sm text-mute">{job.period}</p>
              <div>
                <h3 className="text-2xl font-medium tracking-[-0.02em] transition-transform duration-300 group-hover:translate-x-1.5">
                  {job.role} <span className="text-mute">· {job.company}</span>
                </h3>
                {job.summary && (
                  <p className="mt-2 max-w-xl leading-relaxed text-paper/70">{job.summary}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
