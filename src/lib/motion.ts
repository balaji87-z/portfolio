import gsap from 'gsap'
import Lenis from 'lenis'

const REDUCED = '(prefers-reduced-motion: reduce)'

export function initSmoothScroll() {
  if (window.matchMedia(REDUCED).matches) return () => {}

  const lenis = new Lenis({ autoRaf: false, lerp: 0.09, anchors: true })
  const raf = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(raf)
    lenis.destroy()
  }
}

/** The hero's entrance on load. Everything after that is driven by scroll position, in store.ts. */
export function initAnimations(root: HTMLElement) {
  const mm = gsap.matchMedia(root)

  mm.add({ reduced: REDUCED, any: 'all' }, (context) => {
    const { reduced } = context.conditions as { reduced: boolean }
    if (reduced) return

    gsap.from('[data-hero-line]', {
      yPercent: 115,
      duration: 1.3,
      ease: 'expo.out',
      stagger: 0.1,
      delay: 0.5,
    })
    gsap.from('[data-hero-fade]', {
      opacity: 0,
      y: 18,
      duration: 1,
      ease: 'power3.out',
      stagger: 0.08,
      delay: 1.2,
    })
  })

  return () => mm.revert()
}
