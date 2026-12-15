// The one source of the logo. Writes every SVG and puts it into the pages: node tools/logo.mjs
import fs from 'fs'

const f = (n) => +n.toFixed(2)
/** One closed ribbon that draws an H. `gap` is the space left where a strand goes under another. */
export function helix({ w = 10.6, gap = 1.4, shade = true, id = 'hx', flat } = {}) {
  const up = f(48 - (w + gap) / 2), dn = f(48 + (w + gap) / 2)
  const left = 'M13 27C10 6 34.5 6 34.5 25V71C34.5 90 10 90 13 69', right = 'M83 27C86 6 61.5 6 61.5 25V71C61.5 90 86 90 83 69'
  const dip = `M13 27C14.5 ${dn - 14} 29 ${dn} 48 ${dn}S81.5 ${dn - 14} 83 27`, arch = `M13 69C14.5 ${up + 14} 29 ${up} 48 ${up}S81.5 ${up + 14} 83 69`
  const core = {
    dl: `M17.5 37.5C23 46.5 34 ${dn} 48 ${dn}`, dr: `M48 ${dn}C62 ${dn} 73 46.5 78.5 37.5`,
    al: `M17.5 58.5C23 49.5 34 ${up} 48 ${up}`, ar: `M48 ${up}C62 ${up} 73 49.5 78.5 58.5`,
  }
  const path = (d, width = w, more = '') => `<path d="${d}" stroke-width="${f(width)}"${more}/>`
  const cut = (n, ...d) => `<mask id="${id}${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="96"><path fill="#fff" d="M0 0h96v96H0z"/><g fill="none" stroke="#000">${d.map((v) => path(v, w + gap * 2)).join('')}</g></mask>`
  const c = flat || `url(#${id}c)`
  const round = ' stroke-linecap="round"'
  return `<defs>${flat ? '' : `<linearGradient id="${id}c" gradientUnits="userSpaceOnUse" x1="10" y1="14" x2="86" y2="82"><stop stop-color="#34E3C0"/><stop offset=".3" stop-color="#3DC8F5"/><stop offset=".58" stop-color="#5C6CF0"/><stop offset="1" stop-color="#B35CF6"/></linearGradient>`}${
    shade ? `<linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="25" x2="0" y2="71"><stop stop-color="#0B1050" stop-opacity="0"/><stop offset=".3" stop-color="#0B1050" stop-opacity=".45"/><stop offset=".7" stop-color="#0B1050" stop-opacity=".45"/><stop offset="1" stop-color="#0B1050" stop-opacity="0"/></linearGradient>` : ''
  }${cut(1, ...Object.values(core))}${cut(2, core.al)}${cut(3, core.dr)}</defs><g fill="none" stroke="${c}"><g mask="url(#${id}1)">${path(left, w, round)}${path(right, w, round)}${
    shade ? `<g stroke="url(#${id}s)">${path('M34.5 25V71')}${path('M61.5 25V71')}</g>` : ''
  }</g><g mask="url(#${id}2)">${path(dip)}</g><g mask="url(#${id}3)">${path(arch)}</g></g>`
}
const X = 'xmlns="http://www.w3.org/2000/svg"'
const small = { w: 11, gap: 2.8, shade: false } // reads better below 48 px
const file = (body, size = 1024) => `<svg ${X} viewBox="4 4 88 88" width="${size}" height="${size}">${body}</svg>\n`
const icon = (body) => `<svg ${X} viewBox="0 0 96 96"><rect width="96" height="96" rx="20" fill="#07080D"/><g transform="translate(48 48) scale(.8) translate(-48 -48)">${body}</g></svg>\n`

const brand = process.argv[2] // optional folder for the files to hand out
fs.writeFileSync('public/favicon.svg', icon(helix(small)))
fs.writeFileSync('tools/src/icon.svg', icon(helix()))
for (const [page, id] of [['index.html', 'i-logo'], ['tools/src/art.html', 'logo']]) {
  const s = fs.readFileSync(page, 'utf8')
  fs.writeFileSync(page, s.replace(new RegExp(`<symbol id="${id}".*?</symbol>`, 's'), () => `<symbol id="${id}" viewBox="5 5 86 86">${helix(page === 'index.html' ? { w: 10.8, gap: 2.2, shade: false } : {})}</symbol>`))
}
if (brand) {
  fs.mkdirSync(brand, { recursive: true })
  const out = { 'hybra-os-logo': file(helix()), 'hybra-os-logo-small': file(helix(small)), 'hybra-os-logo-white': file(helix({ gap: 2.2, shade: false, flat: '#FFFFFF' })), 'hybra-os-logo-black': file(helix({ gap: 2.2, shade: false, flat: '#07080D' })), 'hybra-os-app-icon': icon(helix()) }
  for (const [n, s] of Object.entries(out)) fs.writeFileSync(`${brand}/${n}.svg`, s)
}
