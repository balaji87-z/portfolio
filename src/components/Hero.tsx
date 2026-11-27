import { hero, site } from '../content'
import { MaskedLine } from './Rich'

export function Hero() {
  return (
    <section
      id="top"
      data-stage
      className="relative mx-auto flex min-h-svh max-w-[1600px] flex-col justify-end px-5 pt-32 pb-10 sm:px-8 lg:px-12"
    >
      <p data-hero-fade className="label mb-6">
        {hero.eyebrow} <span className="mx-2 text-paper/30">/</span> {site.role}
      </p>

      <h1 className="text-[clamp(3.75rem,9.2vw,9.25rem)] leading-[0.94] font-medium tracking-[-0.045em] text-balance">
        {hero.lines.map((line) => (
          <MaskedLine key={line} text={line} />
        ))}
      </h1>

      <div className="mt-10 flex flex-col gap-8 border-t border-line pt-6 md:flex-row md:items-end md:justify-between">
        <p data-hero-fade className="max-w-md text-lg leading-relaxed text-paper/75">
          {hero.intro}
        </p>

        <div data-hero-fade className="flex flex-wrap items-center gap-3">
          <a
            href="#work"
            className="group flex items-center gap-3 rounded-full bg-paper py-2 pr-2 pl-6 text-sm font-medium text-ink transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            View selected work
            <span className="grid size-9 place-items-center rounded-full bg-ink text-paper transition-transform group-hover:rotate-45">
              ↗
            </span>
          </a>
          <a
            href="#contact"
            className="glass rounded-full px-6 py-3.5 text-sm transition-colors hover:bg-white/10"
          >
            Contact
          </a>
        </div>

        <p data-hero-fade className="label hidden items-center gap-3 lg:flex">
          <span className="relative block h-10 w-px overflow-hidden bg-line">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-bounce bg-paper" />
          </span>
          Scroll
        </p>
      </div>
    </section>
  )
}
