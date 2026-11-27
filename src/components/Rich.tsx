import { Fragment } from 'react'

/** Renders `*word*` in the italic serif accent face. */
export function Rich({ text }: { text: string }) {
  return text.split('*').map((part, i) =>
    i % 2 === 1 ? (
      <em key={i} className="accent">
        {part}
      </em>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

/** A line that slides up from behind a mask. The padding keeps descenders from being clipped. */
export function MaskedLine({ text }: { text: string }) {
  return (
    <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
      <span data-hero-line className="block will-change-transform">
        <Rich text={text} />
      </span>
    </span>
  )
}

export function SectionLabel({ index, children }: { index: string; children: string }) {
  return (
    <p className="label flex items-center gap-3">
      <span className="text-paper/70">{index}</span>
      <span className="h-px w-8 bg-line" />
      {children}
    </p>
  )
}
