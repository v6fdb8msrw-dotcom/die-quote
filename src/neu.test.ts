import { describe, expect, it, vi } from 'vitest'
import { act, advance, join, knows, newState, P, start, tick, viewFor, type State } from './engine'
import { options as opts, QUESTIONS } from './questions'

// Auf GitHub rechnen die Tests deutlich langsamer als hier
vi.setConfig({ testTimeout: 240000 })

const seeded = (n: number) => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32)
const game = (n: number, seed = 5, length = 20): [State, () => number] => {
  const s = newState({}, [], { length, off: [], cards: false }), rng = seeded(seed)
  for (let i = 0; i < n; i++) join(s, 'p' + i, 'N' + i, '')
  start(s, 0, rng)
  s.slots = []
  return [s, rng]
}
/** Bis zur ersten normalen Wette mit sichtbarer Frage vorspulen */
const toBet = (s: State, rng: () => number) => {
  for (let i = 0; i < 400 && !(s.phase === 'bet' && s.r?.kind === 'normal' && ['none', 'sturz'].includes(s.r.mod)); i++) advance(s, 0, rng)
  expect(s.phase).toBe('bet')
}

describe('Testament', () => {
  const will = (seed = 5): [State, () => number] => {
    const [s, rng] = game(4, seed)
    s.slots = [{ kind: 'testament', at: 0 }]
    for (let i = 0; i < 400 && s.phase !== 'testament'; i++) advance(s, 0, rng)
    expect(s.phase).toBe('testament')
    return [s, rng]
  }
  it('Der Lebenslauf enthält jede Lösung, und das Handy verrät vorher nichts', () => {
    for (let seed = 1; seed < 60; seed++) {
      const [s] = will(seed), t = s.testament!
      expect(t.lines.length).toBe(6)
      expect(new Set(t.qs.map((q) => q.q)).size).toBe(3)
      for (const q of t.qs) { expect(t.lines.filter((l) => l.includes(q.a[0])).length).toBeGreaterThan(0); expect(new Set(opts(q)).size).toBe(4) }
      expect(viewFor(s, 'p0', 0).testament).toMatchObject({ q: null, opts: [], right: null })
    }
  })
  it('Wer am meisten weiß, erbt; bei Gleichstand der Schnellste', () => {
    const [s, rng] = will()
    advance(s, 0, rng)
    const before = P(s, 'p2').chips
    for (let n = 0; n < 3; n++) {
      expect(s.phase).toBe('erbe')
      const q = s.testament!.qs[n]
      expect(act(s, 'p0', { t: 'erbe', n: n + 1, text: q.a[0], ms: 1 }, 0, rng)).toBe(false)
      act(s, 'p0', { t: 'erbe', n, text: n ? q.a[0] : q.opts![0], ms: 300 }, 0, rng)
      act(s, 'p1', { t: 'erbe', n, text: q.a[0], ms: 5000 }, 0, rng)
      act(s, 'p2', { t: 'erbe', n, text: q.a[0], ms: 3000 }, 0, rng)
      expect(viewFor(s, 'p2', 0).testament!.right).toBe(null)
      advance(s, 0, rng); advance(s, 0, rng)
    }
    expect(s.phase).toBe('erbt')
    expect(s.testament!.heir).toBe('p2')
    expect(knows(s, 'p0').n).toBe(2)
    expect(P(s, 'p2').chips - before).toBe(s.testament!.amt)
    expect(s.testament!.amt).toBeGreaterThanOrEqual(600)
    advance(s, 0, rng)
    expect(s.testament).toBeUndefined()
  })
  it('Weiß keiner etwas, erbt keiner', () => {
    const [s, rng] = will()
    const sum = s.players.reduce((a, p) => a + p.chips, 0)
    for (let i = 0; i < 7; i++) advance(s, 0, rng)
    expect(s.phase).toBe('erbt')
    expect(s.testament!.heir).toBe(null)
    expect(s.players.reduce((a, p) => a + p.chips, 0)).toBe(sum)
  })
})

describe('Papagei', () => {
  it('plaudert einen echten Einsatz aus, solange noch jemand setzen kann, und nur einmal', () => {
    const [s, rng] = game(6)
    s.slots = [{ kind: 'papagei', at: 0 }]
    toBet(s, rng)
    s.until = 4000; s.total = 30000
    expect(s.papagei).toEqual({ at: null })
    const ids = s.players.map((p) => p.id).filter((i) => i !== s.r!.who[0]), on = s.r!.who[0]
    act(s, ids[0], { t: 'pass' }, 0, rng)
    act(s, ids[1], { t: 'bet', on, side: 'no', amt: 50 }, 0, rng)
    expect(s.papagei!.at).toBe(null)
    act(s, ids[2], { t: 'bet', on, side: 'yes', amt: 70 }, 0, rng)
    expect([ids[1], ids[2]]).toContain(s.papagei!.at)
    expect(s.until).toBeGreaterThanOrEqual(15000)
    expect(s.slots).toEqual([])
    const at = s.papagei!.at
    act(s, ids[3], { t: 'bet', on, side: 'yes', amt: 70 }, 0, rng)
    expect(s.papagei!.at).toBe(at)
    act(s, ids[4], { t: 'bet', on, side: 'yes', amt: 70 }, 0, rng)
    expect(s.phase).toBe('lift')
    for (let i = 0; i < 8; i++) advance(s, 0, rng)
    toBet(s, rng)
    expect(s.papagei).toBeUndefined()
  })
  it('kommt etwa in jeder zweiten Partie und nie zweimal', () => {
    let n = 0
    for (let i = 0; i < 300; i++) {
      const s = newState(); for (let k = 0; k < 5; k++) join(s, 'p' + k, 'N' + k, '')
      start(s, 0, seeded(i * 7919 + 3))
      const c = s.slots!.filter((x) => x.kind === 'papagei').length
      expect(c).toBeLessThan(2); n += c
    }
    expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190)
  })
})

it('Der Dümmste fliegt: bis vier Leute drei Leben, bis sechs zwei, ab sieben eins', () => {
  for (const [n, lives] of [[3, 3], [4, 3], [5, 2], [6, 2], [7, 1], [9, 1], [10, 1]]) {
    const [s, rng] = game(n)
    for (let i = 0; i < 3000 && s.r?.kind !== 'dumm'; i++) advance(s, 0, rng)
    expect(s.r!.kind).toBe('dumm')
    expect(s.players.every((p) => p.lives === lives)).toBe(true)
  }
})

it('Uhu: Für die Vision zählt die eigentliche Frage, nicht „Doppelt oder nichts“', () => {
  const [s, rng] = game(4)
  toBet(s, rng)
  const id = s.r!.who[0]
  s.uhu = { see: [], n: s.plan[s.idx].n, open: false, block: {}, picks: {}, base: {}, got: {}, ok: [], out: {} }
  for (let i = 0; i < 5 && s.phase !== 'answer'; i++) advance(s, 0, rng)
  act(s, id, { t: 'answer', text: QUESTIONS[s.r!.q].a[0] }, 0, rng)
  for (let i = 0; i < 5 && s.phase !== 'double'; i++) advance(s, 0, rng)
  expect(s.phase).toBe('double')
  act(s, id, { t: 'double', yes: true }, 0, rng)
  act(s, id, { t: 'answer', text: 'Quatsch' }, 0, rng)
  const u = s.uhu
  for (let i = 0; i < 3; i++) advance(s, 0, rng)
  expect(u.got[id]).toBe(true)
  tick(s, 0, rng)
})
