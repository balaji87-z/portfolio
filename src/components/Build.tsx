import { buildSection } from '../content'
import { rise } from '../lib/rise'
import { moveSpotlight } from '../lib/spotlight'
import { Slide } from './Slide'

/** The stack both projects are made of, in four groups, beside the four layers of the object. */
export function Build() {
  return (
    <Slide chapter="build" length={1.6}>
      <div className="tone-warn mt-auto lg:my-auto lg:w-[47%]">
        {/* On wide screens, a card per group. */}
        <div className="hidden gap-3 sm:grid sm:grid-cols-2">
          {buildSection.groups.map((group, i) => (
            <section
              key={group.title}
              onPointerMove={moveSpotlight}
              className="card rounded-3xl p-6"
              {...rise(i)}
            >
              <h3 className="text-lg font-medium tracking-[-0.02em]">{group.title}</h3>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <li key={item} className="chip">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* On a phone the four cards would cover the scene, so the groups share one. */}
        <dl className="card divide-y divide-line rounded-3xl px-6 py-2 sm:hidden" {...rise(0)}>
          {buildSection.groups.map((group) => (
            <div key={group.title} className="py-4">
              <dt className="label">{group.title}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-paper/85">
                {group.items.join(' · ')}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Slide>
  )
}
