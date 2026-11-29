import { about, background, breakSection, buildSection, type Project, secureSection, site, summary, type Tone } from '../content.ts'
import { findings } from '../findings.ts'
import { esc } from './html.ts'
import { type Page, person } from './layout.ts'
import { heading, kind, metrics, primary, secondary, toneClass } from './parts.ts'

const project = (root: string, item: Project, tone: Tone) => `
<article class="card ${toneClass[tone]} flex flex-col rounded-[1.75rem] p-6 sm:p-8">
  <div class="self-start">${kind(item)}</div>
  <h3 class="sheen mt-5 self-start text-5xl leading-none font-medium tracking-[-0.045em]">${esc(item.title)}</h3>
  <p class="mt-4 leading-relaxed text-paper/75">${esc(item.summary)}</p>
  <div class="mt-6">${metrics(item)}</div>
  <p class="label mt-6">Built with</p>
  <p class="mt-2 text-sm leading-relaxed text-paper/80">${esc(item.stack.join(' \u00b7 '))}</p>
  <div class="mt-auto flex flex-wrap gap-3 pt-7">
    ${primary(root, item.writeup, 'Read the write-up')}
    ${secondary(root, item.href, item.linkLabel)}
  </div>
</article>`

const rows = (items: { role: string; at: string; place: string; when: string }[]) => `
<ul class="mt-4 border-t border-line">
  ${items
    .map(
      (item) => `
  <li class="flex flex-col gap-1 border-b border-line py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
    <p><span class="font-medium">${esc(item.role)}</span><span class="text-paper/70"> \u00b7 ${esc(item.at)}, ${esc(item.place)}</span></p>
    <p class="font-mono text-xs whitespace-nowrap text-mute">${esc(item.when)}</p>
  </li>`,
    )
    .join('')}
</ul>`

const body = (root: string) => `
<section>
  <p class="chip"><span class="size-1.5 rounded-full bg-accent" aria-hidden="true"></span>${esc(about.facts[0].value)}</p>
  <h1 class="mt-6 text-[clamp(3rem,9vw,6rem)] leading-[0.92] font-medium tracking-[-0.05em]"><span class="sheen">${esc(site.name)}</span><span class="text-accent">.</span></h1>
  <p class="label mt-5">${esc(site.role)} / ${esc(site.location)}</p>
  <p class="mt-5 max-w-2xl text-lg leading-relaxed text-paper/80 sm:text-xl">${esc(about.line)}</p>
  <div class="mt-8 flex flex-wrap gap-3">
    ${about.resume ? primary(root, about.resume, 'R\u00e9sum\u00e9', '\u2193') : ''}
    ${secondary(root, `mailto:${site.email}`, site.email)}
    ${secondary(root, site.github, 'GitHub')}
    ${site.linkedin ? secondary(root, site.linkedin, 'LinkedIn') : ''}
  </div>
</section>

<section class="mt-16 sm:mt-20">
  ${heading('Projects')}
  <div class="mt-4 grid gap-4 lg:grid-cols-2">
    ${project(root, breakSection.project, 'danger')}
    ${project(root, secureSection.project, 'accent')}
  </div>
  <a href="${root}${findings.href}" class="card ${toneClass.accent} mt-4 flex flex-col gap-4 rounded-[1.75rem] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
    <span>
      <span class="label block">${esc(findings.label)} / ${esc(secureSection.project.title)}</span>
      <span class="mt-3 block max-w-2xl leading-relaxed text-paper/80">Six things that did not behave as documented, in the library I build on and in my own code, each with the count that shows it.</span>
    </span>
    <span class="btn shrink-0 self-start sm:self-center">Read the findings <span aria-hidden="true">\u2192</span></span>
  </a>
</section>

<section class="mt-16 sm:mt-20">
  ${heading('Internships')}
  ${rows(background.internships)}
</section>

<section class="mt-14">
  ${heading('Education')}
  ${rows(background.education)}
</section>

<section class="mt-14">
  ${heading('Certificates')}
  <ul class="mt-4 border-t border-line">
    ${background.certificates
      .map(
        (item) => `
    <li class="flex flex-col gap-1 border-b border-line py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <p class="font-medium">${esc(item.name)}</p>
      <p class="text-sm text-paper/70 sm:text-right">${esc(item.by)}</p>
    </li>`,
      )
      .join('')}
  </ul>
</section>

<section class="mt-14">
  ${heading('Stack')}
  <dl class="mt-4 border-t border-line">
    ${buildSection.groups
      .map(
        (group) => `
    <div class="flex flex-col gap-1 border-b border-line py-4 sm:flex-row sm:gap-6">
      <dt class="w-44 shrink-0 font-medium">${esc(group.title)}</dt>
      <dd class="text-paper/75">${esc(group.items.join(' \u00b7 '))}</dd>
    </div>`,
      )
      .join('')}
  </dl>
</section>`

export const summaryPage = (siteUrl: string): Page => ({
  file: `${summary.href}index.html`,
  path: summary.href,
  title: `${site.name} \u2014 ${site.role}, on one page`,
  description: `${site.name}, ${site.role}. ${about.line} Projects: ${breakSection.project.title}, a ${breakSection.project.kind.toLowerCase()}, and ${secureSection.project.title}, a ${secureSection.project.kind.toLowerCase()}.`,
  data: { '@type': 'ProfilePage', mainEntity: person(siteUrl) },
  body,
  counted: 'summary',
})
