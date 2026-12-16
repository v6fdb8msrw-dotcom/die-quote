
/**
 * Verbindung zwischen Fernseher und Handys: direkt per WebRTC (Trystero, kostenlose öffentliche
 * Nostr-Relays nur für den Verbindungsaufbau). Es wird nirgends etwas gespeichert.
 * Läuft das Spiel auf dem eigenen Rechner (Dev-Server), reicht der Server die Nachrichten im WLAN weiter,
 * dann ist gar kein Internet nötig.
 * Mit ?net=local läuft alles über BroadcastChannel: zum Testen in mehreren Tabs desselben Browsers.
 */
export interface Link {
  send(data: unknown, to?: string): void
  leave(): void
}
interface Handlers {
  onData(data: any, from: string): void
  onJoin?(id: string): void
  onLeave?(id: string): void
}
const params = new URLSearchParams(location.search)
export const LOCAL = params.get('net') === 'local'
const APP = 'die-quote-v1'

declare const __LAN__: string
const HOT = import.meta.hot
/** Adresse für den QR-Code: auf dem eigenen Rechner die WLAN-Adresse statt „localhost“ */
export const joinBase = () => {
  const u = new URL(location.href)
  if (HOT && !LOCAL && __LAN__ && ['localhost', '127.0.0.1'].includes(u.hostname)) u.hostname = __LAN__
  return u.toString()
}

/** Gemeinsames Protokoll für Tabs (BroadcastChannel) und WLAN (Dev-Server). */
function relay(h: Handlers, post: (m: object) => void): { link: Link; take: (m: any) => void } {
  const me = Math.random().toString(36).slice(2)
  const seen = new Map<string, number>()
  const meet = (id: string) => {
    const fresh = !seen.has(id)
    seen.set(id, Date.now())
    if (fresh) h.onJoin?.(id)
  }
  const drop = (id: string) => { if (seen.delete(id)) h.onLeave?.(id) }
  const say = (kind: string, to?: string, data?: unknown) => post({ from: me, to, kind, data })
  const take = ({ from, to, kind, data }: any) => {
    if (from === me || (to && to !== me)) return
    if (kind === 'hi') { say('yo', from); seen.delete(from); meet(from) }
    else if (kind === 'bye') drop(from)
    // „still da“ von jemandem, der als weg galt: beide Seiten begrüßen sich neu
    else if (kind === 'ping' && !seen.has(from)) say('hi', from)
    else { meet(from); if (kind === 'data') h.onData(data, from) }
  }
  say('hi')
  const beat = setInterval(() => {
    say('ping')
    const t = Date.now()
    for (const [id, at] of seen) if (t - at > 12000) drop(id)
  }, 3000)
  const bye = () => say('bye')
  addEventListener('pagehide', bye)
  return { take, link: { send: (data, to) => say('data', to, data), leave: () => { clearInterval(beat); removeEventListener('pagehide', bye); bye() } } }
}

export function connect(code: string, h: Handlers): Link {
  if (LOCAL) {
    const ch = new BroadcastChannel(APP + code)
    const r = relay(h, (m) => ch.postMessage(m))
    ch.onmessage = (e) => r.take(e.data)
    return { ...r.link, leave: () => { r.link.leave(); ch.close() } }
  }
  if (HOT) {
    const r = relay(h, (m) => HOT.send('dq', { code, m }))
    const on = (d: any) => { if (d.code === code) r.take(d.m) }
    HOT.on('dq', on)
    return { ...r.link, leave: () => { r.link.leave(); HOT.off('dq', on) } }
  }
  let off = false
  const ready = import('trystero').then(({ joinRoom }) => {
    const room = joinRoom({ appId: APP, password: 'dq-' + code }, 'room-' + code)
    const action = room.makeAction('d')
    action.onMessage = (data: unknown, meta: { peerId: string }) => { if (!off) h.onData(data, meta.peerId) }
    room.onPeerJoin = (id: string) => h.onJoin?.(id)
    room.onPeerLeave = (id: string) => h.onLeave?.(id)
    return { room, action }
  })
  return {
    send: (data, to) => void ready.then(({ action }) => action.send(data as never, (to ? { target: to } : undefined) as never)),
    leave: () => { off = true; void ready.then(({ room }) => room.leave()) },
  }
}

export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')
