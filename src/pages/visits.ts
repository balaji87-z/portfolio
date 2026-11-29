import { site } from '../content.ts'
import type { Page } from './layout.ts'
import { toneClass } from './parts.ts'

// The owner's view of the visit counters. Nothing links to it and search engines are asked to
// leave it alone, but it is not secret: the counters themselves can be read by anyone.
const body = () => `
<article class="${toneClass.accent} mx-auto max-w-3xl">
  <p class="label">Not linked from the site</p>
  <h1 class="mt-5 text-[clamp(3rem,9vw,5.5rem)] leading-[0.92] font-medium tracking-[-0.05em]"><span class="sheen">Visits</span><span class="text-(--tone)">.</span></h1>
  <p class="mt-6 text-lg leading-relaxed text-paper/80">How many people opened the site, where they came from and how far they got. Counted without cookies; browsers that ask not to be tracked, and this page, are left out.</p>
  <p id="board-status" class="mt-4 font-mono text-xs text-mute" role="status">Reading the counters\u2026</p>
  <div id="board" class="mt-10 space-y-5"></div>
  <noscript><p class="mt-6 text-paper/80">This page needs JavaScript to read the counters.</p></noscript>
</article>`

export const visitsPage = (siteUrl: string): Page => ({
  file: 'visits/index.html',
  path: 'visits/',
  title: `Visits \u2014 ${site.name}`,
  description: 'Visit counts for this site.',
  data: { '@type': 'WebPage', name: 'Visits', url: `${siteUrl}/visits/` },
  body,
  unlisted: true,
  scripts: ['visits-board.js'],
})
