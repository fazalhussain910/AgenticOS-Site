// Visual check: node tools/shots.mjs <outDir> <width> <height> <label> [scroll in screens | #selector ...]
import puppeteer from 'puppeteer-core'
const [out, w, h, label, ...stops] = process.argv.slice(2)
const b = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] })
const p = await b.newPage()
p.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log(m.type(), m.text()))
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
if (process.env.REDUCED) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
if (process.env.NOJS) await p.setJavaScriptEnabled(false)
await p.setViewport({ width: +w, height: +h, deviceScaleFactor: +(process.env.DPR || 1), isMobile: +w < 800, hasTouch: +w < 800 })
if (+w < 800) await p.setUserAgent('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
await p.goto((process.env.URL || 'http://localhost:5180') + (process.env.HELLO ? '' : '/#top'), // a # skips the greeting
  { waitUntil: 'load' })
await new Promise((r) => setTimeout(r, 3500))
console.log('page height', await p.evaluate(() => document.documentElement.scrollHeight), 'overflow-x', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth))
let i = 0
for (const s of stops) {
  if (!process.env.NOJS) {
    await p.evaluate((s) => scrollTo({ top: isNaN(s) ? document.querySelector(s).getBoundingClientRect().top + scrollY : innerHeight * s, behavior: 'instant' }), s)
    await new Promise((r) => setTimeout(r, +(process.env.WAIT || 2000)))
  }
  await p.screenshot({ path: `${out}/${label}-${String(i++).padStart(2, '0')}.png` })
}
await b.close()
