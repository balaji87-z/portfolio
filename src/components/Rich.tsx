import { Fragment, type ReactNode } from 'react'
import type { Tone } from '../content'
import { toneText } from '../lib/tone'

/** Renders `*word*` in the accent colour. */
export function Rich({ text }: { text: string }) {
  return text.split('*').map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="text-accent">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

/** A line that slides up from behind a mask. The padding keeps descenders from being clipped. */
export function MaskedLine({ children }: { children: ReactNode }) {
  return (
    <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
      <span data-hero-line className="block will-change-transform">
        {children}
      </span>
    </span>
  )
}

/** The opening of a motto section: its number, the word, and one line under it. */
export function ChapterHead({
  index,
  word,
  tone,
  line,
}: {
  index: string
  word: string
  tone: Tone
  line: string
}) {
  return (
    <header data-anim="stagger" className="max-w-xl">
      <p className="label">
        <span className={toneText[tone]}>{index}</span> / 03
      </p>
      <h2 className="mt-4 text-[clamp(3.5rem,9vw,8rem)] leading-[0.9] font-medium tracking-[-0.05em]">
        {word}
        <span className={toneText[tone]}>.</span>
      </h2>
      <p className="mt-5 text-lg text-paper/70 sm:text-xl">{line}</p>
    </header>
  )
}
