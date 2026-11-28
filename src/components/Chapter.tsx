import type { Tone } from '../content'
import { rise } from '../lib/rise'
import { toneText } from '../lib/tone'
import { Decode } from './Decode'
import { Slide } from './Slide'

/** The opening of a chapter: one word of the motto, beside the object that stands for it. */
export function Opening({
  id,
  index,
  word,
  tone,
  line,
  subject,
}: {
  id: string
  index: string
  word: string
  tone: Tone
  line: string
  /** What the chapter goes on to show. */
  subject: string
}) {
  return (
    <Slide id={id} chapter={id} length={1.1}>
      <div className="mt-auto max-w-xl pb-6 lg:my-auto lg:pb-0">
        <p className="label" {...rise(0)}>
          <span className={toneText[tone]}>{index}</span> / 03
        </p>
        <h2
          className="mt-4 text-[clamp(4rem,10.5vw,10.5rem)] leading-[0.88] font-medium tracking-[-0.055em]"
          {...rise(1)}
        >
          <span className="sheen">{word}</span>
          <span className={toneText[tone]}>.</span>
        </h2>
        <p className="mt-5 text-lg text-paper/75 sm:text-xl" {...rise(2)}>
          {line}
        </p>
        <p className="label mt-9 flex items-center gap-3" {...rise(3)}>
          <span className="h-px w-10 bg-paper/30" aria-hidden />
          <Decode text={subject} />
        </p>
      </div>
    </Slide>
  )
}
