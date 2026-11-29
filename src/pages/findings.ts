import { secureSection, site, summary } from '../content.ts'
import { type Finding, findings } from '../findings.ts'
import { esc } from './html.ts'
import { type Page, person } from './layout.ts'
import { primary, secondary, toneClass } from './parts.ts'

const text = 'text-[1.0625rem] leading-relaxed text-paper/80'

const link = (to: string, label: string) => `<a href="${esc(to)}" class="link-line text-paper/80 hover:text-paper">${esc(label)}</a>`

const sources = (files: string[], upstream: Finding['upstream'] = []) => `
<p class="mt-6 font-mono text-xs leading-relaxed text-mute [overflow-wrap:anywhere]">Evidence: ${files
  .map((file) => link(findings.repo + file, file))
  .join(' \u00b7 ')}${upstream.length ? `<br />Upstream: ${upstream.map((item) => link(item.href, item.label)).join(' \u00b7 ')}` : ''}</p>`

const finding = (item: Finding, index: number) => `
<article class="card rounded-[1.75rem] p-6 sm:p-8">
  <p class="label"><span class="text-(--tone)">${String(index + 1).padStart(2, '0')}</span> / ${esc(item.where)}</p>
  <h2 class="mt-4 text-2xl leading-tight font-medium tracking-[-0.03em] sm:text-3xl">${esc(item.title)}</h2>
  <p class="mt-4 flex items-start gap-2.5 text-sm text-paper/85"><span class="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-(--tone)" aria-hidden="true"></span>${esc(item.status)}</p>
  <dl class="mt-6 border-t border-line">
    ${item.rows
      .map(
        (row) => `
    <div class="flex flex-col gap-1 border-b border-line py-4 sm:flex-row sm:gap-6">
      <dt class="w-36 shrink-0 font-mono text-xs tracking-wide text-mute uppercase sm:pt-1">${esc(row.label)}</dt>
      <dd class="${text} min-w-0 [overflow-wrap:anywhere]">${esc(row.text)}</dd>
    </div>`,
      )
      .join('')}
  </dl>
  ${sources(item.sources, item.upstream)}
</article>`

const body = (root: string) => `
<article class="${toneClass.accent} mx-auto max-w-3xl">
  <p><a href="${root}${secureSection.project.writeup}" class="link-line font-mono text-xs text-mute hover:text-paper">\u2190 ${esc(secureSection.project.title)} write-up</a></p>
  <p class="chip mt-8"><span class="size-1.5 rounded-full bg-(--tone)" aria-hidden="true"></span>${esc(secureSection.project.title)}</p>
  <h1 class="mt-5 text-[clamp(3rem,9vw,5.5rem)] leading-[0.92] font-medium tracking-[-0.05em]"><span class="sheen">${esc(findings.title)}</span><span class="text-(--tone)">.</span></h1>
  <p class="mt-6 text-xl leading-relaxed text-paper/85 sm:text-2xl">${esc(findings.lede)}</p>
  <p class="${text} mt-5">${esc(findings.note)}</p>

  <div class="mt-12 space-y-5">
    ${findings.list.map(finding).join('')}
  </div>

  <section class="mt-14">
    <h2 class="text-2xl font-medium tracking-[-0.03em] sm:text-3xl">${esc(findings.clean.heading)}</h2>
    <p class="${text} mt-5">${esc(findings.clean.line)}</p>
    <ul class="${text} mt-5 space-y-3">${findings.clean.list
      .map(
        (line) =>
          `<li class="flex gap-4"><span class="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-(--tone)" aria-hidden="true"></span><span>${esc(line)}</span></li>`,
      )
      .join('')}</ul>
    ${sources(findings.clean.sources)}
  </section>

  <div class="mt-12 flex flex-wrap gap-3 border-t border-line pt-8">
    ${primary(root, secureSection.project.href, secureSection.project.linkLabel, '\u2197')}
    ${secondary(root, secureSection.project.writeup, 'Read the write-up', '\u2192')}
    ${secondary(root, summary.href, summary.label, '\u2192')}
  </div>
</article>`

export const findingsPage = (siteUrl: string): Page => ({
  file: `${findings.href}index.html`,
  path: findings.href,
  title: `${findings.title}: what measuring ${secureSection.project.title} turned up \u2014 ${site.name}`,
  description: findings.lede,
  data: {
    '@type': 'TechArticle',
    headline: `${findings.title}: what measuring ${secureSection.project.title} turned up`,
    description: findings.lede,
    url: `${siteUrl}/${findings.href}`,
    image: `${siteUrl}/og.jpg`,
    author: person(siteUrl),
  },
  body,
  counted: 'findings',
})
