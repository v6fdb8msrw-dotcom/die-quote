import { beforeAll, expect, it, vi } from 'vitest'
import { act, advance, join, newState, start, tick, viewFor, LENGTHS } from './engine'
import { botStep } from './bots'

// Die 3D-Bühne braucht einen echten Browser
vi.mock('./pub/stage', () => ({ Stage: class {} }))
vi.mock('./pub/casino', () => ({ ROLL: 5 }))

const seeded = (n: number) => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32)
beforeAll(() => {
  const store = { getItem: () => null, setItem: () => {} }
  vi.stubGlobal('location', { search: '', href: 'http://localhost/', pathname: '/', hostname: 'localhost' })
  vi.stubGlobal('localStorage', store); vi.stubGlobal('sessionStorage', store)
  vi.useFakeTimers({ toFake: ['Date'] })
})
/** Jede Anzeige auf Fernseher und Handy in jeder Lage einmal zeichnen: kein Absturz, kein „undefined“ oder „NaN“ im Text */
it('Anzeigen: Fernseher und Handys zeichnen jede Lage fehlerfrei', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { Center } = await import('./Tv'), { Panel } = await import('./Phone')
  const bad = new Map<string, number>(), phases = new Set<string>()
  const see = (where: string, f: () => string) => {
    let why = ''
    try {
      const t = f().replace(/<[^>]*>/g, ' ')
      why = t.match(/.{0,40}(undefined|NaN|\[object|(?<![„a-zäöü])null).{0,20}/)?.[0] ?? ''
    } catch (e) { why = (e as Error).message }
    if (why) bad.set(where + ': ' + why, (bad.get(where + ': ' + why) ?? 0) + 1)
  }
  for (let seed = 1; seed <= 90; seed++) {
    const rng = seeded(seed * 31), n = 2 + (seed % 9), s = newState({}, [], { length: LENGTHS[seed % 4][0], off: [] })
    for (let i = 0; i < n; i++) join(s, 'p' + i, 'Name' + i, '')
    start(s, 0, rng)
    let t = 0, key = ''
    while (s.phase !== 'final' && t < 6e7) {
      t += 1000
      tick(s, t, rng); botStep(s, s.players.filter((p) => p.online).map((p) => p.id), t, rng, 0.25)
      const p = s.players[Math.floor(rng() * n)]
      if (rng() < 0.01) p.online = false
      if (!p.online && rng() < 0.1) join(s, p.id, p.name, '')
      if (rng() < 0.01) advance(s, t, rng)
      if (rng() < 0.02) act(s, p.id, { t: 'override' }, t, rng)
      const k = s.phase + s.seq
      if (k === key && rng() > 0.08) continue
      key = k
      const what = `${s.phase}/${s.r?.kind ?? ''}`
      phases.add(s.phase)
      see('TV ' + what, () => renderToStaticMarkup(<Center s={s} />))
      for (const q of s.players) { const v = viewFor(s, q.id, t); see('Handy ' + what, () => renderToStaticMarkup(<Panel v={v} me={v.players.find((x) => x.id === q.id)!} ask={() => {}} />)) }
    }
  }
  console.log(phases.size, 'Phasen gezeichnet')
  expect([...bad].map(([k, x]) => `${x}x ${k}`)).toEqual([])
}, 300000)
