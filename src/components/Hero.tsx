import { hero, site } from '../content'
import { toneText } from '../lib/tone'
import { Decode } from './Decode'
import { MaskedLine } from './Rich'
import { Slide } from './Slide'

export function Hero() {
  return (
    <Slide id="top" chapter="top" length={1.2}>
      <div className="mt-auto pb-4 lg:my-auto lg:pb-16">
        <p data-hero-fade className="label flex items-center gap-3">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden />
          <Decode text={`${site.name} / ${site.role}`} />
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
          <p className="max-w-[17rem] text-[15px] leading-relaxed text-paper/70">{hero.intro}</p>
        </div>
      </div>

      {/* The three chapters, as an index along the bottom edge. */}
      <ol
        data-hero-fade
        className="hidden grid-cols-[1fr_1fr_1fr_auto] gap-8 border-t border-line pt-4 text-sm lg:grid"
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
        <li className="label flex items-center gap-3" aria-hidden>
          Scroll
          <span className="scroll-cue" />
        </li>
      </ol>
    </Slide>
  )
}
