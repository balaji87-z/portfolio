import { hero, site } from '../content'
import { toneText } from '../lib/tone'
import { MaskedLine } from './Rich'

export function Hero() {
  return (
    <section
      id="top"
      data-stage
      className="container-page flex min-h-svh flex-col justify-end pt-24 pb-14 lg:justify-center lg:pb-16"
    >
      <p data-hero-fade className="label flex items-center gap-3">
        <span className="size-1.5 rounded-full bg-accent" aria-hidden />
        {site.name} <span className="text-paper/30">/</span> {site.role}
      </p>

      <h1 className="mt-6 text-[clamp(4rem,10.5vw,10.5rem)] leading-[0.9] font-medium tracking-[-0.05em]">
        {hero.words.map((word) => (
          <MaskedLine key={word.href}>
            <a href={word.href} className="transition-opacity hover:opacity-70">
              {word.text}
              <span className={toneText[word.tone]}>.</span>
            </a>
          </MaskedLine>
        ))}
      </h1>

      <div data-hero-fade className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
        <a href={hero.words[0].href} className="btn btn-primary self-start">
          {hero.cta} <span aria-hidden>↓</span>
        </a>
        <p className="max-w-xs text-paper/70">{hero.intro}</p>
      </div>
    </section>
  )
}
