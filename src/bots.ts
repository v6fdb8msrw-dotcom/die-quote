import { FIELDS, handValue, TABLE_MIN } from './casino'
import { act, barTargets, bombOf, answering, bettors, tableMax, dummTurn, targets, teamOf, type Msg, type State } from './engine'
import { LISTS } from './lists'
import { options, QUESTIONS, quick } from './questions'

const LIES = ['Käsefondue', 'Helmut Kohl', 'Osnabrück', 'Seegurke', '1987', 'Der Mond', 'Lasagne', 'Dieter Bohlen', 'Bielefeld', 'Drei', 'Waschbär', 'Portugal']

/** Testspieler (nur über ?bots=N): spielen eine ganze Partie ohne Handys durch. */
export function botMove(s: State, pid: string, rng: () => number): Msg | null {
  const me = s.players.find((p) => p.id === pid)!
  const c = s.casino
  switch (s.phase) {
    case 'tresen': { const o = barTargets(s); return s.bar?.by === pid ? { t: 'bar', pid: o[Math.floor(rng() * o.length)] } : null }
    case 'einsatz': return c!.ready.includes(pid) ? null : { t: 'table', bets: { bj: [TABLE_MIN, tableMax(s, pid)][Math.floor(rng() * 2)] } }
    case 'roulette': {
      if (c!.ready.includes(pid)) return null
      const f = Object.keys(FIELDS).filter((x) => !/^n\d/.test(x)), out = f[Math.floor(rng() * f.length)]
      return { t: 'table', bets: { [out]: Math.max(TABLE_MIN, tableMax(s, pid) - 40), ...(tableMax(s, pid) > 100 ? { ['n' + Math.floor(rng() * 37)]: 20 } : {}) } }
    }
    case 'karten': return !c!.hands[pid] || c!.ready.includes(pid) ? null : { t: handValue(c!.hands[pid]) < 16 ? 'hit' : 'stand' }
  }
  const r = s.r
  if (!r) return null
  const q = QUESTIONS[r.q]
  const reply = (): Msg => ({ t: 'answer', text: rng() < 0.62 ? q.a[0] : q.opts ? q.opts[0] : q.tol !== undefined ? String(Math.round(Number(q.a[0]) * 1.7)) : ['Keine Ahnung', 'Banane', '42', 'Lothar Matthäus'][Math.floor(rng() * 4)] })
  if (me.chips < 50 && !r.bets[pid] && s.phase === 'bet') return { t: 'loan' }
  const selfOpen = r.kind === 'normal' && r.who[0] === pid && r.selfStake === null
  if (selfOpen && (s.phase === 'stake' || (s.phase === 'bet' && r.mod === 'blind'))) return { t: 'selfStake', amt: Math.min(me.chips, 100 + 50 * Math.floor(rng() * 4)) }
  switch (s.phase) {
    case 'bet': {
      if (!bettors(s).includes(pid) || r.bets[pid]) return null
      if (me.chips < 10) return { t: 'pass' }
      const t = targets(s, pid)
      const amt = rng() < 0.08 ? me.chips : Math.min(me.chips, [50, 80, 150, 250, 400][Math.floor(rng() * 5)])
      return { t: 'bet', on: t[Math.floor(rng() * t.length)], side: rng() < 0.55 ? 'yes' : 'no', amt }
    }
    case 'answer': {
      if (!answering(s).includes(pid) || r.typed[pid] !== undefined) return null
      return r.kind === 'near' ? { t: 'answer', text: String(Math.round(Number(q.a[0]) * (0.6 + rng() * 0.8))) } : reply()
    }
    case 'lie': return r.lies[pid] === undefined ? { t: 'lie', text: LIES[Math.floor(rng() * LIES.length)] } : null
    case 'bid': return r.bids[pid] === undefined ? { t: 'bid', amt: rng() < 0.25 ? 0 : Math.floor(Math.max(0, me.chips) * rng() * 0.4) } : null
    case 'poll': return r.polls[pid] ? null : { t: 'poll', pid: s.players[Math.floor(rng() * s.players.length)].id }
    case 'blitz': {
      if (r.who[0] !== pid || rng() > 0.5) return null
      const o = options(quick(q))!
      return { t: 'answer', text: rng() < 0.7 ? q.a[0] : o[Math.floor(rng() * o.length)], n: r.count }
    }
    case 'liste': {
      if (r.who[0] !== pid || rng() > 0.4) return null
      const a = LISTS[r.li].a
      return { t: 'answer', text: rng() < 0.75 ? a[Math.floor(rng() * a.length)][0] : 'Banane ' + r.count, n: r.count }
    }
    case 'buzz':
      return !r.locked.includes(pid) && (r.kind === 'team' ? teamOf(r, pid) : r.who.includes(pid)) ? { t: 'buzz' } : null
    case 'say': return dummTurn(s) === pid ? { t: 'said' } : null
    case 'judge': return dummTurn(s) !== pid && r.judged[pid] === undefined ? { t: 'judge', ok: rng() < 0.7 } : null
    case 'vote': {
      const c = r.wrong.map((w) => w.pid).filter((i) => i !== pid)
      return !r.votes[pid] && c.length ? { t: 'vote', pid: c[Math.floor(rng() * c.length)] } : null
    }
    case 'aim': { const o = s.players.filter((p) => p.id !== pid); return s.gun?.by === pid ? { t: 'shoot', pid: o[Math.floor(rng() * o.length)].id } : null }
    case 'karte': return s.read?.includes(pid) ? null : { t: 'read' }
    case 'heiss': {
      if (s.nade?.at !== pid) return null
      const a = bombOf(s).a
      return { t: 'answer', text: rng() < 0.75 ? a[Math.floor(rng() * a.length)][0] : 'Quatschwort' }
    }
    case 'wahl': return r.who[0] === pid ? { t: 'wahl', n: Math.floor(rng() * 2) } : null
    case 'double': return r.who[0] === pid ? { t: 'double', yes: rng() < 0.5 } : null
  }
  return null
}
export function botStep(s: State, ids: string[], now: number, rng: () => number, share = 0.35): boolean {
  let changed = false
  for (const id of ids) {
    if (rng() > share) continue
    const m = botMove(s, id, rng)
    if (m) changed = act(s, id, m, now, rng) || changed
  }
  return changed
}
