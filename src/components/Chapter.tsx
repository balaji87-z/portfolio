import type { ReactNode } from 'react'
import type { Tone } from '../content'
import { toneText } from '../lib/tone'

/**
 * One word of the motto. It opens with the word beside the 3D shell, then shows its content.
 * The opening and the content are separate stages, so the shell holds a different pose for each.
 */
export function Chapter({
  id,
  index,
  word,
  tone,
  line,
  children,
}: {
  id: string
  index: string
  word: string
  tone: Tone
  line: string
  children: ReactNode
}) {
  return (
    <section id={id}>
      <header
        data-stage
        data-chapter={id}
        className="container-page flex min-h-[80svh] flex-col justify-end pt-28 pb-10 lg:min-h-[72svh] lg:justify-center lg:pb-0"
      >
        <div data-anim="stagger" className="max-w-xl">
          <p className="label">
            <span className={toneText[tone]}>{index}</span> / 03
          </p>
          <h2 className="mt-4 text-[clamp(4rem,10.5vw,10.5rem)] leading-[0.88] font-medium tracking-[-0.055em]">
            <span className="sheen">{word}</span>
            <span className={toneText[tone]}>.</span>
          </h2>
          <p className="mt-5 text-lg text-paper/70 sm:text-xl">{line}</p>
        </div>
      </header>

      <div data-stage data-chapter={id} className="container-page pb-24 lg:pb-32">
        {children}
      </div>
    </section>
  )
}
