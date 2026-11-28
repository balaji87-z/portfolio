import type { Project, Tone } from '../content.ts'
import { esc, href } from './html.ts'

export const toneClass: Record<Tone, string> = {
  danger: 'tone-danger',
  warn: 'tone-warn',
  accent: 'tone-accent',
}

export const heading = (text: string) => `<h2 class="label">${esc(text)}</h2>`

export const kind = (project: Project) => `
<p class="chip"><span class="size-1.5 rounded-full bg-(--tone)" aria-hidden="true"></span>${esc(project.kind)}</p>`

export const metrics = (project: Project) => `
<dl class="grid grid-cols-3 divide-x divide-line border-y border-line">
  ${project.metrics
    .map(
      (metric) => `
  <div class="flex flex-col-reverse justify-end gap-1.5 py-4 pl-4 first:pl-0">
    <dt class="text-xs leading-snug text-mute">${esc(metric.label)}</dt>
    <dd class="text-3xl font-medium tracking-[-0.04em] sm:text-4xl">${esc(metric.value)}</dd>
  </div>`,
    )
    .join('')}
</dl>`

export const chips = (items: string[]) => `
<ul class="flex flex-wrap gap-1.5">${items.map((item) => `<li class="chip">${esc(item)}</li>`).join('')}</ul>`

/** The white pill. */
export const primary = (root: string, to: string, label: string, icon = '\u2192') => `
<a href="${esc(href(root, to))}" class="btn btn-primary">${esc(label)}<span class="btn-icon" aria-hidden="true">${icon}</span></a>`

export const secondary = (root: string, to: string, label: string, icon = '\u2197') => `
<a href="${esc(href(root, to))}" class="btn h-[3.25rem] px-5">${esc(label)} <span aria-hidden="true">${icon}</span></a>`
