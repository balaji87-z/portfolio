import { stack } from '../content'
import { SectionLabel } from './Rich'

export function Stack() {
  // Two copies side by side: the animation slides exactly one copy's width, so the loop is seamless.
  const marquee = [...stack.marquee, ...stack.marquee]

  return (
    <section id="stack" data-stage className="flex min-h-svh flex-col justify-center py-28">
      <div className="mx-auto w-full max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="lg:w-[62%]">
          <div data-anim="reveal">
            <SectionLabel index="03">Stack</SectionLabel>
            <h2 className="mt-5 text-[clamp(2.2rem,5vw,4.5rem)] leading-none font-medium tracking-[-0.04em]">
              Tools I <em className="accent">reach</em> for
            </h2>
          </div>

          <div data-anim="stagger" className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2">
            {stack.groups.map((group) => (
              <div key={group.title} className="border-t border-line pt-5">
                <h3 className="label">{group.title}</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="glass rounded-full px-4 py-2 text-sm transition-colors hover:bg-white/10"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-24 overflow-hidden" aria-hidden>
        <div className="flex w-max animate-marquee">
          {marquee.map((word, i) => (
            <span
              key={i}
              className={`px-6 text-[clamp(3.5rem,9vw,8.5rem)] leading-none font-medium tracking-[-0.04em] ${
                (i % stack.marquee.length) % 2 ? 'outline-text' : 'text-paper/90'
              }`}
            >
              {word}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
