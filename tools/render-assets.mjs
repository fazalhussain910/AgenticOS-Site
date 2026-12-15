// Renders the artwork in tools/src/art.html, and stills of the live 3D, into public/img.
// Usage: start `npm run dev`, then `npm run assets`. Needs Chrome (set CHROME to its path if it is elsewhere).
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'

const URL = 'http://localhost:5180'
const OUT = 'public/img/'
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
})
const page = await browser.newPage()

async function art() {
  await page.setViewport({ width: 1700, height: 1100, deviceScaleFactor: 1.5 })
  await page.goto(URL + '/tools/src/art.html', { waitUntil: 'networkidle0' })
  await page.evaluate(() => document.fonts.ready)
  for (const el of await page.$$('[data-shot]')) {
    const name = await el.evaluate((n) => n.dataset.shot)
    const img = sharp(await el.screenshot({ type: 'png' }))
    if (name === 'og') await img.resize(1200).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og.jpg')
    else await img.webp({ quality: name === 'desktop' ? 84 : 82, effort: 6 }).toFile(`${OUT}${name}.webp`)
  }
}

// Photograph the WebGL canvas with the page content hidden
async function still(name, width, height, scroll, clip, out) {
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.goto(URL + '/#top', { waitUntil: 'load' })
  await page.waitForFunction(() => window.__stage, { timeout: 60000 })
  await page.addStyleTag({ content: 'main,footer{visibility:hidden!important}header,.grain,.daylight{display:none!important}' })
  await page.evaluate((y) => scrollTo(0, innerHeight * y), scroll)
  await new Promise((r) => setTimeout(r, 2500))
  await page.evaluate(() => window.__stage.time(1.1))
  const box = await page.evaluate(clip)
  await sharp(await page.screenshot(box ? { type: 'png', clip: box } : { type: 'png' })).resize(out).webp({ quality: 84, effort: 6 }).toFile(`${OUT}${name}.webp`)
}

if (process.argv.includes('--wallpaper')) {
  await page.setViewport({ width: 3840, height: 2160, deviceScaleFactor: 1 })
  await page.goto(URL + '/tools/src/wallpaper.html', { waitUntil: 'load' })
  await page.waitForFunction(() => document.title === 'ready')
  const shot = await page.screenshot({ type: 'png' })
  await sharp(shot).resize(1920).jpeg({ quality: 94 }).toFile('tools/src/wallpaper.jpg')
  if (process.env.WALL4K) await sharp(shot).png().toFile(process.env.WALL4K) // the full 4K file for the OS
}
await sharp('tools/src/wallpaper.jpg').resize(1400).webp({ quality: 80, effort: 6 }).toFile(OUT + 'wall.webp')
const n = 160, px = Buffer.alloc(n * n * 2)
for (let i = 0; i < n * n; i++) px.set([Math.random() * 255, 255], i * 2)
await sharp(px, { raw: { width: n, height: n, channels: 2 } }).png({ compressionLevel: 9 }).toFile(OUT + 'grain.png')

await art()
if (!process.argv.includes('--flat')) {
  await still('crystal', 1600, 1300, 0, () => {
    const r = document.querySelector('.hero__crystal').getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height }
  }, { width: 900, height: 900 })
  await still('laptop', 1600, 1000, 3.3, () => null, { width: 1600 })
  await art() // again, so the share image picks up the fresh crystal
}
await browser.close()
