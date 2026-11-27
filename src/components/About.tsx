import { about } from '../content'
import { SectionLabel } from './Rich'

export function About() {
  return (
    <section
      id="about"
      data-stage
      className="mx-auto flex min-h-svh max-w-[1600px] flex-col justify-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div className="lg:ml-auto lg:w-[62%]">
        <div data-anim="reveal">
          <SectionLabel index="01">About</SectionLabel>
        </div>

        <p
          data-anim="words"
          className="mt-8 text-[clamp(1.6rem,3.1vw,3rem)] leading-[1.18] font-medium tracking-[-0.025em]"
        >
          {about.statement.split(' ').map((word, i) => (
            <span key={i} data-word>
              {word}{' '}
            </span>
          ))}
        </p>

        <dl
          data-anim="stagger"
          className="mt-16 grid grid-cols-2 gap-x-8 gap-y-10 border-t border-line pt-8 md:grid-cols-4"
        >
          {about.stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse justify-end gap-2">
              <dt className="text-sm leading-snug text-mute">{stat.label}</dt>
              <dd className="font-serif text-5xl md:text-6xl">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
