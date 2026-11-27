import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

const REDUCED = '(prefers-reduced-motion: reduce)'
/** Matches Tailwind's `lg` breakpoint, where the work section becomes a horizontal track. */
const WIDE = '(min-width: 1024px)'

export function initSmoothScroll() {
  if (window.matchMedia(REDUCED).matches) return () => {}

  const lenis = new Lenis({ autoRaf: false, lerp: 0.09, anchors: true })
  lenis.on('scroll', ScrollTrigger.update)
  const raf = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(raf)
    lenis.destroy()
  }
}

export function initAnimations(root: HTMLElement) {
  const mm = gsap.matchMedia(root)

  mm.add({ wide: WIDE, reduced: REDUCED, any: 'all' }, (context) => {
    const { wide, reduced } = context.conditions as { wide: boolean; reduced: boolean }
    if (reduced) return

    gsap.from('[data-hero-line]', {
      yPercent: 115,
      duration: 1.3,
      ease: 'expo.out',
      stagger: 0.1,
      delay: 0.1,
    })
    gsap.from('[data-hero-fade]', {
      opacity: 0,
      y: 18,
      duration: 1,
      ease: 'power3.out',
      stagger: 0.08,
      delay: 0.75,
    })

    // ScrollTrigger measures pin spacing in creation order, so walk the page top to bottom.
    root.querySelectorAll<HTMLElement>('[data-anim]').forEach((el) => {
      switch (el.dataset.anim) {
        case 'reveal':
          gsap.from(el, {
            opacity: 0,
            y: 36,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          })
          break

        case 'stagger':
          gsap.from(el.children, {
            opacity: 0,
            y: 28,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.07,
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
          })
          break

        case 'words':
          gsap.fromTo(
            el.querySelectorAll('[data-word]'),
            { opacity: 0.14 },
            {
              opacity: 1,
              ease: 'none',
              stagger: 0.05,
              scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: true },
            },
          )
          break

        case 'pin-x': {
          if (!wide) break
          const track = el.querySelector<HTMLElement>('[data-track]')
          if (!track) break
          const distance = () => Math.max(0, track.offsetWidth - el.clientWidth)
          gsap
            .timeline({
              defaults: { ease: 'none' },
              scrollTrigger: {
                trigger: el,
                pin: true,
                start: 'top top',
                end: () => `+=${distance()}`,
                scrub: 0.5,
                invalidateOnRefresh: true,
              },
            })
            .to(track, { x: () => -distance() }, 0)
            .fromTo('[data-track-progress]', { scaleX: 0 }, { scaleX: 1 }, 0)
          break
        }
      }
    })
  })

  document.fonts.ready.then(() => ScrollTrigger.refresh())

  return () => mm.revert()
}
