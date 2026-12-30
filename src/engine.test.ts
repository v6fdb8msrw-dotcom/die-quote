import { readdirSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { nextRound, isPic, EMOJIS, emojiPay, asked, formOf, levelFor, GUESTS, findBomb, acceptMiss, act, advance, ranking, rangeOf, SPECIALS, BAD, BOUNTY, cut, FIGS, fuel, isTurn, LENGTHS, scaled, type Kind, check, solves, debt, flip, join, mergeStats, newState, P, profit, quotesFor, start, tick, viewFor, worth, type State } from './engine'
import { beat, handValue, spinResult } from './casino'
import { BOMBS } from './begriffe'
import { botStep } from './bots'
import { findIn, LISTS } from './lists'
import { full, CATS, options, QUESTIONS, quick, type Question } from './questions'

// Auf GitHub rechnen die Tests deutlich langsamer als hier
vi.setConfig({ testTimeout: 240000 })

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
    if (s.r!.kind !== 'normal' || s.r!.mod !== 'none') continue
    s.settings.cards = false
    advance(s, 0, rng)
    return [s, rng]
  }
}

describe('Fragen', () => {
  it('sind vollständig und ihre eigene Antwort wird erkannt', () => {
    for (const q of QUESTIONS) {
      expect([1, 2, 3, 4, 5], q.q).toContain(q.d)
      expect(q.a[0], q.q).toBeTruthy()
      for (const a of q.opts ? [q.a[0]] : q.a) expect(solves(a, q), q.q + ' → ' + a).toBe(true)
      // Schweres braucht für die Sonderrunden immer eine Auswahl
      if (!q.opts && !q.alt && q.tol === undefined && !isPic(q) && q.c !== 'emoji') expect(q.d, q.q).toBeLessThan(4)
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
    expect(QUESTIONS.map((q) => q.q + (q.pic ?? '') + (q.steps ?? '')).filter((x, i, a) => a.indexOf(x) !== i)).toEqual([])
  })
  it('Listen für „Nenne fünf“ sind eindeutig und finden jede Schreibweise', () => {
    for (const l of LISTS) {
      expect(CATS[l.c], l.q).toBeTruthy()
      expect([1, 3, 5], l.q).toContain(l.d)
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
  it('gleicht das Minus aus, legt Geld drauf und kostet Zinsen', () => {
    const [s, rng] = normal()
    const [p, q] = s.players
    expect(act(s, p.id, { t: 'loan' }, 0, rng)).toBe(false)
    p.chips = 0
    act(s, p.id, { t: 'loan' }, 0, rng)
    expect([p.chips, debt(p)]).toEqual([300, 375])
    q.chips = -200
    expect(viewFor(s, q.id, 0).loan).toEqual({ small: { amt: 500, back: 625 }, big: { amt: 1000, back: 1500 } })
    act(s, q.id, { t: 'loan', big: true }, 0, rng)
    expect([q.chips, worth(q)]).toEqual([800, -700])
  })
  it('Strafen wachsen mit dem Reichtum und drücken Arme ins Minus', () => {
    expect([cut(20000, ...BAD.gun), cut(1000, ...BAD.gun), cut(40, ...BAD.gun), cut(-50, ...BAD.don)]).toEqual([3000, 150, 100, 150])
    expect([scaled(150, 1), scaled(150, 8)]).toEqual([150, 1200])
  })
  it('Quoten ändern sich erst nach dem Abend', () => {
    const [s] = normal()
    const q = QUESTIONS.find((x) => x.c === 'erde' && x.d === 3 && !x.opts)!
    const before = quotesFor(s, 'p0', q, 'none')
    for (let i = 0; i < 6; i++) s.log.push({ name: 'Name0', cat: 'erde', d: q.d, ok: false })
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
    expect(['p0', 'p1', 'p2', 'p3'].map((i) => got(s, i))).toEqual([450, -100, 300, -100])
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
      expect(got(s, 'p0')).toBe(200 + (mine ? 800 : 0))
      expect(got(s, 'p1')).toBe(mine ? 0 : 400)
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
    expect([got(s, id), got(s, o)]).toEqual([225, 130])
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
    expect(got(s, id)).toBe(3 * { 1: 75, 3: 120, 5: 180 }[LISTS[s.r!.li].d]!)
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
    expect([got(s, 'p1'), got(s, 'p2')]).toEqual([150, -100])
  })
  it('Schweres hat in Sonderrunden eine Auswahl und in normalen keine, Schätzen nur im Schätzduell', () => {
    for (let seed = 1; seed < 25; seed++) {
      const [s, rng] = game(6, seed)
      for (let i = 0; s.phase !== 'final' && i < 5000; i++) {
        const q = s.r ? asked(s.r) : QUESTIONS[0]
        if (s.r && s.phase === 'answer') expect(s.r.kind === 'near' ? q.tol !== undefined : q.tol === undefined && (s.r.kind === 'normal' ? q.opts?.length !== 3 : q.d < 4 || !!q.opts), s.r.kind + ': ' + q.q).toBe(true)
        if (s.r?.kind === 'dumm' && s.phase === 'say') expect((q.d < 3 || q.c === 'falle') && !q.opts, q.q).toBe(true)
        else if (s.r && s.phase !== 'title' && !['dumm', 'wer', 'liste'].includes(s.r.kind)) expect(q.c, s.r.kind).not.toBe('falle')
        advance(s, 0, rng)
      }
    }
  })
  it('lange Partie zeigt jede Spezialrunde', () => {
    const s = newState({}, [], { length: 40, off: [] })
    for (let i = 0; i < 6; i++) join(s, 'p' + i, 'Name' + i, '')
    start(s, 0, seeded(5))
const kinds = s.plan.map((x) => x.kind)
    for (const [k] of SPECIALS) expect(kinds, k).toContain(k)
    expect(kinds.filter((k) => k === 'dumm').length).toBe(2)
  })
})

describe('Ganze Partien', () => {
  it('eine Runde heißt: jeder war genau einmal dran, und die gewählte Länge stimmt', () => {
    for (const [length] of LENGTHS) for (let n = 2; n <= 10; n++) for (let seed = 1; seed < 8; seed++) {
      const s = newState({}, [], { length, off: [] })
      for (let i = 0; i < n; i++) join(s, 'p' + i, 'Name' + i, '')
      start(s, 0, seeded(seed))
      expect(Math.max(...s.plan.map((x) => x.n))).toBe(length)
      for (let k = 1; k <= length; k++) {
        const turns = s.plan.filter((x) => x.n === k)
        if (turns.some((x) => isTurn(x.kind))) expect(turns.flatMap((x) => x.who).sort(), `${length}/${n}/${k}`).toEqual(s.players.map((p) => p.id).sort())
        else expect(turns.length).toBe(1)
      }
    }
  })
  it('Minus und Kredite kommen wirklich vor', () => {
    let red = 0, loans = 0
    for (let seed = 1; seed <= 30; seed++) {
      const [s, rng] = game(4, seed)
      let t = 0, a = false, b = false
      while (s.phase !== 'final' && t < 4e7) { t += 1000; tick(s, t, rng); botStep(s, s.players.map((p) => p.id), t, rng); a ||= s.players.some((p) => p.chips < 0); b ||= s.players.some((p) => p.loans.length > 0) }
      red += +a; loans += +b
    }
    console.log(`In 30 Partien: ${red}-mal jemand im Minus, ${loans}-mal Kredit`)
    expect(red).toBeGreaterThan(10); expect(loans).toBeGreaterThan(10)
  }, 60000)
  /** Partien mit Bots durchspielen und in jeder Sekunde hineinschauen */
  const watch = (seeds: number, n: number, each: (s: State, t: number, rng: () => number) => boolean | void) => {
    for (let seed = 1; seed <= seeds; seed++) {
      const [s, rng] = game(n, seed)
      let t = 0
      while (s.phase !== 'final' && t < 4e7) {
        t += 1000; tick(s, t, rng)
        if (!each(s, t, rng)) botStep(s, s.players.map((p) => p.id), t, rng)
      }
      expect(s.phase).toBe('final')
    }
  }
  it('Schwierigkeit: richtet sich nach der ganzen Partie, nicht nach der letzten Antwort', () => {
    const [s, rng] = game(4, 3), p = s.players[1], mix = () => { const n = [0, 0, 0, 0, 0]; for (let i = 0; i < 20000; i++) n[levelFor(formOf(s, p.id), rng) - 1] += 0.005; return n.map(Math.round) }
    const at = (right: number, answered: number) => { p.right = right; p.answered = answered; return mix() }
    const start = at(0, 0), one = at(1, 1), good = at(7, 8), bad = at(0, 6)
    console.log('Stufen 1 bis 5 in Prozent. Start', start, 'eine richtig', one, '7 von 8', good, '0 von 6', bad)
    expect(start[0]).toBeLessThan(2); expect(start[4]).toBeLessThan(3); expect(start[1] + start[2] + start[3]).toBeGreaterThan(95)
    // eine einzige richtige Antwort ändert wenig
    expect(Math.abs(one[1] + one[2] - start[1] - start[2])).toBeLessThan(25)
    expect(good[3] + good[4]).toBeGreaterThan(55); expect(good[4]).toBeGreaterThan(15); expect(good[1] + good[2]).toBeGreaterThan(20)
    expect(bad[0]).toBeGreaterThan(12); expect(bad[4]).toBeLessThan(3)
  })
  it('Normale Runden nie mit A bis D; Experte und Letzter wählen aus zwei Themen; nach Schwerem notfalls eine Stufe zurück', () => {
    let hard = 0, wish = 0, expert = 0, shown = 0, back = 0
    for (let seed = 1; seed <= 25; seed++) {
      const [s, rng] = game(4 + (seed % 4), seed), missed: Record<string, number | undefined> = {}
      let t = 0, was = ''
      while (s.phase !== 'final' && t < 4e7) {
        t += 1000; tick(s, t, rng)
        const r = s.r!, k = s.phase + s.seq
        if (r && k !== was) {
          was = k
          const q = QUESTIONS[r.q], id = r.who[0], v = viewFor(s, id, t)
          if (r.kind === 'normal' && s.phase === 'wahl') { expect(new Set(v.choices).size).toBe(2); expect(QUESTIONS[r.choice![1]].d).toBe(q.d); if (q.d === 5) expert++; else { wish++; expect(s.players.every((p) => worth(p) >= worth(P(s, id)))).toBe(true) } }
          if (r.kind === 'normal' && s.phase === 'answer') {
            if (q.d > 3) hard++
            if (q.c !== 'stimmts') expect(v.r!.opts, q.q).toBeNull()
            if (q.d === 5) expect(r.choice, q.q).toContain(r.q)
            if (!r.doubling && missed[id]) { expect(q.d).toBeLessThan(missed[id]!); back++ }
          }
          if (r.kind === 'normal' && s.phase === 'payout') missed[id] = r.ok[id] ? undefined : q.d > 3 ? q.d : missed[id]
          if ((r.kind === 'don' || r.kind === 'finale') && s.phase === 'answer') { shown++; expect(v.r!.opts, q.q).toHaveLength(4) }
        }
        botStep(s, s.players.map((p) => p.id), t, rng)
      }
    }
    console.log(`Schwere Fragen ${hard}, Themenwahl Experte ${expert}, Letzter ${wish}, nach einem Fehler leichter ${back}, Sonderrunden mit A bis D ${shown}`)
    expect(hard).toBeGreaterThan(100); expect(expert).toBeGreaterThan(10); expect(wish).toBeGreaterThan(20); expect(back).toBeGreaterThan(20); expect(shown).toBeGreaterThan(20)
  }, 60000)
  it('Superhelden-Duell: höchstens einmal, selten, reiner Zufall, richtig verdoppelt', () => {
    let games = 0, seen = 0, hero = 0
    for (let seed = 1; seed <= 200; seed++) { const [s] = game(5, seed); const n = s.slots!.filter((x) => x.kind === 'kampf').length; expect(n).toBeLessThanOrEqual(1); games += n }
    console.log(`Superhelden-Duell in ${games} von 200 Partien eingeplant`)
    expect(games).toBeGreaterThan(6); expect(games).toBeLessThan(36)
    for (let i = 0; i < 400; i++) {
      const [s, rng] = game(4, 7), [a, b, c, d] = s.players.map((p) => p.id)
      s.phase = 'kampf'; s.kampf = { bets: {}, free: [d], win: 0, out: {} }; s.total = 22000; s.until = 22000
      for (let k = 0; k < i; k++) rng()
      expect(viewFor(s, a, 0).kampf!.win).toBeNull()
      expect(act(s, a, { t: 'kampf', on: 0, amt: 10 }, 0, rng)).toBe(false)
      expect(act(s, a, { t: 'kampf', on: 0, amt: 100 }, 0, rng)).toBe(true)
      expect(act(s, a, { t: 'kampf', on: 1, amt: 100 }, 0, rng)).toBe(false)
      expect(act(s, b, { t: 'kampf', on: 1, amt: 200 }, 0, rng)).toBe(true)
      expect(act(s, d, { t: 'kampf', on: 0, amt: 9999 }, 0, rng)).toBe(true)
      const was = Object.fromEntries(s.players.map((p) => [p.id, p.chips]))
      advance(s, 0, rng); expect(s.phase).toBe('hiebe'); expect(viewFor(s, a, 0).kampf!.win).toBeNull()
      advance(s, 0, rng); expect(s.phase).toBe('ko')
      const k = s.kampf!, won = k.win === 0
      expect([k.out[a], k.out[b], k.out[c]]).toEqual(won ? [100, -200, undefined] : [-100, 200, undefined]); expect(k.out[d]).toBe(won ? 50 : 0)
      for (const p of s.players) expect(p.chips).toBe(was[p.id] + (k.out[p.id] ?? 0))
      seen++; hero += +won
    }
    console.log(`Held gewinnt ${hero} von ${seen}`)
    expect(hero).toBeGreaterThan(160); expect(hero).toBeLessThan(240)
  }, 60000)
  it('Elster: Bis zur Auflösung verrät kein Handy Kontostände oder das Opfer', () => {
    let seen = 0
    watch(20, 4, (s, t, rng) => {
      if (s.phase !== 'raten') return
      const e = s.elster!, was = Object.fromEntries(s.players.map((p) => [p.id, p.chips])), other = s.players.map((p) => p.id).find((i) => i !== e.at)!
      for (const p of s.players) {
        const v = viewFor(s, p.id, t)
        expect(v.dark).toBe(true); expect(v.elster!.at).toBeNull(); expect(v.elster!.amt).toBe(0)
        expect(v.players.every((x) => x.chips === 0)).toBe(true)
      }
      act(s, other, { t: 'dieb', pid: e.at }, t, rng); act(s, e.at, { t: 'dieb', pid: other }, t, rng)
      if (s.phase === 'raten') advance(s, t, rng)
      expect(e.out[other]).toBeGreaterThan(0); expect(e.out[e.at]).toBeLessThan(0)
      expect(P(s, other).chips).toBe(was[other] + e.out[other]); expect(P(s, e.at).chips).toBe(was[e.at] + e.out[e.at] - e.amt)
      seen++
    })
    expect(seen).toBeGreaterThan(10)
  }, 60000)
  it('Uhu: drei konkrete Visionen, gewagter bringt mehr, und niemand profitiert vom Absichtlich-falsch-Antworten', () => {
    let asked = 0, told = 0, n = 0
    const kinds = new Set<string>(), right = [0, 0, 0], all = [0, 0, 0]
    watch(60, 5, (s) => {
      const u = s.uhu
      if (s.phase === 'uhu' && n === 0) {
        asked++; n = u!.n
        expect(u!.see.length).toBe(3)
        expect(u!.see[0].gain).toBeLessThan(u!.see[1].gain); expect(u!.see[1].gain).toBeLessThan(u!.see[2].gain)
        u!.see.forEach((o, i) => {
          kinds.add(o.k)
          if (o.k === 'patzt' || o.k === 'patzen') expect(u!.block[o.a]).toContain(i)
          if (o.k === 'patzen') expect(u!.block[o.b]).toContain(i)
          if (o.k === 'fuehrt') for (const p of ranking(s).slice(0, ranking(s).findIndex((x) => x.id === o.a))) expect(u!.block[p.id]).toContain(i)
        })
        for (const p of s.players) expect(viewFor(s, p.id, 0).uhu!.see.filter((x) => !x.no).length).toBeGreaterThan(0)
      }
      if (s.phase === 'orakel' && n) {
        told++; expect(s.plan[s.idx + 1]?.n ?? n + 1).toBeGreaterThan(n); n = 0
        u!.ok.forEach((x, i) => { all[i]++; if (x) right[i]++ })
        for (const [id, i] of Object.entries(u!.picks)) expect(Math.sign(u!.out[id])).toBe(u!.ok[i] === null ? 0 : u!.ok[i] ? 1 : -1)
      }
    })
    console.log('Uhu: wahr geworden', right.map((x, i) => Math.round((100 * x) / all[i]) + '%').join(', '), [...kinds].join(' '))
    expect(asked).toBeGreaterThan(10); expect(told).toBe(asked); expect(kinds.size).toBeGreaterThan(5)
  }, 90000)
  it('Razzia: Alle beantworten dieselbe Frage, der langsamste Falsche sitzt eine ganze Runde, sonst keiner', () => {
    let seen = 0, free = 0
    watch(50, 5, (s, t, rng) => {
      if (s.phase === 'verhoer') {
        const z = s.razzia!, q = full(QUESTIONS[z.q]), ids = s.players.map((p) => p.id), open = ids.filter((i) => !s.jailed?.includes(i)), [slow, fast] = open, was = Object.fromEntries(s.players.map((p) => [p.id, p.chips]))
        for (const i of ids) { const v = viewFor(s, i, t).razzia!; expect(v.right).toBeNull(); expect(v.opts.length).toBe(4) }
        z.picks = {}
        const clean = seen % 3 === 2
        for (const i of ids) expect(act(s, i, { t: 'verhoer', text: !clean && (i === slow || i === fast) ? q.opts![0] : q.a[0], ms: i === slow ? 9000 : i === fast ? 2000 : 15000 }, t, rng)).toBe(true)
        expect(act(s, slow, { t: 'verhoer', text: q.a[0], ms: 300 }, t, rng)).toBe(false)
        if (s.phase === 'verhoer') advance(s, t, rng)
        seen++
        if (clean) { free++; expect(z.loser).toBeNull(); expect(s.jail).toBeFalsy(); for (const i of ids) expect(P(s, i).chips).toBe(was[i]); return true }
        expect(z.loser).toBe(slow); expect(P(s, slow).chips).toBe(was[slow] - z.amt); expect(z.amt).toBeGreaterThan(0)
        // Die Strafrunde hat noch jeden vor sich
        const turns = s.plan.slice(s.idx + 1).filter((x) => x.n === s.jail!.n && isTurn(x.kind)).length
        expect(turns).toBe(s.plan.filter((x) => x.n === s.jail!.n && isTurn(x.kind)).length)
        return true
      }
      const j = s.jail
      if (j && s.phase === 'bet' && s.r!.kind !== 'duel' && s.r!.who[0] !== j.pid) { expect(act(s, j.pid, { t: 'bet', on: s.r!.who[0], side: 'yes', amt: 10 }, t, rng)).toBe(false); expect(s.r!.bets[j.pid]).toBeUndefined() }
    })
    expect(seen).toBeGreaterThan(10); expect(free).toBeGreaterThan(2)
  }, 90000)
  it('Schwarzmarkt: Nur der Gefragte entscheidet, vorher verrät kein Handy den Inhalt, Ablehnen kostet nichts', () => {
    const seen = [0, 0, 0]
    watch(60, 4, (s, t, rng) => {
      if (s.phase !== 'koffer') return
      const k = s.koffer!, was = P(s, k.at).chips, other = s.players.find((p) => p.id !== k.at)!.id, yes = rng() < 0.7
      for (const p of s.players) expect(viewFor(s, p.id, t).koffer!.money).toBeNull()
      expect(act(s, other, { t: 'koffer', yes: true }, t, rng)).toBe(false)
      expect(act(s, k.at, { t: 'koffer', yes }, t, rng)).toBe(true)
      expect(s.phase).toBe('auf')
      expect(P(s, k.at).chips).toBe(was + (!yes ? 0 : k.money ? k.win : -k.lose))
      seen[!yes ? 0 : k.money ? 1 : 2]++
      return true
    })
    for (const x of seen) expect(x).toBeGreaterThan(2)
  }, 90000)
  it('Hochzeit: Nach der Runde haben beide gleich viel gewonnen oder verloren, kein Chip verschwindet', () => {
    let seen = 0, shared = 0
    watch(50, 5, (s) => {
      if (s.phase !== 'scheidung') return
      const e = s.ehe!, [a, b] = e.who.map((i, k) => worth(P(s, i)) - e.base[k])
      expect(e.who[0]).not.toBe(e.who[1])
      expect(Math.abs(a - b)).toBeLessThanOrEqual(5); expect(a + b).toBe(e.plus[0] + e.plus[1])
      expect(s.plan[s.idx + 1]?.n ?? e.n + 1).toBeGreaterThan(e.n)
      seen++; if (e.amt) shared++
    })
    expect(seen).toBeGreaterThan(50); expect(shared).toBeGreaterThan(40)
  }, 90000)
  it('Besetzung: Nie treten alle auf, jede Partie andere, und keiner ohne Rolle', () => {
    const count: Record<string, number> = {}, sets = new Set<string>()
    const s = newState(), rng = seeded(5)
    for (let i = 0; i < 4; i++) join(s, 'p' + i, 'Name' + i, '')
    for (let g = 0; g < 60; g++) {
      start(s, 0, rng)
      expect(s.cast!.length).toBeLessThan(GUESTS.length)
      for (const k of s.cast!) count[k] = (count[k] ?? 0) + 1
      sets.add([...s.cast!].sort().join())
      for (const x of s.slots!) if ((GUESTS as readonly string[]).includes(x.kind)) expect(s.cast).toContain(x.kind)
      s.phase = 'lobby'
    }
    console.log('Auftritte in 60 Partien', count)
    expect(Object.keys(count).length).toBe(GUESTS.length); expect(sets.size).toBeGreaterThan(30)
    watch(8, 4, (x) => { if (x.r && ['don', 'kopfgeld', 'gericht'].includes(x.r.kind)) expect(x.cast).toContain(x.r.kind); if (x.nade) expect(x.cast).toContain('nade'); if (x.bar) expect(x.cast).toContain('bar') })
  }, 90000)
  it('laufen mit 2 bis 10 Spielern immer bis zum Ende', () => {
    const mins: Record<number, number[]> = {}
    for (let n = 2; n <= 10; n++) for (let seed = 1; seed <= 12; seed++) {
      const [s, rng] = game(n, seed)
      const ids = s.players.map((p) => p.id)
      let now = 0
      for (; s.phase !== 'final' && now < 4 * 3600e3; now += 1000) {
        tick(s, now, rng)
        botStep(s, ids, now, rng, 0.12)
        for (const p of s.players) expect(Number.isInteger(p.chips), `${n}/${seed} ${s.phase} ${p.chips}`).toBe(true)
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
  const seen: Record<string, number> = { kopfgeld: 0, don: 0 }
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
      if (r && r.kind === 'kopfgeld' && !s.nade && !s.casino && !s.bar) {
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
        if (s.phase === 'shot' && s.gun?.by === 'sheriff') { shot++; expect(r.ok[id]).toBe(false) }
        if (s.phase === 'payout' && r.pays.length) {
          expect(P(s, id).chips).toBe(had + (r.ok[id] ? scaled(BOUNTY, s.lvl) : -r.price) + r.pays.filter((x) => x.pid === id && x.text === 'verbrannt').reduce((a, x) => a + x.delta, 0))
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
    const lost = cut(was[s.players.findIndex((p) => p.id === c)], ...BAD.nade)
    s.players.forEach((p, k) => (p.id === c ? expect(p.chips).toBe(was[k] - lost) : expect(Math.abs(p.chips - was[k] - lost / 4)).toBeLessThan(5)))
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
  it('kommt höchstens zweimal, genau wenn sie zur Besetzung gehört, und lässt sich abschalten', () => {
    for (let seed = 1; seed <= 12; seed++) for (const off of [false, true]) {
      const s = newState({}, [], { length: 20, off: [], nade: !off }), rng = seeded(seed)
      for (let i = 0; i < 2 + (seed % 9); i++) join(s, 'p' + i, 'Name' + i, '')
      start(s, 0, rng)
      let t = 0, n = 0, seq = -1
      while (s.phase !== 'final' && t < 4e7) {
        t += 1000; tick(s, t, rng); botStep(s, s.players.map((p) => p.id), t, rng)
        if (s.seq !== seq) { seq = s.seq; if (s.phase === 'granate') n++ }
      }
      expect(s.phase).toBe('final')
      if (off) expect(n).toBe(0)
      else { expect(n > 0).toBe(s.cast!.includes('nade')); expect(n).toBeLessThanOrEqual(2) }
    }
  }, 60000)
})

describe('Casino, Barkeeper, Finale', () => {
  const run = (n: number, seed: number, each: (s: State, t: number, rng: () => number, was: string) => void, length = 20) => {
    const s = newState({}, [], { length, off: [] }), rng = seeded(seed)
    for (let i = 0; i < n; i++) join(s, 'p' + i, 'Name' + i, '')
    start(s, 0, rng)
    let t = 0, was = ''
    while (s.phase !== 'final' && t < 4e7) {
      t += 500
      tick(s, t, rng)
      each(s, t, rng, was)
      was = s.phase
      botStep(s, s.players.map((p) => p.id), t, rng)
      for (const p of s.players) viewFor(s, p.id, t)
    }
    expect(s.phase).toBe('final')
    return s
  }
  it('jede Partie hat beide Casino-Spiele, Halbzeit und Finale, und höchstens ein Extra zwischen zwei Runden', () => {
    let bars = 0
    for (let seed = 1; seed < 40; seed++) for (const n of [2, 3, 6, 10]) {
      const games: string[] = [], extras: Record<number, Set<string>> = {}, kinds: string[] = []
      let half = 0, bar = 0, end = -1
      const s = run(n, seed, (s, _, __, was) => {
        const x = s.casino ? 'casino' : s.nade ? 'nade' : s.bar ? 'bar' : s.kampf ? 'kampf' : s.elster ? 'elster' : s.phase === 'uhu' ? 'uhu' : s.razzia ? 'razzia' : s.koffer ? 'koffer' : s.phase === 'hochzeit' ? 'hochzeit' : s.phase === 'halbzeit' ? 'halb' : s.phase === 'aim' ? 'gun' : ''
        if (x) (extras[s.idx] ??= new Set()).add(x + (s.endGame && s.casino ? 'Ende' : ''))
        if (s.phase === 'kasse' && was !== 'kasse') { games.push(s.casino!.game); end = s.idx }
        if (s.phase === 'halbzeit' && was !== 'halbzeit') half++
        if (s.phase === 'zeche' && was !== 'zeche') bar++
        if (s.phase === 'title' && was !== 'title') kinds.push(s.r!.kind)
      })
      expect([...games].sort(), `n${n} seed${seed}`).toEqual(['blackjack', 'roulette'])
      expect(end).toBe(s.plan.length - 2)
      expect(half).toBe(1)
      expect(kinds.filter((k) => k === 'finale').length).toBe(1)
      expect(kinds.at(-1)).toBe('finale')
      expect(kinds[0]).not.toBe('dumm')
      if (n >= 3) expect(kinds).toContain('dumm')
      else expect(kinds).not.toContain('dumm')
      for (const x of Object.values(extras)) expect([...x].filter((y) => y !== 'casinoEnde').length).toBeLessThanOrEqual(1)
      if (bar) bars++
    }
    expect(bars).toBeGreaterThan(50)
  }, 120000)
  it('Casino: niemand setzt mehr als die Hälfte, die Auszahlung stimmt, keiner rutscht ins Minus', () => {
    let before: Record<string, number> = {}
    for (let seed = 1; seed < 40; seed++) run(4, seed, (s, _, __, was) => {
      const c = s.casino
      if (!c) return
      if ((s.phase === 'kugel' || s.phase === 'haus') && was !== s.phase) {
        before = Object.fromEntries(s.players.map((p) => [p.id, p.chips]))
        for (const p of s.players) {
          const sum = Object.values(c.bets[p.id]).reduce((a, b) => a + b, 0)
          expect(sum).toBeGreaterThanOrEqual(50)
          expect(sum).toBeLessThanOrEqual(Math.max(50, p.chips / 2 + 5))
        }
      }
      if (s.phase === 'kasse' && was !== 'kasse') for (const p of s.players) {
        expect(p.chips).toBe(before[p.id] + c.out[p.id])
        expect(p.chips).toBeGreaterThanOrEqual(Math.min(0, before[p.id]))
        if (c.game === 'roulette' && !c.free.includes(p.id)) expect(c.out[p.id]).toBe(spinResult(c.bets[p.id], c.n))
      }
    })
  }, 60000)
  it('Roulette lehnt ungültige Einsätze ab', () => {
    const [s, rng] = game(2)
    s.casino = { game: 'roulette', bets: {}, ready: [], free: [], n: -1, deck: [], hands: {}, bank: [], out: {} }
    s.phase = 'roulette'
    const no = (bets: Record<string, number>) => expect(act(s, 'p0', { t: 'table', bets }, 0, rng)).toBe(false)
    no({ red: 40 }); no({ red: 501 }); no({ n7: 21, red: 50 }); no({ quatsch: 60 }); no({ red: -5, black: 60 }); no({ bj: 100 })
    expect(act(s, 'p0', { t: 'table', bets: { red: 480, n7: 20 } }, 0, rng)).toBe(true)
    expect(act(s, 'p0', { t: 'table', bets: { red: 50 } }, 0, rng)).toBe(false)
    expect(JSON.stringify(viewFor(s, 'p1', 0))).not.toContain('480')
    advance(s, 0, rng)
    expect(s.phase).toBe('kugel')
    expect(viewFor(s, 'p1', 0).casino!.n).toBe(-1)
    expect(Object.keys(s.casino.bets.p1).length).toBe(1)
  })
  it('Blackjack: Ass zählt 1 oder 11, Gleichstand gibt den Einsatz zurück', () => {
    expect([handValue([0, 12]), handValue([0, 12, 5]), handValue([0, 13, 8])]).toEqual([21, 17, 21])
    expect(beat([0, 12], [9, 10])).toBe(1.5)
    expect(beat([9, 10], [12, 11])).toBe(0)
    expect(beat([9, 10, 5], [9, 10, 6])).toBe(-1)
    expect(beat([9, 1], [9, 10, 6])).toBe(1)
  })
  it('Barkeeper: Das Trinkgeld wandert vom Opfer zum Letzten', () => {
    let seen = 0
    for (let seed = 1; seed < 20; seed++) {
      let sum = 0, by = 0, at = 0, b: State['bar']
      run(4, seed, (s, _, __, was) => {
        if (s.phase === 'tresen') expect(s.bar!.by).toBe([...s.players].sort((a, b) => worth(a) - worth(b))[0].id)
        if (s.phase === 'zeche' && was !== 'zeche') { b = s.bar; sum = s.players.reduce((a, p) => a + p.chips, 0); by = P(s, b!.by).chips; at = P(s, b!.at!).chips }
        if (was === 'zeche' && s.phase !== 'zeche') {
          seen++
          expect(s.players.reduce((a, p) => a + p.chips, 0)).toBe(sum)
          expect([P(s, b!.by).chips - by, at - P(s, b!.at!).chips]).toEqual([b!.amt, b!.amt])
          expect(b!.by).not.toBe(b!.at)
        }
      })
    }
    expect(seen).toBeGreaterThan(15)
  }, 60000)
  it('Finale: Einsatz geheim, nach jeder Frage aussteigen oder weiter, falsch kostet den Einsatz', () => {
    const [s, rng] = game(3)
    s.plan = [s.plan[0], { kind: 'finale', mod: 'none', who: [], n: 2 }]
    s.endGame = true
    s.settings.gun = false
    s.slots = []
    until(s, rng, 'payout')
    while (s.r!.kind !== 'finale') advance(s, 0, rng)
    until(s, rng, 'bid')
    expect(viewFor(s, 'p0', 0).r!.q).toBeNull()
    s.players.forEach((p) => (p.chips = 800))
    act(s, 'p0', { t: 'bid', amt: 800 }, 0, rng)
    expect(JSON.stringify(viewFor(s, 'p1', 0).r)).not.toContain('800')
    act(s, 'p1', { t: 'bid', amt: 300 }, 0, rng)
    act(s, 'p2', { t: 'bid', amt: 200 }, 0, rng)
    expect(s.phase).toBe('answer')
    const say = (id: string, ok: boolean) => act(s, id, { t: 'answer', text: ok ? QUESTIONS[s.r!.q].a[0] : 'xyz' }, 0, rng)
    say('p0', true); say('p1', false); say('p2', true)
    until(s, rng, 'weiter')
    expect(act(s, 'p1', { t: 'weiter', yes: true }, 0, rng)).toBe(false)
    act(s, 'p0', { t: 'weiter', yes: true }, 0, rng)
    act(s, 'p2', { t: 'weiter', yes: false }, 0, rng)
    expect(s.phase).toBe('answer')
    expect(act(s, 'p2', { t: 'answer', text: 'x' }, 0, rng)).toBe(false)
    say('p0', true)
    until(s, rng, 'weiter')
    act(s, 'p0', { t: 'weiter', yes: true }, 0, rng)
    say('p0', true)
    until(s, rng, 'payout')
    expect(['p0', 'p1', 'p2'].map((i) => P(s, i).chips)).toEqual([800 + 7 * 800, 500, 1000])
  })
  it('Themenwahl aus zwei verschiedenen Themen', () => {
    let seen = 0
    for (let seed = 1; seed < 20; seed++) run(4, seed, (s, _, rng, was) => {
      if (s.phase !== 'wahl' || was === 'wahl') return
      const v = viewFor(s, s.r!.who[0], 0)
      expect(new Set(v.choices).size).toBe(2)
      const want = s.r!.choice![1]
      expect(act(s, s.players.find((p) => p.id !== s.r!.who[0])!.id, { t: 'wahl', n: 1 }, 0, rng)).toBe(false)
      act(s, s.r!.who[0], { t: 'wahl', n: 1 }, 0, rng)
      expect(s.r!.q).toBe(want)
      seen++
    })
    expect(seen).toBeGreaterThan(10)
  }, 60000)
  it('mindestens 40 Kategorien, jede mit genug Fragen', () => {
    const n: Record<string, number> = {}
    for (const q of QUESTIONS) n[q.c] = (n[q.c] ?? 0) + 1
    expect(Object.keys(n).length).toBeGreaterThanOrEqual(40)
    expect(Object.entries(n).filter(([, x]) => x < 12)).toEqual([])
  })
})

describe('Figurenwahl aus der Übersicht', () => {
  it('nur freie, wählbare Figuren und nur vor dem Start', () => {
    const [s, rng] = game(3), [a, b] = s.players
    s.phase = 'lobby'
    expect(new Set(FIGS).size).toBe(FIGS.length)
    expect(act(s, a.id, { t: 'look', fig: 39 }, 0, rng)).toBe(true)
    expect(a.color).toBe(39)
    expect(act(s, b.id, { t: 'look', fig: 39 }, 0, rng)).toBe(false) // vergeben
    expect(act(s, b.id, { t: 'look', fig: 10 }, 0, rng)).toBe(false) // Sonderfigur
    expect(act(s, b.id, { t: 'look', dir: 1 }, 0, rng)).toBe(true)
    s.phase = 'title'
    expect(act(s, a.id, { t: 'look', fig: 31 }, 0, rng)).toBe(false)
    expect(a.color).toBe(39)
  })
})

describe('Molotow', () => {
  const play = (s: State, rng: () => number, each: (t: number) => void) => {
    let t = 0
    while (s.phase !== 'final' && t < 4e7) { t += 1000; tick(s, t, rng); each(t); botStep(s, s.players.map((p) => p.id), t, rng) }
    expect(s.phase).toBe('final')
  }
  it('bekommt nur, wer es gegen die Hälfte des Tisches gewusst hat; gebrannt wird bis zur ersten richtigen Antwort', () => {
    let thrown = 0, saved = 0, empty = 0, most = 0, guns = 0
    const per: number[] = []
    for (let seed = 1; seed <= 40; seed++) {
      const [s, rng] = game(3 + (seed % 7), seed)
      let was = '', n = 0, had: string | undefined
      play(s, rng, () => {
        if (s.bottle && s.bottle !== had) {
          const b = Object.values(s.r!.bets).filter((x) => !x.pass)
          expect(s.r!.kind).toBe('normal'); expect(s.r!.who[0]).toBe(s.bottle); expect(s.r!.ok[s.bottle]).toBe(true)
          expect(b.filter((x) => x.side === 'no').length * 2).toBeGreaterThanOrEqual(b.length)
        }
        had = s.bottle
        const f = s.flame, k = s.phase + s.seq
        if (f) { expect(f.lost).toBeLessThanOrEqual(f.max); most = Math.max(most, f.lost / f.max) }
        if (k === was) return
        was = k
        if (s.phase === 'shot') guns++
        if (s.phase === 'brand') { n++; thrown++; expect(s.molo!.by).not.toBe(f!.pid) }
        if (s.phase === 'loeschen') { expect(f!.out).toBe(true); if (f!.saved) saved++; else { empty++; expect(f!.lost).toBe(f!.max) } }
      })
      expect(s.flame).toBeUndefined()
      expect(n).toBeLessThanOrEqual(4)
      // Zweimal brennt nur, wenn alle anderen schon dran waren
      const u = new Set(s.burned).size
      expect(u === s.burned!.length || u >= s.players.length - 1).toBe(true)
      per.push(n)
    }
    console.log(`Molotow in 40 Partien: ${thrown} geworfen, ${saved} selbst gelöscht, ${empty} ausgebrannt, je Partie ${per.join(' ')}, Schrotflinte ${guns}`)
    expect(thrown).toBeGreaterThan(95); expect(thrown).toBeLessThan(155); expect(guns).toBeGreaterThan(thrown * 2); expect(saved).toBeGreaterThan(0)
  }, 60000)
  it('nur der Werfer wählt, und nie sich selbst; je Frage wird genau einmal gezahlt', () => {
    let seen = 0
    for (let seed = 1; seed <= 12; seed++) {
      const [s, rng] = game(5, seed)
      let last = -1
      play(s, rng, (t) => {
        if (s.phase === 'wurf' && last !== s.seq) {
          last = s.seq
          const by = s.molo!.by, o = fuel(s), x = s.players.find((p) => p.id !== by)!.id
          expect(o).not.toContain(by)
          expect(act(s, x, { t: 'wurf', pid: o[0] }, t, rng)).toBe(false)
          expect(act(s, by, { t: 'wurf', pid: by }, t, rng)).toBe(false)
          expect(act(s, by, { t: 'wurf', pid: o[0] }, t, rng)).toBe(true)
          expect(s.flame!.pid).toBe(o[0]); seen++
        }
        if (s.phase === 'payout') expect(s.r!.pays.filter((p) => p.text === 'verbrannt').length).toBeLessThanOrEqual(1)
      })
    }
    expect(seen).toBeGreaterThan(5)
  }, 60000)
  it('abgeschaltet kommt er nie', () => {
    const [s, rng] = game(5, 4)
    s.settings.molo = false
    play(s, rng, () => expect(s.molo ?? s.flame ?? s.bottle).toBeUndefined())
  }, 30000)
})

describe('Bilderfragen', () => {
  it('kommen selten, nur in passenden Runden, und jedes Bild ist da', () => {
    const files = new Set(readdirSync('public/bild'))
    for (const q of QUESTIONS) if (q.pic) expect(files.has(q.pic + '.webp'), q.q).toBe(true)
    let all = 0, pics = 0
    for (let g = 0; g < 60; g++) {
      const [s, rng] = game(6, 900 + g)
      for (; s.r; nextRound(s, 0, rng)) {
        if (s.r.q < 0) continue
        const q = asked(s.r)
        all++
        if (!isPic(q)) continue
        pics++
        expect(['normal', 'all', 'duel', 'team'], s.r.kind + ' ' + q.q).toContain(s.r.kind)
      }
    }
    console.log('Bilderfragen', pics, 'von', all)
    expect(pics).toBeGreaterThan(10)
    expect(pics / all).toBeGreaterThan(0.09)
    expect(pics / all).toBeLessThan(0.145)
  })
})
describe('Emoji-Rätsel', () => {
  it('der Schnellste bekommt am meisten, Fehlversuche kosten nichts, drei Rätsel', () => {
    const [s, rng] = game(4, 7)
    s.plan = [{ ...s.plan[0], kind: 'emoji', mod: 'none', who: [] }]
    s.idx = -1
    nextRound(s, 0, rng)
    for (let i = 0; i < 6 && s.phase !== 'emoji'; i++) advance(s, 0, rng)
    const ids = s.players.map((p) => p.id), before = new Map(s.players.map((p) => [p.id, p.chips]))
    for (let n = 1; n <= EMOJIS; n++) {
      expect(s.phase).toBe('emoji')
      expect(asked(s.r!).c).toBe('emoji')
      expect(act(s, ids[0], { t: 'answer', text: 'Quatsch mit Soße' }, 0, rng)).toBe(true)
      expect(viewFor(s, ids[0], 0).r!.emo!.miss).toBe('Quatsch mit Soße')
      // Die Lösung darf vor der Auflösung nicht auf dem Handy stehen
      expect(JSON.stringify(viewFor(s, ids[1], 0).r)).not.toContain(asked(s.r!).a[0])
      for (const id of [ids[1], ids[0], ids[2], ids[3]]) act(s, id, { t: 'answer', text: asked(s.r!).a[0] }, 0, rng)
      expect(s.phase).toBe('geloest')
      advance(s, 0, rng)
    }
    expect(s.phase).toBe('payout')
    const won = (id: string) => s.players.find((p) => p.id === id)!.chips - before.get(id)!
    expect(won(ids[1])).toBeGreaterThan(won(ids[0]))
    expect(won(ids[3])).toBeGreaterThan(0)
    expect(emojiPay(9)).toBe(emojiPay(3))
  })
})
