import { contact, site, summary } from '../content'
import { rise } from '../lib/rise'
import { Decode } from './Decode'
import { Rich } from './Rich'
import { Slide } from './Slide'

const YEAR = new Date().getFullYear()

export function Contact() {
  const cta = site.email
    ? { href: `mailto:${site.email}`, label: site.email }
    : { href: site.github, label: site.github.replace('https://', '') }

  return (
    <Slide id="contact" chapter="contact" length={1}>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <p className="label" {...rise(0)}>
          <Decode text="Contact" />
        </p>

        <h2
          className="sheen mt-6 text-[clamp(3rem,min(9vw,14.5svh),8.5rem)] leading-[0.92] font-medium tracking-[-0.05em]"
          {...rise(1)}
        >
          {contact.lines.map((line) => (
            <span key={line} className="block">
              <Rich text={line} />
            </span>
          ))}
        </h2>

        <a href={cta.href} className="btn btn-primary mt-10" {...rise(2)}>
          {cta.label}
          <span className="btn-icon" aria-hidden>
            ↗
          </span>
        </a>
      </div>

      <footer className="flex flex-col gap-3 border-t border-line pt-5 font-mono text-xs text-mute sm:flex-row sm:items-center sm:justify-between">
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
          <li>
            <a href={summary.href} className="link-line text-paper/80 hover:text-paper">
              {summary.label}
            </a>
          </li>
        </ul>
        <a href="#top" className="link-line text-paper/80 hover:text-paper">
          Back to top ↑
        </a>
      </footer>
    </Slide>
  )
}
