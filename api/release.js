// Vercel function: which release is behind the permanent ISO link right now?
// A GitHub release appears hours before archive.org has the same ISO, so "the newest release" can be the
// wrong hash. The release whose parts add up to exactly the size of the live ISO is the right one.
const ISO = 'https://archive.org/download/hybra-os/hybra-os-live-amd64.iso'
const REPO = 'https://github.com/fazalhussain910/HybraOS'
const RAW = 'https://raw.githubusercontent.com/fazalhussain910/HybraOS'
const FILE = 'hybra-os-live-amd64.iso'

export async function findRelease(get = fetch) {
  const ask = (url, method = 'GET') => get(url, { method, signal: AbortSignal.timeout(8000) })
  const text = async (url) => {
    const r = await ask(url)
    if (!r.ok) throw new Error(`${r.status} ${url}`)
    return r.text()
  }
  // Size of a file, or 0 when it does not exist. Anything else is a failure, not an answer.
  const size = async (url) => {
    const r = await ask(url, 'HEAD')
    if (r.status === 404) return 0
    const n = Number(r.headers.get('content-length'))
    if (!r.ok || !n) throw new Error(`${r.status} ${url}`)
    return n
  }

  const [live, feed] = await Promise.all([size(ISO), text(`${REPO}/releases.atom`)])
  if (!live) throw new Error('the ISO is not there')
  const tags = [...new Set(feed.match(/iso-\d{8}-\d{4}/g))]
  for (const tag of tags) {
    const base = `${REPO}/releases/download/${tag}/${FILE}`
    const parts = await Promise.all([...Array(8).keys()].map((i) => size(`${base}.part0${i}`)))
    const total = parts.reduce((a, b) => a + b)
    if (total !== live) continue
    const [sum, script] = await Promise.all([text(`${base}.sha256`), text(`${RAW}/${tag}/files/system/usr/bin/hybra`)])
    const sha = sum.match(/\b[0-9a-f]{64}\b/)?.[0]
    const version = script.match(/^VERSION="([\d.]+)"/m)?.[1]
    if (!sha || !version) throw new Error(`incomplete release ${tag}`)
    return { tag, version, sha, size: live, date: tag.replace(/iso-(\d{4})(\d\d)(\d\d).*/, '$1-$2-$3') }
  }
  return { tag: null, size: live } // an ISO without a matching release: its hash is not known
}

export async function GET() {
  try {
    return Response.json(await findRelease(), { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=300' } })
  } catch (err) {
    console.error(err)
    return Response.json(null, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } }) // the page keeps its built-in facts
  }
}
