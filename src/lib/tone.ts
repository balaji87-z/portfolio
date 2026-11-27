import type { Tone } from '../content'

/** Text colour class for each part of the motto. */
export const toneText: Record<Tone, string> = {
  danger: 'text-danger',
  warn: 'text-warn',
  accent: 'text-accent',
}

/** Sets `--tone` on an element, for styles that tint themselves with the chapter's colour. */
export const toneScope: Record<Tone, string> = {
  danger: 'tone-danger',
  warn: 'tone-warn',
  accent: 'tone-accent',
}
