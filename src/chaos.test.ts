import { expect, it, vi } from 'vitest'
import { act, advance, flip, join, newState, start, tick, togglePause, viewFor, LENGTHS, type Msg, type State } from './engine'
import { botStep } from './bots'

// Auf GitHub rechnen die Tests deutlich langsamer als hier
vi.setConfig({ testTimeout: 240000 })

const seeded = (n: number) => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32)
const junk: Msg[] = [
  { t: 'answer', text: 'Quatsch' }, { t: 'answer', text: '', n: 1 }, { t: 'bet', on: 'p0', side: 'yes', amt: 1e9 }, { t: 'bet', on: 'nix', side: 'no', amt: 20 }, { t: 'loan' }, { t: 'loan', big: true }, { t: 'pass' }, { t: 'override' },
  { t: 'shoot', pid: 'p1' }, { t: 'bar', pid: 'p2' }, { t: 'double', yes: true }, { t: 'hit' }, { t: 'stand' }, { t: 'table', bets: { red: 50 } }, { t: 'table', bets: { constructor: 50 } as never }, { t: 'omen', n: 7 }, { t: 'omen', n: 0 },
  { t: 'koffer', yes: true }, { t: 'verhoer', text: 'x', ms: NaN }, { t: 'dieb', pid: 'weg' }, { t: 'buzz' }, { t: 'vote', pid: 'p0' }, { t: 'weiter', yes: true }, { t: 'bid', amt: NaN }, { t: 'selfStake', amt: -5 }, { t: 'wahl', n: 9 }, { t: 'read' }, { t: 'poll', pid: 'p1' }, { t: 'lie', text: ' . ' }, { t: 'kampf', on: 1, amt: 1e8 },
]
/** Wo in der Ansicht eine kaputte Zahl steckt */
const broken = (x: unknown, at = ''): string => (typeof x === 'number' ? (Number.isFinite(x) ? '' : at) : x && typeof x === 'object' ? Object.entries(x).map(([k, y]) => broken(y, at + '.' + k)).find(Boolean) ?? '' : '')
/** Alles, was an einem echten Abend schiefgeht: Handys fallen aus, kommen wieder, Leute steigen spät ein, jemand pausiert oder drückt „Weiter“, und es kommt Unsinn an. */
it('Chaos: Das Spiel stürzt nie ab, bleibt nie hängen, und jedes Handy bekommt immer eine gültige Ansicht', () => {
  const bad = new Map<string, number>()
  for (let seed = 1; seed <= 80; seed++) {
    const rng = seeded(seed * 97), n = 2 + (seed % 9)
    const s: State = newState({}, [], { length: LENGTHS[seed % 4][0], off: [], cards: seed % 3 > 0 })
    for (let i = 0; i < n; i++) join(s, 'p' + i, 'Name' + i, '')
    start(s, 0, rng)
    let t = 0, late = 0, same = 0, key = ''
    try {
      while (s.phase !== 'final' && t < 6e7) {
        t += 1000
        tick(s, t, rng)
        botStep(s, s.players.filter((p) => p.online).map((p) => p.id), t, rng, 0.2)
        const p = s.players[Math.floor(rng() * s.players.length)]
        if (rng() < 0.02) p.online = false
        if (!p.online && rng() < 0.12) join(s, p.id, p.name, '')
        if (rng() < 0.002 && late < 3) join(s, 'l' + late, 'Spaet' + late++, '')
        if (rng() < 0.01) togglePause(s, t)
        if (rng() < 0.01) advance(s, t, rng)
        if (rng() < 0.05) act(s, p.id, junk[Math.floor(rng() * junk.length)], t, rng)
        if (rng() < 0.01) flip(s, p.id, t)
        for (const q of s.players) {
          expect(Number.isSafeInteger(q.chips), `${s.phase} ${q.chips}`).toBe(true)
          const v = viewFor(s, q.id, t)
          expect(v.you).toBe(q.id)
          expect(broken(v), s.phase).toBe('')
        }
        const k = s.phase + s.seq
        if (s.pausedLeft === null) same = k === key ? same + 1 : 0
        else if (rng() < 0.2) togglePause(s, t)
        key = k
        expect(same, `hängt in ${s.phase}`).toBeLessThan(200)
      }
      expect(s.phase).toBe('final')
    } catch (e) {
      const k = `${s.phase}: ${(e as Error).message.split('\n')[0]} ${((e as Error).stack ?? '').split('\n').find((x) => x.includes('engine.ts'))?.trim() ?? ''}`
      bad.set(k, (bad.get(k) ?? 0) + 1)
    }
  }
  expect([...bad].map(([k, x]) => `${x}x ${k}`)).toEqual([])
}, 300000)
