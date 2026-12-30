import { acceptMiss, act, flip, join, newState, start, advance, tick, togglePause, viewFor, START_CHIPS, type Msg, type Settings, type State, type Stats } from './engine'
import { botStep } from './bots'
import { connect, newCode, type Link } from './net'
import { sfx } from './sound'

/** Hauptgerät: hält den Spielstand, lässt die Uhr laufen und bedient die Handys. */

const params = new URLSearchParams(location.search)
const BOTS = Math.min(10, Number(params.get('bots')) || 0)
const SPEED = Number(params.get('speed')) || 1
const rng = Math.random

const load = <T,>(k: string, d: T, store: Storage = localStorage): T => {
  try {
    return JSON.parse(store.getItem('diequote.' + k) ?? 'null') ?? d
  } catch {
    return d
  }
}
const save = (k: string, v: unknown, store: Storage = localStorage) => {
  try {
    store.setItem('diequote.' + k, JSON.stringify(v))
  } catch {
    // Speicher voll oder gesperrt: Spiel läuft trotzdem weiter
  }
}

let offset = 0
const began = Date.now()
/** Spielzeit (zum Testen beschleunigbar) */
export const now = () => began + (Date.now() - began) * SPEED + offset
const fresh = (): State => ({ ...newState(load<Stats>('stats', {}), load<number[]>('used8', []), load<Settings | undefined>('settings', undefined)), cast: load<State['cast']>('cast', undefined) })

export let code = ''
let s: State = fresh()
let link: Link | null = null
/** Verbindung → Spieler-ID */
const peers = new Map<string, string>()
const bots: string[] = []
const listeners = new Set<() => void>()
let snap = { s, v: 0 }
export const subscribe = (f: () => void) => (listeners.add(f), () => void listeners.delete(f))
export const getSnap = () => snap

function push(peer?: string) {
  if (!link) return
  const t = now()
  for (const [id, pid] of peers) if (!peer || peer === id) link.send({ v: viewFor(s, pid || null, t) }, id)
}
function changed() {
  snap = { s, v: snap.v + 1 }
  listeners.forEach((f) => f())
  push()
  if (!BOTS) save('game8', { code, s, at: now() }, sessionStorage)
}
let lastPhase = ''
function afterStep() {
  const key = s.phase + s.seq
  if (key === lastPhase) return
  lastPhase = key
  if (s.phase === 'final') save('stats', s.stats)
  if (s.phase !== 'lobby') { save('used8', s.used); save('cast', s.cast) }
}

export function boot() {
  if (code) return
  const old = BOTS ? null : load<{ code: string; s: State; at: number } | null>('game8', null, sessionStorage)
  if (old?.s) {
    code = old.code
    s = old.s
    s.players.forEach((p) => (p.online = false))
    // Nach dem Neuladen angehalten weitermachen
    if (s.until !== null && s.pausedLeft === null) s.pausedLeft = Math.max(0, s.until - old.at)
  } else code = newCode()
  for (let i = 0; i < BOTS; i++) {
    const id = 'bot' + i
    bots.push(id)
    join(s, id, ['Max', 'Lena', 'Jonas', 'Emre', 'Sophie', 'Ben', 'Mia', 'Paul', 'Nico', 'Zoe'][i], '')
  }
  link = connect(code, {
    onJoin: (id) => {
      if (!peers.has(id)) peers.set(id, '')
      push(id)
    },
    onLeave: (id) => {
      const pid = peers.get(id)
      peers.delete(id)
      s.waiting = s.waiting?.filter((x) => x.id !== pid || [...peers.values()].includes(x.id))
      const p = s.players.find((x) => x.id === pid)
      if (p && ![...peers.values()].includes(p.id)) {
        p.online = false
        changed()
      }
    },
    onData: (d, from) => {
      const m = d?.m as Msg | undefined
      if (!m) return
      if (m.t === 'hello') {
        const pid = join(s, String(d.id).slice(0, 40), String(m.name), /^data:image\/jpeg;base64,/.test(m.photo) && m.photo.length < 60000 ? m.photo : '')
        peers.set(from, pid ?? '')
        if (!pid) link!.send({ err: [...s.players, ...(s.waiting ?? [])].length >= 10 ? 'Der Tisch ist voll. Warst du schon dabei? Dann nimm deinen alten Namen.' : 'Der Name ist schon vergeben.' }, from)
        else sfx.join()
        return changed()
      }
      const pid = peers.get(from)
      if (pid && act(s, pid, m, now(), rng)) {
        if (m.t === 'bet' || m.t === 'selfStake' || m.t === 'bid') sfx.chips()
        if (m.t === 'buzz') sfx.buzz()
        if (m.t === 'kampf') sfx.chips()
        if (m.t === 'dieb' || m.t === 'omen' || m.t === 'verhoer' || m.t === 'erbe') sfx.clink()
        if (m.t === 'answer' && s.phase === 'heiss' && s.nade?.last) (s.nade.last.ok ? sfx.right : s.nade.last.dup ? sfx.tick : sfx.wrong)()
        if (s.phase === 'blitz' && m.t === 'answer') (s.r!.last!.ok ? sfx.right : sfx.wrong)()
        if (s.r?.kind === 'liste' && m.t === 'answer') (s.r.last!.dup ? sfx.tick : s.r.last!.ok ? sfx.right : sfx.wrong)()
        afterStep()
        changed()
      }
    },
  }, true)
  setInterval(() => {
    const t = now()
    let c = tick(s, t, rng)
    if (bots.length && s.pausedLeft === null) c = botStep(s, bots, t, rng, 0.06 * SPEED) || c
    if (c) {
      afterStep()
      changed()
    }
  }, 150)
  // Handys regelmäßig auffrischen, falls eine Nachricht verloren ging
  setInterval(() => push(), 4000)
  changed()
}

export const host = {
  start() {
    start(s, now(), rng)
    afterStep()
    changed()
  },
  settings(x: Partial<Settings>) {
    Object.assign(s.settings, x)
    save('settings', s.settings)
    changed()
  },
  kick(id: string) {
    if (s.phase !== 'lobby') return
    s.players = s.players.filter((p) => p.id !== id)
    for (const [k, v] of peers) if (v === id) peers.set(k, '')
    changed()
  },
  pause() {
    togglePause(s, now())
    changed()
  },
  skip() {
    if (s.pausedLeft !== null) togglePause(s, now())
    advance(s, now(), rng)
    afterStep()
    changed()
  },
  /** Der Topf ist oben aus dem Bild: weiter */
  lifted() {
    if (s.phase === 'lift' && s.pausedLeft === null) host.skip()
  },
  accept() {
    acceptMiss(s, now(), rng)
    changed()
  },
  flip(id: string) {
    flip(s, id, now())
    changed()
  },
  /** Zurück an den Tisch: gleiche Leute, neue Quoten. */
  again() {
    const players = [...s.players, ...(s.waiting ?? [])].filter((p) => p.online)
    const n = fresh()
    // Damit nächstes Mal bevorzugt auftritt, wer heute gefehlt hat
    n.cast = s.cast
    n.players = players.map((p) => ({ ...p, chips: START_CHIPS, loans: [], lives: 0, bets: 0, hits: 0, answered: 0, right: 0 }))
    s = n
    changed()
  },
}
