import type { ReactNode } from 'react'
import type { Tone } from '../content'
import { rise } from '../lib/rise'
import { toneScope, toneText } from '../lib/tone'
import { Decode } from './Decode'
import { Slide } from './Slide'

/** The stop at a project's screen in the scene. The copy stays small: the screen is the point. */
export function Proof({
  chapter,
  tone,
  project,
  title,
  line,
  href,
  linkLabel,
  more,
  children,
}: {
  chapter: string
  tone: Tone
  project: string
  title: string
  line: string
  href: string
  linkLabel: string
  /** A second link, to a page of this site. */
  more?: { href: string; label: string }
  /** The same facts as the screen shows, as text, for anyone who can't read the screen. */
  children?: ReactNode
}) {
  return (
    <Slide chapter={chapter} length={1.3}>
      <div className={`${toneScope[tone]} mt-auto max-w-sm pb-4 lg:my-auto lg:pb-0`}>
        <p className="label" {...rise(0)}>
          <span className={toneText[tone]}>Proof</span> / <Decode text={project} />
        </p>
        <h3
          className="sheen mt-4 text-4xl leading-[1.02] font-medium tracking-[-0.04em] sm:text-5xl"
          {...rise(1)}
        >
          {title}
        </h3>
        <p className="mt-4 text-[15px] leading-relaxed text-paper/75 sm:text-base" {...rise(2)}>
          {line}
        </p>
        {children && <div {...rise(3)}>{children}</div>}
        <div className="mt-7 flex flex-wrap gap-2.5" {...rise(4)}>
          <a href={href} className="btn">
            {linkLabel}
            <span aria-hidden>↗</span>
          </a>
          {more && (
            <a href={more.href} className="btn">
              {more.label}
              <span aria-hidden>→</span>
            </a>
          )}
        </div>
      </div>
    </Slide>
  )
}
