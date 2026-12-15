# Hybra OS website

The official website of [Hybra OS](https://github.com/fazalhussain910/HybraOS), by Fazal Hussain.
Built with Vite, Three.js, GSAP ScrollTrigger and Lenis.

## Run it

```
npm install
npm run dev       # http://localhost:5180
npm run build     # makes dist/
npm run preview   # http://localhost:5181, the built site
```

## Put it on Vercel

1. Push this folder to a GitHub repository and import it in Vercel. The settings are detected (`vercel.json`).
2. Add your domain. The canonical link, share image, sitemap and structured data use it automatically.
   If they should use another address, set `SITE_URL` (for example `https://example.com`) in the project settings and redeploy.
3. To get the logo next to the Google result: add the site in Google Search Console, submit `sitemap.xml`,
   and ask for indexing of the home page. Google decides when to show it, usually after days or weeks.

## Release a new ISO

Everything is in `index.html`: search for `archive.org`, `iso-20261215`, `hybra-os-live-amd64`, `e831e1a9` (SHA256), `v0.5`, `6.9`, `2026-12-15` and `15&nbsp;Dec`.
The same facts are in the JSON-LD block at the top of that file.

## Where things are

| Path | What |
|---|---|
| `index.html` | All text and links. Works without JavaScript. |
| `src/style.css` | All styles. Colours are at the top. |
| `src/motion.js` | Scroll story: night to day, marquee, reveals, magnetic buttons |
| `src/stage/` | 3D: crystal, laptop, cards, bloom. Loaded after the page is ready. |
| `tools/render-assets.mjs` | Remakes the images from `tools/src/art.html` and the live 3D (`npm run dev`, then `npm run assets`) |
| `tools/logo.mjs` | The master of the logo. Writes the SVGs and puts them into the pages. |
| `tools/render-icons.mjs` | Remakes all icon sizes after `tools/logo.mjs` |
| `tools/check.mjs`, `tools/lh.sh` | Behaviour checks and Lighthouse on the built site |
