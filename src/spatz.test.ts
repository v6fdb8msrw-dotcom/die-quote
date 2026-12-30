import { describe, expect, it, vi } from 'vitest'
import { act, advance, flip, join, leftOver, newState, P, start, viewFor, type State } from './engine'
import { play } from './probe'
import { QUESTIONS } from './questions'

// Auf GitHub rechnen die Tests deutlich langsamer als hier
vi.setConfig({ testTimeout: 240000 })

const seeded = (n: number) => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32)
/** Bis zur falschen Antwort auf eine getippte normale Frage */
const wrong = (n = 5, seed = 3): [State, () => number] => {
  const s = newState({}, [], { length: 20, off: [], cards: false }), rng = seeded(seed)
  for (let i = 0; i < n; i++) join(s, 'p' + i, 'N' + i, '')
  start(s, 0, rng)
  s.slots = []
  for (let i = 0; i < 900; i++) {
    if (s.phase === 'answer' && s.r!.kind === 'normal' && QUESTIONS[s.r!.q].alt) break
    advance(s, 0, rng)
  }
  s.slots = [{ kind: 'spatz', at: 0 }]
  const q = QUESTIONS[s.r!.q]
  act(s, s.r!.who[0], { t: 'answer', text: q.alt![0] }, 0, rng)
  expect(s.phase).toBe('dreck')
  return [s, rng]
}
describe('Abstauber', () => {
  it('Schnellster nach Handyzeit antwortet, die Lösung bleibt bis zum Aufdecken geheim', () => {
    const [s, rng] = wrong(), [who, ...rest] = [s.r!.who[0], ...s.players.map((p) => p.id).filter((i) => i !== s.r!.who[0])], q = QUESTIONS[s.r!.q]
    expect(viewFor(s, rest[0], 0).r!.solution).toBe(null)
    expect(viewFor(s, rest[0], 0).r!.ok).toBe(null)
    advance(s, 0, rng)
    expect(s.phase).toBe('stoss')
    expect(act(s, who, { t: 'staub', ms: 100 }, 0, rng)).toBe(false)
    expect(act(s, rest[0], { t: 'staub', ms: 900 }, 0, rng)).toBe(true)
    expect(act(s, rest[1], { t: 'staub', ms: 700 }, 0, rng)).toBe(true)
    expect(s.until).toBe(500)
    advance(s, 500, rng)
    expect(s.spatz!.at).toBe(rest[1])
    expect(act(s, rest[0], { t: 'answer', text: q.a[0] }, 0, rng)).toBe(false)
    // falsch: gesperrt, die Antwort ist verbrannt, die anderen dürfen weiter
    const bad = q.alt![1]
    expect(viewFor(s, rest[1], 0).r!.opts).toBeNull()
    act(s, rest[1], { t: 'answer', text: bad }, 0, rng)
    expect(s.phase).toBe('stoss')
    expect(leftOver(s)).toBeNull()
    expect(act(s, rest[1], { t: 'staub', ms: 100 }, 0, rng)).toBe(false)
    act(s, rest[0], { t: 'staub', ms: 400 }, 0, rng)
    advance(s, 0, rng)
    act(s, rest[0], { t: 'answer', text: q.a[0] }, 0, rng)
    expect(s.phase).toBe('reveal')
    const { amt } = s.spatz!
    expect(amt).toBeGreaterThanOrEqual(100)
    advance(s, 0, rng)
    expect(s.r!.pays).toContainEqual({ pid: rest[0], delta: amt, text: 'abgestaubt', ok: true })
    expect(s.r!.pays.find((p) => p.pid === rest[1] && p.text === 'daneben gestaubt')!.delta).toBeLessThan(0)
    expect(s.spatz).toBeUndefined()
  })
  it('Zählt die erste Antwort nach Einspruch doch, bekommt der Abstauber nichts', () => {
    const [s, rng] = wrong(), id = s.players.find((p) => p.id !== s.r!.who[0])!.id
    advance(s, 0, rng)
    act(s, id, { t: 'staub', ms: 400 }, 0, rng)
    advance(s, 0, rng)
    act(s, id, { t: 'answer', text: QUESTIONS[s.r!.q].a[0] }, 0, rng)
    flip(s, s.r!.who[0], 0)
    advance(s, 0, rng)
    expect(s.r!.pays.some((p) => p.text === 'abgestaubt')).toBe(false)
  })
  it('Buzzert keiner, geht es normal weiter', () => {
    const [s, rng] = wrong()
    advance(s, 0, rng); advance(s, 0, rng)
    expect(s.phase).toBe('reveal')
    advance(s, 0, rng)
    expect(s.phase).toBe('payout')
    expect(P(s, s.r!.who[0]).chips).toBeLessThan(1000 * 50)
  })
  it('Kommt fast immer genau zweimal, nie öfter', () => {
    const all = Array.from({ length: 40 }, (_, i) => play(4 + (i % 6), [10, 15][i % 2], 500 + i * 77).dust)
    expect(Math.max(...all)).toBe(2)
    // Über 300 Partien gemessen sind es 97 bis 98 Prozent, bei nur 40 Partien schwankt das
    expect(all.filter((x) => x === 2).length).toBeGreaterThanOrEqual(36)
  }, 60000)
})
