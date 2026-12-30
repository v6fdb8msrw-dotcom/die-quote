import { botMove } from './bots'
import { act, join, minutes, newState, start, tick, type Phase, type State } from './engine'

/** Spielt Partien mit menschlich langsamen Testspielern durch. Nur für Tests (dauer.test.ts, spatz.test.ts). */
const THINK: Partial<Record<Phase, [number, number]>> = { bet: [5, 24], answer: [4, 18], stake: [3, 10], karte: [3, 11], bid: [5, 18], lie: [12, 40], poll: [4, 15], buzz: [2, 9], stoss: [1.5, 6], blitz: [2, 5], liste: [3, 9], heiss: [2, 7], roulette: [10, 35], einsatz: [5, 18], karten: [3, 9] } as never
const AGAIN: Phase[] = ['blitz', 'liste', 'heiss', 'karten']
export function play(n: number, length: number, seed: number) {
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const s: State = newState({}, [], { length, off: [] })
  for (let i = 0; i < n; i++) join(s, 'p' + i, 'P' + i, '')
  let t = 0, key = '', due: number[] = [], asked = 0, dust = 0
  const time: Record<string, number> = {}
  start(s, t, rng)
  while (s.phase !== 'final' && t < 4e7) {
    if (key !== s.phase + s.seq) {
      key = s.phase + s.seq
      if (['answer', 'say', 'verhoer', 'erbe'].includes(s.phase)) asked++
      if ((s.phase as string) === 'dreck') dust++
      const [a, b] = THINK[s.phase] ?? [3, 10]
      due = s.players.map(() => t + (a + (b - a) * rng() ** 1.6) * 1000)
    }
    const k = key
    for (let i = 0; i < n && key === k && k === s.phase + s.seq; i++) if (t >= due[i]) {
      const m = botMove(s, 'p' + i, rng)
      if (m) act(s, 'p' + i, m, t, rng)
      const [a, b] = THINK[s.phase] ?? [3, 10]
      due[i] = m && !AGAIN.includes(s.phase) ? t + 4000 : t + (a + (b - a) * rng()) * 1000
    }
    tick(s, t, rng)
    time[s.phase] = (time[s.phase] ?? 0) + 0.1
    t += 100
  }
  return { min: t / 60000, asked, dust, guess: minutes(s), time, s }
}
