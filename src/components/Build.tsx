import { buildSection } from '../content'
import { moveSpotlight } from '../lib/spotlight'
import { Chapter } from './Chapter'

export function Build() {
  return (
    <Chapter id="build" index="02" word="Build" tone="warn" line={buildSection.line}>
      <div data-anim="stagger" className="grid gap-3 sm:grid-cols-2 lg:w-[54%]">
        {buildSection.groups.map((group) => (
          <section
            key={group.title}
            onPointerMove={moveSpotlight}
            className="card tone-warn rounded-3xl p-6 sm:p-7"
          >
            <h3 className="text-lg font-medium tracking-[-0.02em]">{group.title}</h3>
            <ul className="mt-5 flex flex-wrap gap-1.5">
              {group.items.map((item) => (
                <li key={item} className="chip">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Chapter>
  )
}
