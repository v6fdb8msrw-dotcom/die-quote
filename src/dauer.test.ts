import { appendFileSync } from 'fs'
import { describe, expect, it, vi } from 'vitest'
import { play } from './probe'

// Auf GitHub rechnen die Tests deutlich langsamer als hier
vi.setConfig({ testTimeout: 240000 })

/** Ausführlich mit DAUER=datei.txt */
describe('Dauer', () => {
  it('Schätzung in der Lobby passt', { timeout: 60000 }, () => {
    for (const [n, len] of process.env.DAUER ? [[4, 20], [6, 15], [8, 10], [8, 15], [9, 10], [9, 15], [9, 20]] : [[4, 10], [9, 10]]) {
      const all = Array.from({ length: process.env.DAUER ? 8 : 3 }, (_, i) => play(n, len, 77 + i * 991)), avg = (f: (x: (typeof all)[0]) => number) => all.reduce((a, x) => a + f(x), 0) / all.length
      const min = avg((x) => x.min)
      if (process.env.DAUER) appendFileSync(process.env.DAUER, [n, 'Leute', len, 'Runden:', min.toFixed(0), 'min | geschätzt', all[0].guess, '| Fragen', avg((x) => x.asked).toFixed(0), '| Spatz', all.map((x) => x.dust).join(), n === 9 && len === 10 ? Object.entries(all[0].time).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ') : ''].join(' ') + '\n')
      expect(Math.abs(min - all[0].guess)).toBeLessThan(Math.max(10, min * 0.25))
    }
  })
})
