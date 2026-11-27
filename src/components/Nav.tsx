import { site } from '../content'

const links = [
  { label: 'About', href: '#about' },
  { label: 'Work', href: '#work' },
  { label: 'Stack', href: '#stack' },
  { label: 'Experience', href: '#experience' },
]

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-ink/85 via-ink/40 to-transparent">
      <div
        data-progress
        className="h-px origin-left scale-x-0 bg-gradient-to-r from-accent to-cyan-300"
      />
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-4 sm:px-8 lg:px-12"
      >
        <a href="#top" className="flex items-center gap-3 text-sm font-medium tracking-tight">
          <span className="grid size-9 place-items-center rounded-full glass text-xs tracking-wider">
            {site.initials}
          </span>
          <span className="hidden sm:block">{site.name}</span>
        </a>

        <ul className="glass hidden items-center gap-1 rounded-full px-2 py-1.5 text-sm md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="block rounded-full px-4 py-1.5 text-paper/75 transition-colors hover:bg-white/10 hover:text-paper"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <a
          href="#contact"
          className="glass flex items-center gap-2.5 rounded-full px-4 py-2 text-sm transition-colors hover:bg-white/10"
        >
          {site.available && (
            <span className="size-2 animate-pulse-dot rounded-full bg-green-400" aria-hidden />
          )}
          {site.available ? 'Available for work' : 'Get in touch'}
        </a>
      </nav>
    </header>
  )
}
