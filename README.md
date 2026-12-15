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

Nothing to do. The ISO link is permanent (`https://archive.org/download/hybra-os/hybra-os-live-amd64.iso`), and
`api/release.js` finds the GitHub release whose parts have exactly the size of the ISO behind it. The page then shows
that release's SHA256, version, size, date and mirror link, about five minutes after archive.org has the new ISO.

It needs, in the HybraOS repository: releases tagged `iso-YYYYMMDD-HHMM` with the `.partNN` and `.sha256` files,
and `VERSION="x.y"` in `files/system/usr/bin/hybra`.

`index.html` holds the same facts for visitors without JavaScript and for when a check fails, and in the JSON-LD block.
Refresh those now and then (search for `data-fact`, `id="sha"`, `id="mirror"`, `id="torrent"`, `softwareVersion`).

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
