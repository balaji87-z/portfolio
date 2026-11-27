import { Fragment, type ReactNode } from 'react'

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
