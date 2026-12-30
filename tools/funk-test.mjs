// Misst, welche Nostr-Vermittler genug Nachrichten schnell genug weiterreichen. Aufruf: node tools/funk-test.mjs [Adressen]
import { schnorr } from '@noble/secp256k1'
import { readFileSync } from 'fs'
import { createHash, randomBytes } from 'crypto'
const src = readFileSync(new URL('../node_modules/@trystero-p2p/nostr/dist/index.mjs', import.meta.url), 'utf8')
const all = process.argv.length > 2 ? process.argv.slice(2) : [...src.slice(src.indexOf('defaultRelayUrls = [')).split(']')[0].matchAll(/"([^"]+)"/g)].map((m) => m[1])
const N = Number(process.env.N ?? 24), GAP = Number(process.env.GAP ?? 500), SIZE = Number(process.env.SIZE ?? 6000)
const hex = (b) => Buffer.from(b).toString('hex')
async function probe(host) {
  const topic = hex(randomBytes(16)), { secretKey, publicKey } = schnorr.keygen(), kind = 21234
  return new Promise((done) => {
    const lag = [], sent = new Map(); let why = '', open = 0
    const t0 = Date.now(), a = new WebSocket('wss://' + host), b = new WebSocket('wss://' + host)
    const end = () => { a.close(); b.close(); lag.sort((x, y) => x - y); done({ host, ok: lag.length, open, mid: lag[lag.length >> 1], max: lag.at(-1), why }) }
    const timer = setTimeout(end, 6000 + N * GAP + 3000)
    a.onerror = b.onerror = () => { why ||= 'keine Verbindung'; clearTimeout(timer); end() }
    b.onmessage = (e) => { const m = JSON.parse(e.data); if (m[0] === 'EVENT') { const n = m[2].content.split('|')[0]; if (sent.has(n)) lag.push(Date.now() - sent.get(n)) } else if (m[0] === 'CLOSED') why ||= m[2] }
    a.onmessage = (e) => { const m = JSON.parse(e.data); if (m[0] === 'OK' && !m[2]) why ||= String(m[3]).slice(0, 60); if (m[0] === 'NOTICE') why ||= String(m[1]).slice(0, 60) }
    b.onopen = () => b.send(JSON.stringify(['REQ', 'x', { kinds: [kind], since: Math.floor(Date.now() / 1000) - 5, '#x': [topic] }]))
    a.onopen = async () => {
      open = Date.now() - t0
      await new Promise((r) => setTimeout(r, 1500))
      for (let i = 0; i < N && a.readyState === 1; i++) {
        const ev = { kind, tags: [['x', topic]], created_at: Math.floor(Date.now() / 1000), content: i + '|' + randomBytes(SIZE * 0.75).toString('base64'), pubkey: hex(publicKey) }
        const id = createHash('sha256').update(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content])).digest()
        ev.id = hex(id); ev.sig = hex(await schnorr.signAsync(id, secretKey))
        sent.set(String(i), Date.now()); a.send(JSON.stringify(['EVENT', ev]))
        await new Promise((r) => setTimeout(r, GAP))
      }
    }
  })
}
const res = []
for (let i = 0; i < all.length; i += 12) res.push(...await Promise.all(all.slice(i, i + 12).map(probe)))
res.sort((x, y) => y.ok - x.ok || x.mid - y.mid)
for (const r of res) console.log(`${r.ok}/${N}`.padEnd(8), String(r.mid ?? '-').padStart(5), String(r.max ?? '-').padStart(6), 'ms ', r.host, r.why)
process.exit(0)
