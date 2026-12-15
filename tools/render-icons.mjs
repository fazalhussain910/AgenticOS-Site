// Makes every icon size from the files of tools/logo.mjs: node tools/render-icons.mjs
import sharp from 'sharp'
import fs from 'fs'
const small = fs.readFileSync('public/favicon.svg', 'utf8'), svg = fs.readFileSync('tools/src/icon.svg', 'utf8')
const png = (n, s = n > 48 ? svg : small) => sharp(Buffer.from(s), { density: 72 * Math.max(1, n / 48) }).resize(n, n).png({ compressionLevel: 9 }).toBuffer()
for (const n of [48, 96, 192, 512]) fs.writeFileSync(`public/icon-${n}.png`, await png(n))
fs.writeFileSync('public/apple-touch-icon.png', await png(180, svg.replace(' rx="20"', ''))) // Apple rounds the corners itself
// favicon.ico holding 16, 32 and 48 px PNGs
const sizes = [16, 32, 48], imgs = await Promise.all(sizes.map((n) => png(n)))
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let at = head.length
sizes.forEach((n, i) => {
  const o = 6 + i * 16
  head.writeUInt8(n, o)
  head.writeUInt8(n, o + 1)
  head.writeUInt16LE(1, o + 4)
  head.writeUInt16LE(32, o + 6)
  head.writeUInt32LE(imgs[i].length, o + 8)
  head.writeUInt32LE(at, o + 12)
  at += imgs[i].length
})
fs.writeFileSync('public/favicon.ico', Buffer.concat([head, ...imgs]))
