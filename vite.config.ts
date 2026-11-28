import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { frontPageData, frontPageFallback, plainPages, sitemap } from './src/pages/index.ts'

/**
 * Writes the pages that need no script (the summary and the project write-ups) and the sitemap,
 * and gives the front page something to say to a reader that runs no script.
 */
function pages(siteUrl: string): Plugin {
  let outDir = 'dist'
  return {
    name: 'plain-pages',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    transformIndexHtml(_html, ctx) {
      if (ctx.path !== '/index.html') return
      return [
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: frontPageData(siteUrl), injectTo: 'head' },
        { tag: 'noscript', children: frontPageFallback(), injectTo: 'body-prepend' },
      ]
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0].slice(1)
        const page = plainPages({ siteUrl, css: 'src/index.css' }).find((item) => item.path === path)
        if (!page) return next()
        server
          .transformIndexHtml(`/${page.file}`, page.html)
          .then((html) => res.setHeader('Content-Type', 'text/html').end(html), next)
      })
    },
    writeBundle() {
      // The pages share the front page's stylesheet, whose name is only known once it is built.
      const css = readFileSync(resolve(outDir, 'index.html'), 'utf8').match(/href="\.\/(assets\/[^"]+\.css)"/)?.[1]
      if (!css) throw new Error('plain-pages: no stylesheet found in index.html')
      for (const page of plainPages({ siteUrl, css })) {
        const file = resolve(outDir, page.file)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, page.html)
      }
      writeFileSync(resolve(outDir, 'sitemap.xml'), sitemap(siteUrl))
    },
  }
}

export default defineConfig(({ mode }) => {
  const siteUrl = (process.env.VITE_SITE_URL ?? loadEnv(mode, process.cwd()).VITE_SITE_URL ?? '').replace(/\/$/, '')
  return {
    // Relative asset paths, so the build works at a domain root and under a sub-path such as /portfolio/.
    base: './',
    plugins: [react(), tailwindcss(), pages(siteUrl)],
  }
})
