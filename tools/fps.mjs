// Scrolls the whole page with the mouse wheel and reports frame times: node tools/fps.mjs [width] [height]
import puppeteer from 'puppeteer-core'
const [w = 1440, h = 900] = process.argv.slice(2).map(Number)
const b = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: [`--window-size=${w},${h + 90}`, '--window-position=0,0'], defaultViewport: { width: w, height: h, deviceScaleFactor: +(process.env.DPR || 1.5) } })
const p = (await b.pages())[0]
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
await p.goto('http://localhost:5181/#top', { waitUntil: 'load' })
await new Promise((r) => setTimeout(r, 3500))
await p.mouse.move(w / 2, h / 2)
await p.evaluate(() => { window.F = []; document.hasFocus = () => true; let l = performance.now(); const f = (t) => { F.push([scrollY / innerHeight, t - l]); l = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
const total = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight)
for (let y = 0; y < total + 1500; y += 110) { await p.mouse.wheel({ deltaY: 110 }); await new Promise((r) => setTimeout(r, 28)) }
await new Promise((r) => setTimeout(r, 1200))
const F = (await p.evaluate(() => window.F)).slice(2)
const stat = (name, a) => { const s = a.map((x) => x[1]).sort((x, y) => x - y); if (s.length) console.log(name.padEnd(22), 'avg fps', (1000 / (s.reduce((x, y) => x + y) / s.length)).toFixed(1), ' p95', s[(s.length * 0.95) | 0].toFixed(1), 'ms  worst', s.at(-1).toFixed(0), 'ms  over 34ms:', s.filter((x) => x > 34).length, '/', s.length) }
stat('whole page', F); stat('hero 3D', F.filter((x) => x[0] < 4.4)); stat('cards 3D', F.filter((x) => x[0] >= 4.4 && x[0] < 8.4)); stat('dawn', F.filter((x) => x[0] >= 8.4 && x[0] < 10)); stat('day', F.filter((x) => x[0] >= 10 && x[0] < 15)); stat('dusk + download', F.filter((x) => x[0] >= 15))
console.log(await p.evaluate(() => [innerWidth, innerHeight, devicePixelRatio, document.querySelector('#gl').width / innerWidth]))
await b.close()
