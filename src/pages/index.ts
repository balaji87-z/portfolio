// The plain pages of the site: a one-page summary, a write-up for each project and the findings. They are
// ordinary HTML that needs no script to be read, so they open at once and search engines can read them.
// The only script on them counts the visit (public/visits.js).
// vite.config.ts writes them out; the 3D front page links to them.

import { about, breakSection, secureSection, site, summary } from '../content.ts'
import { esc, json } from './html.ts'
import { type Build, type Page, person, renderPage } from './layout.ts'
import { summaryPage } from './summary.ts'
import { visitsPage } from './visits.ts'
import { findings } from '../findings.ts'
import { findingsPage } from './findings.ts'
import { writeupPages } from './writeup.ts'

const pages = (siteUrl: string): Page[] => [summaryPage(siteUrl), ...writeupPages(siteUrl), findingsPage(siteUrl), visitsPage(siteUrl)]

/** Every plain page as a finished document. */
export const plainPages = (build: Build) =>
  pages(build.siteUrl).map((page) => ({ file: page.file, path: page.path, html: renderPage(page, build) }))

export const sitemap = (siteUrl: string) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...pages(siteUrl).filter((page) => !page.unlisted).map((page) => page.path)].map((path) => `  <url><loc>${esc(`${siteUrl}/${path}`)}</loc></url>`).join('\n')}
</urlset>
`

/** schema.org data for the front page. */
export const frontPageData = (siteUrl: string) =>
  json({ '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: person(siteUrl) })

/**
 * What the front page says to a reader that runs no script: a search engine's first pass, a link
 * preview, a browser with script turned off.
 */
export const frontPageFallback = () => `
<div style="max-width: 40rem; margin: 0 auto; padding: 3rem 1.25rem; line-height: 1.6">
  <h1 style="font-size: 2.5rem; font-weight: 500">${esc(site.name)}</h1>
  <p>${esc(site.role)}, ${esc(site.location)}</p>
  <p style="margin-top: 1rem">${esc(about.line)}</p>
  <p style="margin-top: 1.5rem">The full site is a 3D fly-through and needs JavaScript. Everything it says is also on these pages:</p>
  <ul style="margin-top: 1rem; list-style: disc; padding-left: 1.25rem">
    <li><a href="${summary.href}" style="text-decoration: underline">${esc(summary.label)}: who I am, both projects, contact</a></li>
    ${[breakSection.project, secureSection.project]
      .map(
        (project) =>
          `<li><a href="${project.writeup}" style="text-decoration: underline">${esc(project.title)}</a>: ${esc(project.kind.toLowerCase())}. ${esc(project.summary)}</li>`,
      )
      .join('\n    ')}
    <li><a href="${findings.href}" style="text-decoration: underline">${esc(findings.label)}</a>: ${esc(findings.lede)}</li>
    ${about.resume ? `<li><a href="${about.resume}" style="text-decoration: underline">R\u00e9sum\u00e9 (PDF)</a></li>` : ''}
    <li><a href="mailto:${esc(site.email)}" style="text-decoration: underline">${esc(site.email)}</a></li>
  </ul>
</div>`
