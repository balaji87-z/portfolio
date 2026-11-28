const GLYPHS = '01<>/\\[]{}#$%&*+=?_'

const running = new WeakMap<HTMLElement, number>()

/**
 * Writes an element's text out as if it were being decoded: every character starts as noise and
 * settles into place from left to right. The element keeps its real text in `data-decode`.
 */
function decode(el: HTMLElement, delay: number) {
  const text = el.dataset.decode ?? ''
  cancelAnimationFrame(running.get(el) ?? 0)
  const duration = 420 + text.length * 14
  const start = performance.now() + delay

  const frame = (now: number) => {
    const t = (now - start) / duration
    if (t >= 1) {
      el.textContent = text
      return
    }
    const settled = Math.max(0, t) * text.length
    let out = ''
    for (let i = 0; i < text.length; i++) {
      const char = text[i]
      if (i < settled || char === ' ') out += char
      else if (i < settled + 6) out += GLYPHS[(Math.random() * GLYPHS.length) | 0]
      else out += ' '
    }
    el.textContent = out
    running.set(el, requestAnimationFrame(frame))
  }
  running.set(el, requestAnimationFrame(frame))
}

/** Decodes every marked piece of text inside `root`, one after another. */
export function decodeIn(root: ParentNode) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  root.querySelectorAll<HTMLElement>('[data-decode]').forEach((el, i) => decode(el, 120 + i * 110))
}
