import { defineConfig } from 'vite'
import { GET } from './api/release.js'

// Absolute URLs are needed for Open Graph. On Vercel this is filled in automatically;
// set SITE_URL in the project settings to override it (for example a custom domain).
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
const SITE = (process.env.SITE_URL || (host ? `https://${host}` : '')).replace(/\/$/, '')

const seo = () => ({
  name: 'agentic-seo',
  transformIndexHtml: (html) =>
    (SITE ? html : html.replace(/^.*data-needs-site.*\r?\n/gm, ''))
      .replaceAll(' data-needs-site', '')
      .replaceAll('%SITE%', SITE),
  generateBundle() {
    const robots = ['User-agent: *', 'Allow: /']
    if (SITE) {
      robots.push(`Sitemap: ${SITE}/sitemap.xml`)
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}/</loc></url></urlset>\n`,
      })
    }
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots.join('\n') + '\n' })
  },
})

// Vercel runs api/release.js by itself; this does the same for `npm run dev` and `npm run preview`
const serve = ({ middlewares }) => {
  middlewares.use('/api/release', async (_, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.end(await (await GET()).text())
  })
}
const api = () => ({ name: 'release-api', configureServer: serve, configurePreviewServer: serve })

export default defineConfig({
  plugins: [seo(), api()],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true },
})
