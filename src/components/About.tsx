import { about, site } from '../content'
import { rise } from '../lib/rise'
import { Decode } from './Decode'
import { Slide } from './Slide'

/** Inside the vault: who is behind the work. */
export function About() {
  return (
    <Slide id="about" chapter="about" length={1.3}>
      <div className="mt-auto max-w-lg pb-4 lg:my-auto lg:pb-0">
        <p className="label" {...rise(0)}>
          <Decode text={about.word} />
        </p>
        <h2
          className="mt-4 text-[clamp(2.75rem,6.4vw,6.25rem)] leading-[0.92] font-medium tracking-[-0.05em]"
          {...rise(1)}
        >
          <span className="sheen">{site.name}</span>
          <span className="text-accent">.</span>
        </h2>
        <p className="mt-5 text-lg text-paper/75" {...rise(2)}>
          {about.line}
        </p>

        <dl className="mt-7 border-t border-line" {...rise(3)}>
          {about.facts.map((fact) => (
            <div key={fact.label} className="flex gap-6 border-b border-line py-3">
              <dt className="label w-24 shrink-0 pt-1">{fact.label}</dt>
              <dd className="text-[15px] text-paper/90 sm:text-base">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-7 flex flex-wrap gap-3" {...rise(4)}>
          {about.resume && (
            <a href={about.resume} download={about.resumeName} className="btn btn-primary">
              Résumé
              <span className="btn-icon" aria-hidden>
                ↓
              </span>
            </a>
          )}
          <a href={site.github} className="btn h-[3.25rem] px-5">
            GitHub
            <span aria-hidden>↗</span>
          </a>
          {site.linkedin && (
            <a href={site.linkedin} className="btn h-[3.25rem] px-5">
              LinkedIn
              <span aria-hidden>↗</span>
            </a>
          )}
        </div>
      </div>
    </Slide>
  )
}
