import { contact, site } from '../content'
import { Rich, SectionLabel } from './Rich'

const YEAR = new Date().getFullYear()

export function Contact() {
  const cta = site.email
    ? { href: `mailto:${site.email}`, label: site.email }
    : { href: site.github, label: site.github.replace('https://', '') }

  return (
    <section
      id="contact"
      data-stage
      className="mx-auto flex min-h-svh max-w-[1600px] flex-col px-5 pt-28 sm:px-8 lg:px-12"
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div data-anim="reveal">
          <SectionLabel index="05">Contact</SectionLabel>
        </div>

        <h2
          data-anim="reveal"
          className="mt-8 text-[clamp(2.9rem,9.2vw,9.25rem)] leading-[0.94] font-medium tracking-[-0.045em]"
        >
          {contact.lines.map((line) => (
            <span key={line} className="block">
              <Rich text={line} />
            </span>
          ))}
        </h2>

        <div data-anim="reveal" className="mt-12 flex flex-col items-center gap-5">
          <a
            href={cta.href}
            className="group flex items-center gap-3 rounded-full bg-paper py-2.5 pr-2.5 pl-7 text-base font-medium text-ink transition-transform hover:scale-[1.03] active:scale-[0.98] sm:text-lg"
          >
            {cta.label}
            <span className="grid size-11 place-items-center rounded-full bg-ink text-paper transition-transform group-hover:rotate-45">
              ↗
            </span>
          </a>
          <p className="text-sm text-mute">{contact.note}</p>
        </div>
      </div>

      <footer className="flex flex-col gap-4 border-t border-line py-6 text-sm text-mute sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {YEAR} {site.name}
          {site.location && ` · ${site.location}`}
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {site.socials.map((social) => (
            <li key={social.label}>
              <a href={social.href} className="link-line text-paper/80 hover:text-paper">
                {social.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#top" className="link-line text-paper/80 hover:text-paper">
          Back to top ↑
        </a>
      </footer>
    </section>
  )
}
