import { buildSection } from '../content'
import { ChapterHead } from './Rich'

export function Build() {
  return (
    <section id="build" data-stage className="container-page py-24 lg:py-32">
      <ChapterHead index="02" word="Build" tone="warn" line={buildSection.line} />

      <div
        data-anim="stagger"
        className="mt-12 grid grid-cols-2 gap-x-8 gap-y-10 lg:mt-16 lg:w-[56%]"
      >
        {buildSection.groups.map((group) => (
          <div key={group.title} className="border-t border-line pt-5">
            <h3 className="label">{group.title}</h3>
            <ul className="mt-4 space-y-2 font-mono text-sm text-paper/85">
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
