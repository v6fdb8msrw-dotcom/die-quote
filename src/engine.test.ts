import { describe, expect, it } from 'vitest'
import { findBomb, acceptMiss, act, advance, ranking, rangeOf, SPECIALS, type Kind, check, solves, debt, flip, join, loanCost, mergeStats, newState, P, profit, quotesFor, start, tick, viewFor, type State } from './engine'
import { BOMBS } from './begriffe'
import { botStep } from './bots'
import { findIn, LISTS } from './lists'
import { CATS, options, QUESTIONS, quick, type Question } from './questions'

const seeded = (n: number) => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32)
function game(n: number, seed = 1): [State, () => number] {
  const s = newState()
  const rng = seeded(seed)
  for (let i = 0; i < n; i++) join(s, 'p' + i, 'Name' + i, '')
  start(s, 0, rng)
  return [s, rng]
}
/** Vorspulen bis zu einer normalen Runde ohne Sonderregel. */
function normal(n = 4): [State, () => number] {
  for (let seed = 1; ; seed++) {
    const [s, rng] = game(n, seed)
    if (s.r!.kind === 'normal' && s.r!.mod === 'none') return [s, rng]
  }
}

describe('Fragen', () => {
  it('sind vollständig und ihre eigene Antwort wird erkannt', () => {
    for (const q of QUESTIONS) {
      expect([1, 2, 3], q.q).toContain(q.d)
      expect(q.a[0], q.q).toBeTruthy()
      for (const a of q.opts ? [q.a[0]] : q.a) expect(solves(a, q), q.q + ' → ' + a).toBe(true)
      // Schweres nie ohne Auswahl
      if (!q.opts && q.tol === undefined) expect(q.d, q.q).toBeLessThan(3)
      if (q.c === 'falle') expect(q.opts ?? q.alt, q.q).toBeUndefined()
      expect(CATS[q.c], q.c).toBeTruthy()
      if (q.alt) { expect(new Set(options(quick(q))).size, q.q).toBe(4); for (const o of q.alt) expect(solves(o, q), q.q + ' → ' + o).toBe(false) }
      if (q.opts) {
        expect([1, 3], q.q).toContain(q.opts.length)
        expect(new Set(options(q)!).size, q.q).toBe(q.opts.length + 1)
        for (const o of q.opts) { expect(solves(o, q), q.q + ' → ' + o).toBe(false); expect(q.a.some((a) => a.toLowerCase() === o.toLowerCase()), q.q + ' → ' + o).toBe(false) }
      }
      if (q.tol !== undefined) expect(Number(q.a[0]) > q.tol && q.tol > 0, q.q).toBe(true)
    }
    expect(new Set(QUESTIONS.map((q) => q.q)).size).toBe(QUESTIONS.length)
  })
  it('Listen für „Nenne fünf“ sind eindeutig und finden jede Schreibweise', () => {
    for (const l of LISTS) {
      expect(CATS[l.c], l.q).toBeTruthy()
      expect([1, 2, 3], l.q).toContain(l.d)
      expect(l.a.length, l.q).toBeGreaterThanOrEqual(5)
      l.a.forEach((x, i) => x.forEach((y) => expect(l.a[findIn(l, y)]?.[0], `${l.q} → ${y}`).toBe(l.a[i][0])))
      expect(findIn(l, 'Bananenbrot'), l.q).toBe(-1)
    }
    expect(new Set(LISTS.map((l) => l.q)).size).toBe(LISTS.length)
    const by = (x: string) => LISTS.find((l) => l.q.includes(x))!
    expect(findIn(by('Präsidenten der USA'), 'Obama')).toBeGreaterThan(-1)
    expect(findIn(by('WM-Kader von 2014'), 'schweinsteigr')).toBeGreaterThan(-1)
    expect(findIn(by('Bundesstaaten'), 'Mexico')).toBe(-1)
  })
  it('verzeiht Tippfehler, aber keine falschen Zahlen', () => {
    expect(check('canbera', ['Canberra'])).toBe(true)
    expect(check('Der Rhein', ['Rhein'])).toBe(true)
    expect(check('zwölf', ['12'])).toBe(true)
    expect(check('12 Stück', ['12'])).toBe(true)
    expect(check('5', ['6'])).toBe(false)
    expect(check('1945', ['1914'])).toBe(false)
    expect(check('60', ['6'])).toBe(false)
    expect(check('Rom', ['Rot'])).toBe(false)
    expect(check('', ['Rot'])).toBe(false)
  })
})

describe('Wetten', () => {
  it('zahlt erst nach der Auflösung aus und verrät vorher nichts', () => {
    const [s, rng] = normal()
    const who = s.r!.who[0]
    const others = s.players.map((p) => p.id).filter((i) => i !== who)
    advance(s, 0, rng)
    expect(s.phase).toBe('stake')
    expect(viewFor(s, others[0], 0).r!.q).toBeNull()
    act(s, who, { t: 'selfStake', amt: 100 }, 0, rng)
    expect(s.phase).toBe('quote')
    advance(s, 0, rng)
    expect(s.phase).toBe('bet')
    act(s, others[0], { t: 'bet', on: who, side: 'yes', amt: 377 }, 0, rng)
    for (const id of [who, others[1]]) expect(JSON.stringify(viewFor(s, id, 0))).not.toContain('377')
    expect(P(s, others[0]).chips).toBe(1000)
    act(s, others[1], { t: 'bet', on: who, side: 'no', amt: 200 }, 0, rng)
    act(s, others[2], { t: 'pass' }, 0, rng)
    expect(s.phase).toBe('lift')
    advance(s, 0, rng)
    expect(s.phase).toBe('answer')
    const quotes = s.r!.quotes[who]
    act(s, who, { t: 'answer', text: QUESTIONS[s.r!.q].a[0] }, 0, rng)
    advance(s, 0, rng)
    expect(P(s, others[0]).chips).toBe(1000 + profit(377, quotes.yes - 1, 1000))
    expect(P(s, others[1]).chips).toBe(800)
    expect(P(s, others[2]).chips).toBe(1000)
    expect(P(s, who).chips).toBeGreaterThan(1000)
  })
  it('lässt niemanden auf sich selbst schlecht wetten oder mehr setzen als er hat', () => {
    const [s, rng] = normal()
    const who = s.r!.who[0]
    const o = s.players.find((p) => p.id !== who)!.id
    for (let i = 0; i < 3; i++) advance(s, 0, rng)
    expect(act(s, who, { t: 'bet', on: who, side: 'no', amt: 100 }, 0, rng)).toBe(false)
    expect(act(s, o, { t: 'bet', on: who, side: 'no', amt: 1001 }, 0, rng)).toBe(false)
    expect(act(s, o, { t: 'bet', on: who, side: 'no', amt: -50 }, 0, rng)).toBe(false)
  })
  it('deckelt All-in beim doppelten Einsatz', () => {
    expect(profit(1000, 4, 1000)).toBe(2000)
    expect(profit(100, 4, 1000)).toBe(400)
    expect(profit(100, 1, 1000, true)).toBe(200)
  })
  it('Einspruch dreht das Urteil', () => {
    const [s, rng] = normal()
    const who = s.r!.who[0]
    for (let i = 0; i < 5; i++) advance(s, 0, rng)
    act(s, who, { t: 'answer', text: 'quatsch' }, 0, rng)
    expect(s.r!.ok[who]).toBe(false)
    const o = s.players.map((p) => p.id).filter((i) => i !== who)
    act(s, o[0], { t: 'override' }, 0, rng)
    expect(s.r!.ok[who]).toBe(false)
    act(s, o[1], { t: 'override' }, 0, rng)
    expect(s.r!.ok[who]).toBe(true)
    flip(s, who, 0)
    expect(s.r!.ok[who]).toBe(false)
  })
})

describe('Kredit und Quoten', () => {
  it('kostet 150, danach 200', () => {
    expect([loanCost(0), loanCost(1), loanCost(2)]).toEqual([150, 200, 200])
    const [s, rng] = normal()
    const p = s.players[0]
    expect(act(s, p.id, { t: 'loan' }, 0, rng)).toBe(false)
    p.chips = 0
    act(s, p.id, { t: 'loan' }, 0, rng)
    expect([p.chips, debt(p)]).toEqual([100, 150])
  })
  it('Quoten ändern sich erst nach dem Abend', () => {
    const [s] = normal()
    const q = QUESTIONS.find((x) => x.c === 'erde' && x.d === 2)!
    const before = quotesFor(s, 'p0', q, 'none')
    for (let i = 0; i < 6; i++) s.log.push({ name: 'Name0', cat: 'erde', d: 2, ok: false })
    expect(quotesFor(s, 'p0', q, 'none')).toEqual(before)
    s.stats = mergeStats(s)
    expect(quotesFor(s, 'p0', q, 'none').yes).toBeGreaterThan(before.yes)
    const st = quotesFor(s, 'p0', q, 'sturz')
    const no = quotesFor(s, 'p0', q, 'none')
    expect([st.yes, st.no]).toEqual([no.no, no.yes])
  })
})

/** Partie, in der nur eine Spezialrunde vorkommt, vorgespult bis zu deren Titel. */
function special(kind: Kind, n = 4, seed = 3): [State, () => number] {
  const s = newState()
  s.settings.off = SPECIALS.map(([k]) => k).filter((k) => k !== kind)
  const rng = seeded(seed)
  for (let i = 0; i < n; i++) join(s, 'p' + i, 'Name' + i, '')
  start(s, 0, rng)
  for (let i = 0; s.r!.kind !== kind && i < 500; i++) advance(s, 0, rng)
  expect(s.r!.kind).toBe(kind)
  s.players.forEach((p) => (p.chips = 1000))
  return [s, rng]
}
const until = (s: State, rng: () => number, phase: string) => { for (let i = 0; s.phase !== phase && i < 20; i++) advance(s, 0, rng); expect(s.phase).toBe(phase) }
const got = (s: State, id: string) => s.r!.pays.filter((p) => p.pid === id).reduce((a, b) => a + b.delta, 0)

describe('Spezialrunden', () => {
  it('Bluff: Wahrheit zahlt, Lügner kassiert, eigene Lüge ist tabu und nichts sickert durch', () => {
    const [s, rng] = special('bluff')
    until(s, rng, 'lie')
    act(s, 'p0', { t: 'lie', text: QUESTIONS[s.r!.q].a[0] }, 0, rng)
    expect(s.r!.lies.p0).toBeUndefined()
    expect(viewFor(s, 'p0', 0).r!.nope).toBe(true)
    for (const [i, x] of ['Quarkbällchen', 'Zitteraal', 'quarkbällchen', 'Kellertreppe'].entries()) act(s, 'p' + i, { t: 'lie', text: x }, 0, rng)
    expect(s.phase).toBe('bet')
    const lie = s.r!.list.find((x) => x.by.includes('p0'))!
    const truth = s.r!.list.find((x) => x.ok)!
    expect(lie.by).toEqual(['p0', 'p2'])
    expect(JSON.stringify(viewFor(s, 'p1', 0).r!.list)).not.toContain('by')
    expect(act(s, 'p0', { t: 'bet', on: lie.id, side: 'yes', amt: 100 }, 0, rng)).toBe(false)
    act(s, 'p0', { t: 'bet', on: truth.id, side: 'yes', amt: 100 }, 0, rng)
    act(s, 'p1', { t: 'bet', on: lie.id, side: 'yes', amt: 100 }, 0, rng)
    act(s, 'p3', { t: 'bet', on: lie.id, side: 'yes', amt: 100 }, 0, rng)
    act(s, 'p2', { t: 'pass' }, 0, rng)
    until(s, rng, 'payout')
    expect(['p0', 'p1', 'p2', 'p3'].map((i) => got(s, i))).toEqual([350, -100, 200, -100])
  })
  it('Pleitegeier: der Führende verliert seine Beute nur an die, die es wissen', () => {
    for (const ok of [true, false]) {
      const [s, rng] = special('geier')
      const id = s.r!.who[0]
      s.r!.price = 300
      until(s, rng, 'answer')
      const o = s.players.map((p) => p.id).filter((i) => i !== id)
      const right = QUESTIONS[s.r!.q].a[0]
      act(s, id, { t: 'answer', text: ok ? right : 'xx' }, 0, rng)
      act(s, o[0], { t: 'answer', text: right }, 0, rng)
      act(s, o[1], { t: 'answer', text: right }, 0, rng)
      act(s, o[2], { t: 'answer', text: 'xx' }, 0, rng)
      until(s, rng, 'payout')
      expect([id, ...o].map((i) => got(s, i))).toEqual(ok ? [300, 0, 0, 0] : [-300, 150, 150, 0])
    }
  })
  it('Auktion: höchstes Gebot gewinnt und bleibt bis zum Zuschlag geheim', () => {
    const [s, rng] = special('auktion')
    until(s, rng, 'bid')
    expect(act(s, 'p0', { t: 'bid', amt: 1001 }, 0, rng)).toBe(false)
    act(s, 'p0', { t: 'bid', amt: 377 }, 0, rng)
    expect(JSON.stringify(viewFor(s, 'p1', 0))).not.toContain('377')
    expect(viewFor(s, 'p1', 0).r!.q).toBeNull()
    act(s, 'p1', { t: 'bid', amt: 200 }, 0, rng)
    act(s, 'p2', { t: 'bid', amt: 0 }, 0, rng)
    act(s, 'p3', { t: 'bid', amt: 50 }, 0, rng)
    expect([s.phase, s.r!.who[0], s.r!.price]).toEqual(['sold', 'p0', 377])
    until(s, rng, 'answer')
    act(s, 'p0', { t: 'answer', text: 'xx' }, 0, rng)
    until(s, rng, 'payout')
    expect(P(s, 'p0').chips).toBe(623)
  })
  it('Schätzduell: die eigene Schätzung beeinflusst die eigene Wette nicht', () => {
    for (const mine of [0, 1]) {
      const [s, rng] = special('near')
      until(s, rng, 'answer')
      const x = Number(QUESTIONS[s.r!.q].a[0])
      act(s, 'p0', { t: 'answer', text: mine ? String(x) : '999999999' }, 0, rng)
      for (const [i, k] of [1, 2, 3].entries()) act(s, 'p' + (i + 1), { t: 'answer', text: String(x + k) }, 0, rng)
      expect(s.phase).toBe('bet')
      act(s, 'p0', { t: 'bet', on: 'p1', side: 'yes', amt: 100 }, 0, rng)
      until(s, rng, 'payout')
      expect(got(s, 'p0')).toBe(200 + (mine ? 400 : 0))
      expect(got(s, 'p1')).toBe(mine ? 0 : 200)
    }
  })
  it('60 Sekunden: zählt Punkte, Fehler kosten, Doppeltipp zählt nicht', () => {
    const [s, rng] = special('blitz')
    const id = s.r!.who[0]
    const o = s.players.find((p) => p.id !== id)!.id
    until(s, rng, 'bet')
    expect(viewFor(s, o, 0).r!.q).toBeNull()
    act(s, o, { t: 'bet', on: 'b1', side: 'yes', amt: 100 }, 0, rng)
    until(s, rng, 'blitz')
    const tap = (ok: boolean) => act(s, id, { t: 'answer', text: ok ? QUESTIONS[s.r!.q].a[0] : quick(QUESTIONS[s.r!.q]).opts![0], n: s.r!.count }, 0, rng)
    expect(tap(false)).toBe(true)
    expect(s.r!.points).toBe(0)
    for (const ok of [true, true, true, true, false]) tap(ok)
    expect(act(s, id, { t: 'answer', text: QUESTIONS[s.r!.q].a[0], n: s.r!.count - 1 }, 0, rng)).toBe(false)
    expect(s.r!.points).toBe(3)
    until(s, rng, 'payout')
    expect([got(s, id), got(s, o)]).toEqual([150, 130])
    expect([0, 2, 3, 8, 9, 40].map(rangeOf)).toEqual(['b0', 'b0', 'b1', 'b2', 'b3', 'b3'])
  })
  it('Nenne fünf: Treffer zählen, Doppeltes kostet nichts, nach drei Fehlern ist Schluss, Einspruch hilft', () => {
    const [s, rng] = special('liste')
    const id = s.r!.who[0]
    const [o, o2] = s.players.map((p) => p.id).filter((i) => i !== id)
    until(s, rng, 'bet')
    expect(viewFor(s, o, 0).r!.q).toBe(LISTS[s.r!.li].q)
    expect(act(s, id, { t: 'bet', on: 'n0', side: 'yes', amt: 100 }, 0, rng)).toBe(false)
    act(s, o, { t: 'bet', on: 'n1', side: 'yes', amt: 100 }, 0, rng)
    const quote = s.r!.quotes.n1.yes
    until(s, rng, 'liste')
    const say = (text: string) => act(s, id, { t: 'answer', text, n: s.r!.count }, 0, rng)
    const a = LISTS[s.r!.li].a
    say(a[0][0]); say(a[0][0]); say('Bananenbrot'); say('Bananenbrot'); say(a[1][0])
    expect([s.r!.found.length, s.r!.miss.length]).toEqual([2, 1])
    say('Quarkbällchen'); say('Kellertreppe')
    expect(s.phase).toBe('reveal')
    act(s, o, { t: 'override' }, 0, rng)
    act(s, o2, { t: 'override' }, 0, rng)
    expect([s.phase, s.r!.found.length, s.r!.miss.length]).toEqual(['liste', 3, 2])
    acceptMiss(s, 0, rng)
    expect(s.r!.found.length).toBe(3)
    until(s, rng, 'payout')
    expect(got(s, id)).toBe(3 * { 1: 50, 2: 80, 3: 120 }[LISTS[s.r!.li].d]!)
    expect(got(s, o)).toBe(profit(100, quote - 1, 1000))
  })
  it('Wer von uns: die meisten Stimmen gewinnen, Stimmen bleiben geheim', () => {
    const [s, rng] = special('wer')
    until(s, rng, 'poll')
    for (const [i, v] of [1, 1, 3, 1].entries()) act(s, 'p' + i, { t: 'poll', pid: 'p' + v }, 0, rng)
    expect(s.phase).toBe('bet')
    expect(JSON.stringify(viewFor(s, 'p0', 0))).not.toContain('"polled":"p3"')
    act(s, 'p0', { t: 'bet', on: 'p1', side: 'yes', amt: 100 }, 0, rng)
    act(s, 'p2', { t: 'bet', on: 'p3', side: 'yes', amt: 100 }, 0, rng)
    until(s, rng, 'payout')
    expect(got(s, 'p0')).toBeGreaterThan(0)
    expect([got(s, 'p1'), got(s, 'p2')]).toEqual([100, -100])
  })
  it('Schweres gibt es nur mit Auswahl, Schätzen nur im Schätzduell', () => {
    for (let seed = 1; seed < 25; seed++) {
      const [s, rng] = game(6, seed)
      for (let i = 0; s.phase !== 'final' && i < 5000; i++) {
        const q = QUESTIONS[s.r?.q ?? 0]
        if (s.r && s.phase === 'answer') expect(!!q.opts || (s.r.kind === 'near' ? q.tol !== undefined : q.d < 3 && q.tol === undefined), s.r.kind + ': ' + q.q).toBe(true)
        if (s.r?.kind === 'dumm' && s.phase === 'say') expect((q.d === 1 || q.c === 'falle') && !q.opts, q.q).toBe(true)
        else if (s.r && s.phase !== 'title' && !['dumm', 'wer', 'liste'].includes(s.r.kind)) expect(q.c, s.r.kind).not.toBe('falle')
        advance(s, 0, rng)
      }
    }
  })
  it('lange Partie zeigt jede Spezialrunde einmal und „Nenne fünf“ viermal', () => {
    const s = newState({}, [], { length: 4, off: [], passes: 3, lives: 2 })
    for (let i = 0; i < 6; i++) join(s, 'p' + i, 'Name' + i, '')
    start(s, 0, seeded(5))
    expect(s.plan.map((x) => x.kind).filter((k) => k !== 'normal').sort()).toEqual([...SPECIALS.map(([k]) => k), 'liste', 'liste', 'liste'].sort())
  })
})

describe('Ganze Partien', () => {
  it('laufen mit 2 bis 10 Spielern immer bis zum Ende', () => {
    const mins: Record<number, number[]> = {}
    for (let n = 2; n <= 10; n++) for (let seed = 1; seed <= 12; seed++) {
      const [s, rng] = game(n, seed)
      const ids = s.players.map((p) => p.id)
      let now = 0
      for (; s.phase !== 'final' && now < 4 * 3600e3; now += 1000) {
        tick(s, now, rng)
        botStep(s, ids, now, rng, 0.12)
        for (const p of s.players) expect(Number.isInteger(p.chips) && (p.chips >= 0 || p.loans.length > 0), `${n}/${seed} ${s.phase} ${p.chips}`).toBe(true)
      }
      expect(s.phase, `${n}/${seed}`).toBe('final')
      ;(mins[n] ??= []).push(now / 60000)
    }
    if (process.env.ZEIT) for (const n in mins) console.error(n, 'Spieler: Ø', Math.round(mins[n].reduce((a, b) => a + b) / mins[n].length), 'min, max', Math.round(Math.max(...mins[n])))
  }, 60000)
  it('laufen auch, wenn niemand etwas drückt', () => {
    const [s, rng] = game(4)
    let i = 0
    for (; s.phase !== 'final' && i < 5000; i++) advance(s, i, rng)
    expect(s.phase).toBe('final')
  })
})

it('Flinte: drei richtige Wetten laden sie, der Getroffene zahlt an den Schützen', () => {
  let shots = 0
  for (let seed = 1; seed < 12; seed++) {
    const [s, rng] = game(5, seed)
    let t = 0
    while (s.phase !== 'final' && t < 4e7) {
      t += 1000
      const before = s.phase
      const g = s.gun, sum = s.players.reduce((a, p) => a + p.chips, 0), had = g?.at ? P(s, g.at).chips : 0
      tick(s, t, rng)
      if (before === 'shot' && s.phase !== 'shot' && g!.by !== 'sheriff') {
        shots++
        expect(s.players.reduce((a, p) => a + p.chips, 0)).toBe(sum)
        expect(g!.at).not.toBe(g!.by)
        expect(P(s, g!.at!).chips).toBe(had - g!.amt)
      }
      botStep(s, s.players.map((p) => p.id), t, rng)
    }
    expect(s.phase).toBe('final')
  }
  expect(shots).toBeGreaterThan(5)
})
it('Kredit: Der Bankvogel unterbricht kurz, danach geht die Wette weiter und Blindes bleibt geheim', () => {
  for (let seed = 1; ; seed++) {
    const [s, rng] = game(4, seed)
    if (s.r!.mod !== 'blind') continue
    while (s.phase !== 'bet') advance(s, 0, rng)
    const id = s.players.find((p) => p.id !== s.r!.who[0])!.id
    P(s, id).chips = 0
    expect(act(s, id, { t: 'loan' }, 5000, rng)).toBe(true)
    expect(s.phase).toBe('bank')
    const v = viewFor(s, id, 5000)
    expect([v.phase, v.guest, v.r!.q]).toEqual(['bet', id, null])
    advance(s, 6000, rng)
    expect(s.phase).toBe('bet')
    expect(s.until!).toBeGreaterThan(13000)
    break
  }
})
it('Sheriff, Don und Barkeeper kommen nur nach Anlass, mit Abstand, und rechnen richtig ab', () => {
  const seen: Record<string, number> = { kopfgeld: 0, don: 0, schnaps: 0 }
  let shot = 0
  for (let seed = 1; seed < 30; seed++) {
    const [s, rng] = game(5, seed)
    let t = 0, idx = -1, last = -9, had = 0
    const hunted: string[] = [], when: number[] = []
    while (s.phase !== 'final' && t < 4e7) {
      t += 1000
      tick(s, t, rng)
      const r = s.r
      if (r?.kind === 'don') {
        if (s.idx !== idx) { idx = s.idx; seen.don++; expect(idx - last).toBeGreaterThanOrEqual(4); last = idx }
        expect(s.phase).not.toBe('bet')
        if (s.phase === 'payout') for (const x of r.pays) expect(r.ok[x.pid] ? x.delta >= 100 : x.delta <= 0, x.text).toBe(true)
      }
      if (r && (r.kind === 'kopfgeld' || r.kind === 'schnaps')) {
        const id = r.who[0]
        if (s.idx !== idx) {
          idx = s.idx
          seen[r.kind]++
          expect(idx - last).toBeGreaterThanOrEqual(4)
          last = idx
          if (r.kind === 'kopfgeld') {
            expect(ranking(s)[0].id).toBe(id)
            expect(hunted).not.toContain(id)
            if (when.length) expect(idx - when.at(-1)!).toBeGreaterThanOrEqual(s.players.length + 3)
            hunted.push(id)
            when.push(idx)
          }
        }
        if (s.phase === 'lift' || s.phase === 'answer') had = P(s, id).chips
        if (s.phase === 'answer' && r.kind === 'schnaps') expect(viewFor(s, id, t).r!.q === QUESTIONS[r.q].q).toBe(r.drink === 0)
        if (s.phase === 'shot' && s.gun?.by === 'sheriff') { shot++; expect(r.ok[id]).toBe(false) }
        if (s.phase === 'payout' && r.pays.length) {
          const lost = r.kind === 'kopfgeld' ? Math.min(r.price, had) : 0
          expect(P(s, id).chips).toBe(had + (r.ok[id] ? (r.kind === 'kopfgeld' ? 300 : [150, 300, 600][r.drink]) : -lost))
        }
      }
      botStep(s, s.players.map((p) => p.id), t, rng)
      for (const p of s.players) viewFor(s, p.id, t)
    }
    expect(s.phase).toBe('final')
  }
  console.log('Besuche in 29 Partien', seen, 'Schüsse vom Sheriff', shot)
  expect(seen.kopfgeld).toBeGreaterThan(15)
  expect(seen.don).toBeGreaterThan(10)
  expect(seen.schnaps).toBeGreaterThan(10)
  expect(shot).toBeGreaterThan(3)
})
it('Nachname reicht, aber nur bei Fragen nach Menschen', () => {
  const ask = (q: string, a: string[], alt?: string[]) => ({ c: 'musik', d: 1, q, a, alt }) as Question
  expect(solves('Jackson', ask('Wer sang „Thriller“?', ['Michael Jackson']))).toBe(true)
  expect(solves('carey', ask('Wer spielt die Hauptrolle in „Die Maske“?', ['Jim Carrey']))).toBe(true)
  expect(solves('Schumacher', ask('Wer gewann?', ['Michael Schumacher'], ['Ralf Schumacher']))).toBe(false)
  expect(solves('York', ask('In welcher Stadt steht die Freiheitsstatue?', ['New York']))).toBe(false)
})
it('Nachzügler sitzen ab der nächsten Runde am Tisch, Gegangene halten niemanden auf', () => {
  for (let seed = 1; seed < 25; seed++) {
    let x = seed
    const rng = () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646
    const s = newState()
    for (const i of ['a', 'b', 'c', 'd']) join(s, i, i, '')
    start(s, 0, rng)
    let t = 0
    const ids = ['a', 'b', 'c', 'd', 'e']
    expect(join(s, 'e', 'Eva', '')).toBe('e')
    expect(viewFor(s, 'e', 0)).toMatchObject({ you: null, waits: true })
    const turns = new Set<string>()
    while (s.phase !== 'final' && t < 4e7) {
      t += 1000
      if (s.idx === 3) P(s, 'b').online = false
      if (s.idx > 4 && s.phase === 'title') {
        expect(s.players.length).toBe(5)
        expect(s.r!.who).not.toContain('b')
        s.r!.who.forEach((i) => turns.add(i))
      }
      tick(s, t, rng)
      botStep(s, ids.filter((i) => P(s, i)?.online), t, rng)
      for (const i of ids) viewFor(s, i, t)
    }
    expect(s.phase).toBe('final')
    expect(turns).toContain('e')
  }
})

describe('Granate', () => {
  const hot = (n: number, seed = 1) => {
    const [s, rng] = game(n, seed)
    let t = 0
    while (s.phase !== 'heiss' && t < 4e7) { t += 500; tick(s, t, rng); botStep(s, s.players.map((p) => p.id), t, rng) }
    return [s, rng, t] as const
  }
  it('reihum, jeder Begriff nur einmal, die Zeit wird knapper, und wer nichts weiß, zahlt', () => {
    const [s, rng, t] = hot(5)
    s.nade!.li = BOMBS.findIndex((x) => x.q === 'Automarken')
    Object.assign(s.nade!, { used: [], last: null, secs: 15 })
    const say = (text: string) => act(s, s.nade!.at, { t: 'answer', text }, t, rng)
    const a = s.nade!.at, i = s.players.findIndex((p) => p.id === a), b = s.players[(i + 1) % 5].id, c = s.players[(i + 2) % 5].id
    expect(act(s, b, { t: 'answer', text: 'BMW' }, t, rng)).toBe(false)
    expect(say('Banane')).toBe(true)
    expect(s.nade!.at).toBe(a)
    say('Volkswagen')
    expect(s.nade!.at).toBe(b)
    expect(s.until! - t).toBe(14500)
    say('vw')
    expect(s.nade!.last!.dup).toBe(true)
    expect(s.nade!.at).toBe(b)
    // Die anderen winken ein fehlendes Wort durch: mehr als die Hälfte muss mitmachen
    say('Phantasiewagen')
    expect(act(s, b, { t: 'override' }, t, rng)).toBe(false)
    for (const p of s.players.filter((p) => p.id !== b).slice(0, 3)) act(s, p.id, { t: 'override' }, t, rng)
    expect(s.nade!.at).toBe(c)
    const was = s.players.map((p) => p.chips)
    advance(s, t, rng)
    expect(s.phase).toBe('boom')
    s.players.forEach((p, k) => expect(p.chips).toBe(p.id === c ? Math.max(Math.min(was[k], 0), was[k] - 150) : was[k]))
    advance(s, t, rng)
    expect(s.nade).toBeUndefined()
  })
  it('wer weg ist, hält sie nicht fest', () => {
    const [s, rng, t] = hot(3)
    const a = s.nade!.at, next = viewFor(s, a, t).nade!.next
    P(s, a).online = false
    s.until = t + 9e5
    tick(s, t + 100, rng)
    expect(s.nade!.at).toBe(next)
  })
  it('Kategorien sind lang genug, eindeutig und verstehen Einzahl und Mehrzahl', () => {
    const bad: string[] = []
    for (const l of BOMBS) {
      expect(CATS[l.c], l.q).toBeTruthy()
      expect(l.a.length, l.q).toBeGreaterThanOrEqual(30)
      l.a.forEach((x, i) => x.forEach((y) => { const k = findBomb(l, y); if (k !== i) bad.push(`${l.q}: ${y} → ${l.a[k]?.[0]}`) }))
    }
    expect(bad).toEqual([])
    const by = (x: string) => BOMBS.find((l) => l.q.includes(x))!
    for (const [l, w] of [['Fell', 'Hunde'], ['Fell', 'mäuse'], ['Obst', 'Äpfel'], ['Küche', 'Teller'], ['Europa', 'frankreich'], ['Vögel', 'Spatzen'], ['Automarken', 'mercedes benz']]) expect(findBomb(by(l), w), w).toBeGreaterThanOrEqual(0)
    expect(findBomb(by('Automarken'), 'Banane')).toBe(-1)
  })
  it('kommt ein- oder zweimal pro Partie und lässt sich abschalten', () => {
    for (let seed = 1; seed <= 12; seed++) for (const off of [false, true]) {
      const [s, rng] = game(2 + (seed % 9), seed)
      s.settings.nade = !off
      let t = 0, n = 0, seq = -1
      while (s.phase !== 'final' && t < 4e7) {
        t += 1000; tick(s, t, rng); botStep(s, s.players.map((p) => p.id), t, rng)
        if (s.seq !== seq) { seq = s.seq; if (s.phase === 'granate') n++ }
      }
      expect(s.phase).toBe('final')
      if (off) expect(n).toBe(0)
      else { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(2) }
    }
  }, 60000)
})
