import type { CSSProperties } from 'react'

/**
 * Props for an element that rises into place when its slide is shown.
 * `order` staggers it after the ones with a lower number.
 */
export const rise = (order: number) => ({
  'data-rise': '',
  style: { '--i': order } as CSSProperties,
})
