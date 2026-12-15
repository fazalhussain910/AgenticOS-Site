// Keeps the download facts in step with the ISO behind the permanent link (see api/release.js).
// Without an answer the page keeps the facts written in index.html.
const NBSP = '\u00a0'

export async function initRelease() {
  const r = await fetch('/api/release').then((x) => (x.ok ? x.json() : null)).catch(() => null)
  if (!r) return
  const sha = document.getElementById('sha')
  if (!r.tag) {
    sha.textContent = 'Being updated. Please check again in a few hours.'
    sha.parentElement.querySelector('button').hidden = true
    return
  }
  const date = new Date(r.date + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const facts = { version: 'v' + r.version, size: (r.size / 2 ** 30).toFixed(1) + NBSP + 'GB', date: date.replaceAll(' ', NBSP) }
  for (const el of document.querySelectorAll('[data-fact]')) el.textContent = facts[el.dataset.fact]
  sha.textContent = r.sha
  const mirror = document.getElementById('mirror')
  if (mirror.href.endsWith(r.tag)) return
  mirror.href = `https://github.com/fazalhussain910/HybraOS/releases/tag/${r.tag}`
  // The built-in torrent belongs to the built-in release; newer ones use the permanent page's torrent
  document.getElementById('torrent').href = 'https://archive.org/download/hybra-os/hybra-os_archive.torrent'
}
