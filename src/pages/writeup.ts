import { breakSection, results, site, summary } from '../content.ts'
import type { Block, Writeup } from '../writeups.ts'
import { writeups } from '../writeups.ts'
import { count, esc } from './html.ts'
import { type Page, person } from './layout.ts'
import { chips, heading, kind, metrics, primary, secondary, toneClass } from './parts.ts'

const text = 'text-[1.0625rem] leading-relaxed text-paper/80'

const labs = () => `
<dl class="border-t border-line">
  ${breakSection.classes
    .map(
      (group) => `
  <div class="flex flex-col gap-1 border-b border-line py-3.5 sm:flex-row sm:gap-6">
    <dt class="w-44 shrink-0 font-medium">${esc(group.name)}</dt>
    <dd class="text-paper/75">${esc(
      breakSection.labs
        .filter((lab) => lab.group === group.name)
        .map((lab) => lab.title)
        .join(' \u00b7 '),
    )}</dd>
  </div>`,
    )
    .join('')}
</dl>`

const bars = () => `
<figure class="card rounded-[1.75rem] p-6 sm:p-8">
  <figcaption class="label">${esc(results.setup)}</figcaption>
  <dl class="mt-5 space-y-5">
    ${results.bars
      .map(
        (bar) => `
    <div>
      <div class="flex items-baseline justify-between gap-4">
        <dt class="text-sm text-paper/80">${esc(bar.label)}</dt>
        <dd class="font-mono text-xs whitespace-nowrap">${count(bar.count)} / ${count(bar.of)}</dd>
      </div>
      <div class="${toneClass[bar.tone]} mt-2 h-1.5 rounded-full bg-white/10" aria-hidden="true">
        <div class="h-full rounded-full bg-(--tone)" style="width: ${((bar.count / bar.of) * 100).toFixed(1)}%"></div>
      </div>
    </div>`,
      )
      .join('')}
  </dl>
</figure>`

const block = (root: string, item: Block) => {
  if ('p' in item) return `<p class="${text}">${esc(item.p)}</p>`
  if ('list' in item)
    return `<ul class="${text} space-y-3">${item.list
      .map(
        (line) =>
          `<li class="flex gap-4"><span class="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-(--tone)" aria-hidden="true"></span><span>${esc(line)}</span></li>`,
      )
      .join('')}</ul>`
  if ('video' in item)
    return `<figure><video controls preload="none" muted playsinline poster="${root}${esc(item.video.poster)}" width="${item.video.width}" height="${item.video.height}" class="block h-auto w-full rounded-xl border border-line"><source src="${root}${esc(item.video.src)}" type="video/mp4" /><source src="${root}${esc(item.video.webm)}" type="video/webm" /></video><figcaption class="mt-3 font-mono text-xs leading-relaxed text-mute">${esc(item.video.caption)}</figcaption></figure>`
  if ('shots' in item)
    return `<div class="grid gap-3 sm:grid-cols-3">${item.shots
      .map(
        (shot) =>
          `<a href="${root}${esc(shot.src)}" class="overflow-hidden rounded-xl border border-line"><img src="${root}${esc(shot.src)}" alt="${esc(shot.alt)}" width="1280" height="800" loading="lazy" class="block h-auto w-full" /></a>`,
      )
      .join('')}</div>`
  if ('labs' in item) return labs()
  if ('more' in item) return `<p>${secondary(root, item.more.href, item.more.label, '\u2192')}</p>`
  return bars()
}

const body = (writeup: Writeup, next: Writeup) => (root: string) => `
<article class="${toneClass[writeup.tone]} mx-auto max-w-3xl">
  <p><a href="${root}${summary.href}" class="link-line font-mono text-xs text-mute hover:text-paper">\u2190 ${esc(summary.label)}</a></p>
  <div class="mt-8">${kind(writeup.project)}</div>
  <h1 class="mt-5 text-[clamp(3rem,9vw,5.5rem)] leading-[0.92] font-medium tracking-[-0.05em]"><span class="sheen">${esc(writeup.project.title)}</span><span class="text-(--tone)">.</span></h1>
  <p class="mt-6 text-xl leading-relaxed text-paper/85 sm:text-2xl">${esc(writeup.lede)}</p>
  <div class="mt-8">${metrics(writeup.project)}</div>

  ${writeup.sections
    .map(
      (section) => `
  <section class="mt-14">
    <h2 class="text-2xl font-medium tracking-[-0.03em] sm:text-3xl">${esc(section.heading)}</h2>
    <div class="mt-5 space-y-5">${section.blocks.map((item) => block(root, item)).join('')}</div>
  </section>`,
    )
    .join('')}

  <section class="mt-14">
    ${heading('Built with')}
    <div class="mt-4">${chips(writeup.project.stack)}</div>
  </section>

  <div class="mt-12 flex flex-wrap gap-3 border-t border-line pt-8">
    ${primary(root, writeup.project.href, writeup.project.linkLabel, '\u2197')}
    ${secondary(root, next.project.writeup, `Next: ${next.project.title}`, '\u2192')}
  </div>
</article>`

export const writeupPages = (siteUrl: string): Page[] =>
  writeups.map((writeup, i) => ({
    file: `${writeup.project.writeup}index.html`,
    path: writeup.project.writeup,
    title: `${writeup.project.title}: ${writeup.project.kind.toLowerCase()} \u2014 ${site.name}`,
    description: writeup.lede,
    data: {
      '@type': 'TechArticle',
      headline: `${writeup.project.title}: ${writeup.project.kind.toLowerCase()}`,
      description: writeup.lede,
      url: `${siteUrl}/${writeup.project.writeup}`,
      image: `${siteUrl}/og.jpg`,
      author: person(siteUrl),
    },
    body: body(writeup, writeups[(i + 1) % writeups.length]),
    counted: writeup.slug,
  }))
