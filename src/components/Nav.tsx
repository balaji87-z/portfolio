import { hero, site } from '../content'

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-ink/90 via-ink/50 to-transparent">
      <div data-progress className="h-px origin-left scale-x-0 bg-accent" />
      <nav
        aria-label="Primary"
        className="container-page flex items-center justify-between py-4 font-mono text-xs tracking-wide"
      >
        <a href="#top" className="flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-md border border-line bg-ink/60 text-accent">
            {site.initials}
          </span>
          <span className="hidden sm:block">{site.name}</span>
        </a>

        <ul className="hidden items-center gap-7 md:flex">
          {hero.words.map((word) => (
            <li key={word.href}>
              <a href={word.href} className="link-line text-paper/70 hover:text-paper">
                {word.text}
              </a>
            </li>
          ))}
        </ul>

        <a href="#contact" className="btn">
          Get in touch
        </a>
      </nav>
    </header>
  )
}
