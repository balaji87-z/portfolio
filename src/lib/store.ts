// Scroll and pointer state shared between the DOM and the WebGL scene.
// Plain mutable objects: the scene reads them every frame without re-rendering React.

import { decodeIn } from './decode'
import { sceneClick, session, spin } from './session'
import { cue } from './sound'

export const scrollState = {
  y: 0,
  /** 0 at the top of the page, 1 at the bottom. */
  progress: 0,
  /** Section index plus how far into it we are, e.g. 1.5 is halfway from section 1 to 2. */
  stage: 0,
  /** How many stages the page has. */
  stages: 1,
}

export const pointerState = {
  /** Position, from -1 to 1 across the window, with y pointing up. */
  x: 0,
  y: 0,
  /** Turns true once a mouse has moved, so touch screens never show hover effects. */
  active: false,
  /** True while the pointer is over a link, a button or a card rather than the scene. */
  overUi: false,
}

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
    const active = String(Number(opacity) > 0.35)
    if (slide.dataset.active === active) return
    slide.dataset.active = active
    // The hero's first appearance is the entrance itself, which has its own animation.
    if (active === 'true' && session.entered && !(i === 0 && slide.dataset.seen !== '1')) {
      decodeIn(slide)
      cue('arrive')
    }
    if (active === 'true') slide.dataset.seen = '1'
  })
}

const UI = 'a, button, .card, [data-ui]'

export function trackPage() {
  const bar = document.querySelector<HTMLElement>('[data-progress]')
  const count = document.querySelector<HTMLElement>('[data-hud="stop"]')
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
    const stop = Math.floor(scrollState.stage + 0.5)
    const chapter = chapters[stop] ?? ''
    const root = document.documentElement
    if (root.dataset.chapter !== chapter) root.dataset.chapter = chapter
    if (count) {
      const text = `${String(stop + 1).padStart(2, '0')} / ${String(tops.length).padStart(2, '0')}`
      if (count.textContent !== text) count.textContent = text
    }
  }

  const measure = () => {
    max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const stages = Array.from(document.querySelectorAll<HTMLElement>('[data-stage]'))
    tops = stages.map((el) => Math.min(max, el.getBoundingClientRect().top + window.scrollY))
    chapters = stages.map((el) => el.dataset.chapter ?? '')
    slides = stages.map((el) => el.querySelector<HTMLElement>('[data-slide]'))
    scrollState.stages = stages.length
    update()
  }

  // A press that doesn't move is a click on the scene; one that does is a drag that turns the object.
  let press: { x: number; y: number; moved: number } | null = null

  const onPointer = (e: PointerEvent) => {
    pointerState.x = (e.clientX / window.innerWidth) * 2 - 1
    pointerState.y = -((e.clientY / window.innerHeight) * 2 - 1)
    pointerState.active = e.pointerType === 'mouse'
    pointerState.overUi = !!(e.target as Element).closest?.(UI)
    if (press) {
      const dx = e.clientX - press.x
      press.moved += Math.abs(dx) + Math.abs(e.clientY - press.y)
      press.x = e.clientX
      press.y = e.clientY
      if (press.moved > 6) {
        spin.dragging = true
        spin.velocity = dx * 0.45
      }
    }
  }

  const onDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || !session.entered) return
    if ((e.target as Element).closest?.(UI)) return
    press = { x: e.clientX, y: e.clientY, moved: 0 }
  }

  const onUp = (e: PointerEvent) => {
    if (press && press.moved <= 6) {
      sceneClick((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
    }
    press = null
    spin.dragging = false
  }

  // The browser took the gesture over, to scroll the page: it was never a click.
  const onCancel = () => {
    press = null
    spin.dragging = false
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
  window.addEventListener('pointerdown', onDown, { passive: true })
  window.addEventListener('pointerup', onUp, { passive: true })
  window.addEventListener('pointercancel', onCancel, { passive: true })
  document.addEventListener('focusin', onFocus)
  measure()

  return () => {
    observer.disconnect()
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', update)
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
    document.removeEventListener('focusin', onFocus)
    delete document.documentElement.dataset.chapter
  }
}
