import { contact, site } from '../content'
import { Rich } from './Rich'

const YEAR = new Date().getFullYear()

export function Contact() {
  const cta = site.email
    ? { href: `mailto:${site.email}`, label: site.email }
    : { href: site.github, label: site.github.replace('https://', '') }

  return (
    <section id="contact" data-stage className="container-page flex min-h-svh flex-col pt-24">
      <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
        <p data-anim="reveal" className="label">
          Contact
        </p>

        <h2
          data-anim="reveal"
          className="sheen mt-6 text-[clamp(3rem,9vw,8.5rem)] leading-[0.92] font-medium tracking-[-0.05em]"
        >
          {contact.lines.map((line) => (
            <span key={line} className="block">
              <Rich text={line} />
            </span>
          ))}
        </h2>

        <a data-anim="reveal" href={cta.href} className="btn btn-primary mt-10">
          {cta.label}
          <span className="btn-icon" aria-hidden>
            ↗
          </span>
        </a>
      </div>

      <footer className="flex flex-col gap-3 border-t border-line py-6 font-mono text-xs text-mute sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {YEAR} {site.name}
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
