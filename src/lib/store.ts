// Scroll and pointer state shared between the DOM and the WebGL scene.
// Plain mutable objects: the scene reads them every frame without re-rendering React.

export const scrollState = {
  y: 0,
  /** 0 at the top of the page, 1 at the bottom. */
  progress: 0,
  /** Section index plus how far into it we are, e.g. 1.5 is halfway from section 1 to 2. */
  stage: 0,
}

/** `active` turns true once a mouse has moved, so touch screens never show hover effects. */
export const pointerState = { x: 0, y: 0, active: false }

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/**
 * When a slide is shown, in stages either side of its own. It fades out as the camera sets off
 * and the next one fades in as the camera arrives, so nothing is on screen during the flight.
 */
const LEAVE = [0.2, 0.4]
const ARRIVE = [0.34, 0.1]

/** Fades each stage's slide in around its own stage and out again as the page moves on. */
function showSlides(slides: (HTMLElement | null)[], stage: number) {
  slides.forEach((slide, i) => {
    if (!slide) return
    const distance = stage - i
    const [shown, gone] = distance > 0 ? LEAVE : [ARRIVE[1], ARRIVE[0]]
    const t = clamp01((Math.abs(distance) - shown) / (gone - shown))
    const opacity = (1 - t * t * (3 - 2 * t)).toFixed(3)
    if (slide.style.opacity === opacity) return
    slide.style.opacity = opacity
    slide.dataset.active = String(Number(opacity) > 0.35)
  })
}

export function trackPage() {
  const bar = document.querySelector<HTMLElement>('[data-progress]')
  let tops: number[] = []
  let chapters: string[] = []
  let slides: (HTMLElement | null)[] = []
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
    showSlides(slides, scrollState.stage)

    // Lets CSS mark the current chapter, e.g. in the nav. A chapter counts once the camera is most of the way to it.
    const chapter = chapters[Math.floor(scrollState.stage + 0.5)] ?? ''
    const root = document.documentElement
    if (root.dataset.chapter !== chapter) root.dataset.chapter = chapter
  }

  const measure = () => {
    max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const stages = Array.from(document.querySelectorAll<HTMLElement>('[data-stage]'))
    tops = stages.map((el) => Math.min(max, el.getBoundingClientRect().top + window.scrollY))
    chapters = stages.map((el) => el.dataset.chapter ?? '')
    slides = stages.map((el) => el.querySelector<HTMLElement>('[data-slide]'))
    update()
  }

  const onPointer = (e: PointerEvent) => {
    pointerState.x = (e.clientX / window.innerWidth) * 2 - 1
    pointerState.y = -((e.clientY / window.innerHeight) * 2 - 1)
    pointerState.active = e.pointerType === 'mouse'
  }

  // Tabbing into a slide that isn't on screen brings the page to it.
  const onFocus = (e: FocusEvent) => {
    const slide = (e.target as Element).closest?.('[data-slide]') as HTMLElement | null
    const i = slide ? slides.indexOf(slide) : -1
    if (i >= 0 && Math.abs(scrollState.stage - i) > 0.2) window.scrollTo({ top: tops[i] })
  }

  // Late fonts and a resized window both change where the stages are.
  const observer = new ResizeObserver(measure)
  observer.observe(document.body)
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.addEventListener('focusin', onFocus)
  measure()

  return () => {
    observer.disconnect()
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', update)
    window.removeEventListener('pointermove', onPointer)
    document.removeEventListener('focusin', onFocus)
    delete document.documentElement.dataset.chapter
  }
}
