// Scroll and pointer state shared between the DOM and the WebGL scene.
// Plain mutable objects: the scene reads them every frame without re-rendering React.

export const scrollState = {
  y: 0,
  /** 0 at the top of the page, 1 at the bottom. */
  progress: 0,
  /** Section index plus how far into it we are, e.g. 1.5 is halfway from section 1 to 2. */
  stage: 0,
}

export const pointerState = { x: 0, y: 0 }

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

export function trackPage() {
  const bar = document.querySelector<HTMLElement>('[data-progress]')
  let tops: number[] = []
  let max = 1

  const update = () => {
    const y = window.scrollY
    scrollState.y = y
    scrollState.progress = clamp01(y / max)

    let i = 0
    while (i < tops.length - 2 && y >= tops[i + 1]) i++
    const span = (tops[i + 1] ?? 0) - (tops[i] ?? 0)
    scrollState.stage = tops.length < 2 ? 0 : i + (span > 0 ? clamp01((y - tops[i]) / span) : 1)

    if (bar) bar.style.transform = `scaleX(${scrollState.progress})`
  }

  const measure = () => {
    max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    tops = Array.from(document.querySelectorAll<HTMLElement>('[data-stage]'), (el) =>
      Math.min(max, el.getBoundingClientRect().top + window.scrollY),
    )
    update()
  }

  const onPointer = (e: PointerEvent) => {
    pointerState.x = (e.clientX / window.innerWidth) * 2 - 1
    pointerState.y = -((e.clientY / window.innerHeight) * 2 - 1)
  }

  // Pinned sections, late fonts and images all change the page height.
  const observer = new ResizeObserver(measure)
  observer.observe(document.body)
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('pointermove', onPointer, { passive: true })
  measure()

  return () => {
    observer.disconnect()
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', update)
    window.removeEventListener('pointermove', onPointer)
  }
}
