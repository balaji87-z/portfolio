import { hero, site } from '../content'
import { toneText } from '../lib/tone'
import { MaskedLine } from './Rich'

export function Hero() {
  return (
    <section
      id="top"
      data-stage
      className="container-page relative flex min-h-svh flex-col justify-end pt-24 pb-14 lg:justify-center lg:pb-28"
    >
      <p data-hero-fade className="label flex items-center gap-3">
        <span className="size-1.5 rounded-full bg-accent" aria-hidden />
        {site.name} <span className="text-paper/30">/</span> {site.role}
      </p>

      <h1 className="mt-6 text-[clamp(4rem,10.5vw,10.5rem)] leading-[0.88] font-medium tracking-[-0.055em]">
        {hero.words.map((word) => (
          <MaskedLine key={word.href}>
            <a href={word.href} className="transition-opacity hover:opacity-75">
              <span className="sheen">{word.text}</span>
              <span className={toneText[word.tone]}>.</span>
            </a>
          </MaskedLine>
        ))}
      </h1>

      <div data-hero-fade className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
        <a href={hero.words[0].href} className="btn btn-primary self-start">
          {hero.cta}
          <span className="btn-icon" aria-hidden>
            ↓
          </span>
        </a>
        <p className="max-w-[17rem] text-[15px] leading-relaxed text-paper/65">{hero.intro}</p>
      </div>

      {/* The three chapters, as an index along the bottom edge. */}
      <ol
        data-hero-fade
        className="absolute inset-x-12 bottom-8 hidden grid-cols-3 gap-8 border-t border-line pt-4 text-sm lg:grid"
      >
        {hero.words.map((word, i) => (
          <li key={word.href}>
            <a href={word.href} className="group flex items-baseline gap-3">
              <span className={`font-mono text-[11px] ${toneText[word.tone]}`}>0{i + 1}</span>
              <span className="font-medium">{word.text}</span>
              <span className="text-mute transition-colors group-hover:text-paper">
                {word.subject}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}
