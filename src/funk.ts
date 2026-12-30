import { schnorr } from '@noble/secp256k1'

/**
 * Ersatzweg, wenn Handy und Fernseher sich nicht direkt erreichen (Mobilfunk, strenge Netze):
 * Dieselben öffentlichen Vermittler, die auch den Verbindungsaufbau machen, reichen die Nachrichten weiter.
 * Alles ist mit einem Schlüssel aus dem Spielcode verschlüsselt, gespeichert wird dort nichts (flüchtige Ereignisse).
 * Die Vermittler vertragen nur wenige Nachrichten je Sekunde. Darum bündelt der Fernseher alle Handys in eine
 * Nachricht, und nur der neueste Stand zählt. Tempo und Verlust misst `node tools/funk-test.mjs`.
 */
export const RELAYS = ['nos.lol', 'relay.piazza.today', 'relay.agentry.com', 'testr.nymble.world', 'relay.flashapp.me'].map((x) => 'wss://' + x)
/** So viele Vermittler nutzt ein Handy gleichzeitig (Datenvolumen); der Fernseher ist auf allen. */
const PHONE_LINES = 2
const GAP = 350, KIND = 21931, GONE = 15000

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const utf = new TextEncoder()
const sha = async (t: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', utf.encode(t)))
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s) }
const un64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const pipe = async (b: Uint8Array, t: GenericTransformStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(t as never)).arrayBuffer())

/** Verschlüsselt und packt; das erste Byte sagt, ob gepackt wurde (ältere Handys können das nicht). */
export async function cipher(code: string) {
  const raw = await crypto.subtle.importKey('raw', utf.encode(code), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: utf.encode('die-quote-funk'), iterations: 150000 }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return {
    async seal(d: unknown) {
      let body = utf.encode(JSON.stringify(d)), z = 0
      if (typeof CompressionStream !== 'undefined') { body = await pipe(body, new CompressionStream('deflate')) as typeof body; z = 1 }
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const out = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body))
      const all = new Uint8Array(13 + out.length)
      all[0] = z; all.set(iv, 1); all.set(out, 13)
      return b64(all)
    },
    async open(s: string) {
      const a = un64(s)
      const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(1, 13) }, key, a.slice(13)))
      return JSON.parse(new TextDecoder().decode(a[0] ? await pipe(p, new DecompressionStream('deflate')) : p))
    },
  }
}

/** Leitungen zu den Vermittlern: senden auf allen offenen, doppelt Ankommendes fällt weiter oben heraus. */
function lines(topicIn: string, topicOut: string, max: number, got: (text: string) => void, opened: () => void) {
  const { secretKey, publicKey } = schnorr.keygen()
  const pubkey = hex(publicKey)
  const pool = [...RELAYS]
  if (max < pool.length) pool.sort(() => Math.random() - 0.5)
  const live = new Map<string, { ws: WebSocket; ready: boolean; rest: number }>()
  const wait = new Map<string, number>()
  let off = false
  const fill = () => {
    if (off) return
    for (const url of pool) {
      if (live.size >= max) return
      if (live.has(url) || (wait.get(url) ?? 0) > Date.now()) continue
      const ws = new WebSocket(url), x = { ws, ready: false, rest: 0 }
      live.set(url, x)
      let done = false
      const end = () => {
        if (done) return
        done = true
        clearTimeout(slow)
        live.delete(url)
        wait.set(url, Date.now() + (x.ready ? 2000 : 15000))
        try { ws.close() } catch { /* schon zu */ }
        fill()
      }
      const slow = setTimeout(() => { if (!x.ready) end() }, 6000)
      ws.onopen = () => { x.ready = true; ws.send(JSON.stringify(['REQ', 'dq', { kinds: [KIND], '#x': [topicIn], limit: 1 }])); opened() }
      ws.onclose = ws.onerror = end
      ws.onmessage = (e) => {
        let m: any
        try { m = JSON.parse(e.data) } catch { return }
        if (m[0] === 'EVENT' && typeof m[2]?.content === 'string') got(m[2].content)
        else if (m[0] === 'CLOSED') end()
        else if (m[0] === 'OK' && m[2] === false && /^rate-limited/.test(m[3] ?? '')) x.rest = Date.now() + 8000
      }
    }
  }
  fill()
  const again = setInterval(fill, 2000)
  return {
    async post(content: string) {
      const ev = { pubkey, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [['x', topicOut]], content }
      const id = await sha(JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]))
      const text = JSON.stringify(['EVENT', { ...ev, id: hex(id), sig: hex(await schnorr.signAsync(id, secretKey)) }])
      for (const x of live.values()) if (x.ready && x.rest < Date.now() && x.ws.readyState === 1) x.ws.send(text)
    },
    close() { off = true; clearInterval(again); for (const x of live.values()) x.ws.close() },
  }
}
const topics = async (code: string) => { const t = hex(await sha('die-quote-funk|' + code)); return { tv: t.slice(0, 32), phones: t.slice(32) } }

interface Ears { onData(d: any, from: string): void; onJoin?(id: string): void; onLeave?(id: string): void }

/** Seite des Fernsehers: `n` zählt hoch, `ok` bestätigt je Handy die letzte angekommene Nachricht. */
export function funkHost(code: string, h: Ears) {
  const seen = new Map<string, { at: number; n: number }>()
  const next = new Map<string, unknown>()
  let n = 0, acks = false, off = false, busy = false, close = () => {}
  let post: ((d: unknown) => Promise<void>) | null = null
  void Promise.all([cipher(code), topics(code)]).then(([c, t]) => {
    if (off) return
    const l = lines(t.tv, t.phones, RELAYS.length, (text) => void c.open(text).then((m) => {
      if (off || typeof m?.f !== 'string') return
      let x = seen.get(m.f)
      if (m.bye) { if (x) { seen.delete(m.f); next.delete(m.f); h.onLeave?.(m.f) } return }
      if (!x) { seen.set(m.f, (x = { at: 0, n: 0 })); h.onJoin?.(m.f) }
      x.at = Date.now()
      for (const [i, d] of m.q as [number, unknown][]) if (i > x.n) { x.n = i; acks = true; h.onData(d, m.f) }
      if (m.q.length) acks = true
    }).catch(() => { /* fremde oder kaputte Nachricht */ }), () => {})
    close = l.close
    post = async (d) => l.post(await c.seal(d))
  })
  const beat = setInterval(() => {
    const t = Date.now()
    for (const [id, x] of seen) if (t - x.at > GONE) { seen.delete(id); next.delete(id); h.onLeave?.(id) }
    if (!post || busy || (!next.size && !acks) || !seen.size) return
    busy = true
    const to = Object.fromEntries(next), ok = Object.fromEntries([...seen].map(([id, x]) => [id, x.n]))
    next.clear(); acks = false
    n = Math.max(t, n + 1)
    void post({ n, to, ok }).catch(() => {}).finally(() => { busy = false })
  }, GAP)
  return {
    has: (id: string) => seen.has(id),
    send(d: unknown, to?: string) { for (const id of seen.keys()) if (!to || to === id) next.set(id, d) },
    leave() { off = true; clearInterval(beat); close() },
  }
}

/** Seite des Handys: jede Nachricht geht so oft hinaus, bis der Fernseher sie bestätigt. */
export function funkPhone(code: string, h: Ears) {
  const me = hex(crypto.getRandomValues(new Uint8Array(6)))
  let q: [number, unknown][] = [], last = Date.now(), heard = 0, off = false, sent = 0, close = () => {}
  let post: ((d: unknown) => Promise<void>) | null = null
  const push = () => { sent = Date.now(); void post?.({ f: me, q }).catch(() => {}) }
  void Promise.all([cipher(code), topics(code)]).then(([c, t]) => {
    if (off) return
    const l = lines(t.phones, t.tv, PHONE_LINES, (text) => void c.open(text).then((m) => {
      if (off || !(m?.n > heard)) return
      const first = !heard
      heard = m.n
      const ok = m.ok?.[me]
      if (ok === undefined) return void (heard = first ? 0 : heard)
      q = q.filter(([i]) => i > ok)
      if (first) h.onJoin?.('funk')
      if (m.to?.[me]) h.onData(m.to[me], 'funk')
    }).catch(() => { /* fremde oder kaputte Nachricht */ }), () => push())
    close = l.close
    post = async (d) => l.post(await c.seal(d))
  })
  const beat = setInterval(() => { if (Date.now() - sent > (q.length ? 1300 : 4000)) push() }, 300)
  const bye = () => void post?.({ f: me, bye: 1 }).catch(() => {})
  addEventListener('pagehide', bye)
  return {
    send(d: unknown) { q.push([(last = Math.max(Date.now(), last + 1)), d]); push() },
    leave() { if (off) return; off = true; clearInterval(beat); removeEventListener('pagehide', bye); bye(); setTimeout(() => close(), 800) },
  }
}
