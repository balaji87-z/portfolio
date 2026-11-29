import { about, site, summary } from '../content.ts'
import { esc, href, json } from './html.ts'

export type Page = {
  /** Where the page is written, from the site's front page: 'summary/index.html'. */
  file: string
  /** Its address from the front page: 'summary/'. */
  path: string
  title: string
  description: string
  /** schema.org data describing the page. */
  data: object
  body: (root: string) => string
  /** What the page is counted as when it is visited. A page without one is not counted. */
  counted?: string
  /** Kept out of search engines and the sitemap. */
  unlisted?: boolean
  /** Scripts the page runs, from the site's front page. The pages need none to be read. */
  scripts?: string[]
}

export type Build = {
  /** Public address of the site, without a trailing slash. */
  siteUrl: string
  /** The stylesheet, from the site's front page. */
  css: string
}

/** The way back to the front page from a page: '../' for 'summary/'. */
export const rootOf = (path: string) => '../'.repeat(path.split('/').filter(Boolean).length)

export const person = (siteUrl: string) => ({
  '@type': 'Person',
  name: site.name,
  jobTitle: site.role,
  description: about.line,
  url: `${siteUrl}/`,
  email: `mailto:${site.email}`,
  sameAs: [site.github, site.linkedin].filter(Boolean),
})

const top = (root: string) => `
<header class="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
  <a href="${root}${summary.href}" class="flex items-center gap-3">
    <span class="grid size-10 place-items-center rounded-full border border-line font-mono text-xs">${esc(site.initials)}</span>
    <span class="text-sm font-medium">${esc(site.name)}</span>
  </a>
  <a href="${root}" class="btn">Fly through the 3D site <span aria-hidden="true">\u2197</span></a>
</header>`

const foot = (root: string) => `
<footer class="mx-auto w-full max-w-5xl px-5 pb-10 sm:px-8">
  <div class="flex flex-col gap-3 border-t border-line pt-5 font-mono text-xs text-mute sm:flex-row sm:items-center sm:justify-between">
    <p>\u00a9 ${new Date().getFullYear()} ${esc(site.name)}</p>
    <ul class="flex flex-wrap gap-x-6 gap-y-2">
      ${site.socials.map((s) => `<li><a href="${esc(s.href)}" class="link-line text-paper/80 hover:text-paper">${esc(s.label)}</a></li>`).join('')}
      <li><a href="${root}${summary.href}" class="link-line text-paper/80 hover:text-paper">${esc(summary.label)}</a></li>
    </ul>
  </div>
</footer>`

/** A whole document for one plain page. */
export function renderPage(page: Page, build: Build) {
  const root = rootOf(page.path)
  const url = `${build.siteUrl}/${page.path}`
  const title = page.title
  return `<!doctype html>
<html lang="en" class="doc">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="${root}favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#07070a" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(page.description)}" />
    <link rel="canonical" href="${esc(url)}" />${page.unlisted ? '\n    <meta name="robots" content="noindex, nofollow" />' : ''}
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${esc(site.name)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(page.description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(build.siteUrl)}/og.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${json({ '@context': 'https://schema.org', ...page.data })}</script>
    <link rel="stylesheet" href="${href(root, build.css)}" />
    <script defer src="${root}visits.js"${page.counted ? ` data-page="${esc(page.counted)}"` : ''}></script>${(page.scripts ?? []).map((script) => `\n    <script defer src="${root}${esc(script)}"></script>`).join('')}
  </head>
  <body>
    <a href="#main" class="btn sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-10">Skip to content</a>
    ${top(root)}
    <main id="main" class="mx-auto w-full max-w-5xl px-5 pt-8 pb-20 sm:px-8 sm:pt-14">
      ${page.body(root)}
    </main>
    ${foot(root)}
  </body>
</html>
`
}
