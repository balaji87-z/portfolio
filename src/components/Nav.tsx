import { hero, site } from '../content'

export function Nav() {
  return (
    <header className="nav-scrim fixed inset-x-0 top-0 z-40">
      <div data-progress className="h-px origin-left scale-x-0 bg-paper/70" />
      <nav
        aria-label="Primary"
        className="container-page flex items-center justify-between py-4 text-[13px] font-medium"
      >
        <a href="#top" className="flex items-center gap-3">
          <span className="glass grid size-10 place-items-center rounded-full text-[11px] font-semibold tracking-wider">
            {site.initials}
          </span>
          <span className="hidden sm:block">{site.name}</span>
        </a>

        <ul className="glass hidden h-10 items-center gap-0.5 rounded-full px-1 md:flex">
          {hero.words.map((word) => (
            <li key={word.href}>
              <a href={word.href} className="nav-link">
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
