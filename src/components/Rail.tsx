import { hero } from '../content'

const STOPS = [
  { href: '#top', label: 'Start', chapter: 'top' },
  ...hero.words.map((word) => ({ href: word.href, label: word.text, chapter: word.href.slice(1) })),
  { href: '#about', label: 'About', chapter: 'about' },
  { href: '#contact', label: 'Contact', chapter: 'contact' },
]

/** The stops along the flight, down the right edge. The one the camera is at is drawn longer. */
export function Rail() {
  return (
    <nav
      aria-label="Stops"
      className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end lg:flex"
    >
      {STOPS.map((stop) => (
        <a key={stop.href} href={stop.href} data-stop={stop.chapter} className="rail-stop">
          <span className="rail-label">{stop.label}</span>
          <span className="rail-tick" aria-hidden />
        </a>
      ))}
    </nav>
  )
}
