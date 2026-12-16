import { check, norm } from './text'
export { check, norm }
import { PROMPTS } from './prompts'
import { beat, FIELDS, type Game, handValue, NUMBER_MAX, spinResult, TABLE_MIN } from './casino'
import { BOMBS } from './begriffe'
import { findIn, LIST_MISSES, LIST_NEED, LISTS } from './lists'
import { CATS, options, QUESTIONS, quick, solution, type Question } from './questions'

/**
 * Reine Spiellogik. Läuft nur auf dem Hauptgerät (Fernseher/Laptop).
 * `act` verarbeitet Eingaben der Handys, `tick` lässt die Zeit laufen.
 * Handys bekommen ausschließlich `viewFor(...)`: darin stehen nie fremde Einsätze,
 * bevor aufgelöst wird (Ausnahme: der Insider).
 */

export type Kind = 'normal' | 'all' | 'duel' | 'team' | 'dumm' | 'bluff' | 'geier' | 'auktion' | 'near' | 'blitz' | 'wer' | 'liste' | 'kopfgeld' | 'don' | 'finale'
/** Spezialrunden und wie viele Leute sie mindestens brauchen */
export const SPECIALS: [Kind, number][] = [['liste', 2], ['all', 2], ['duel', 3], ['dumm', 3], ['team', 4], ['bluff', 3], ['geier', 2], ['auktion', 2], ['near', 3], ['blitz', 2], ['wer', 3]]
/** Diese Runden lost niemand aus, sie brauchen einen Anlass: Den Sheriff ruft ein klarer Vorsprung, den Don ein verzocktes All-in oder ein Kredit */
export const VISITS: Kind[] = ['kopfgeld', 'don']
const isGuestSolo = (k: Kind) => k === 'kopfgeld'
export type Mod = 'none' | 'blind' | 'sturz' | 'insider'
export type Phase =
  | 'lobby' | 'title' | 'stake' | 'quote' | 'bet' | 'lift' | 'answer' | 'reveal' | 'payout' | 'double'
  | 'buzz' | 'say' | 'judge' | 'vote' | 'voted' | 'debts' | 'final'
  | 'lie' | 'bid' | 'sold' | 'blitz' | 'poll' | 'liste'
  | 'bank' | 'aim' | 'shot'
  | 'runde' | 'wahl' | 'halbzeit' | 'tresen' | 'zeche'
  | 'roulette' | 'kugel' | 'einsatz' | 'karten' | 'haus' | 'kasse'
  | 'granate' | 'heiss' | 'boom' | 'karte'

/** Erklärkarten: eine je Rundenart und eine für die Granate (Texte in regeln.ts) */
export type CardId = Kind | 'granate' | 'bar' | Game

export interface Player {
  id: string
  name: string
  color: number
  photo: string
  online: boolean
  chips: number
  loans: number[]
  lives: number
  bets: number
  hits: number
  answered: number
  right: number
  /** Richtige Wetten in Folge, ab zwei darf man schießen */
  streak?: number
}
export interface Bet {
  /** Spieler-ID, Team „A“/„B“, Bluff-Antwort „o0“ oder Blitz-Bereich „b0“ */
  on: string
  side: 'yes' | 'no'
  amt: number
  pass: boolean
}
export interface Pay {
  pid: string
  delta: number
  text: string
  ok: boolean
}
export interface PlanItem {
  kind: Kind
  mod: Mod
  who: string[]
}
export interface Wrong {
  pid: string
  q: string
  a: string
}
export interface Round {
  kind: Kind
  mod: Mod
  /** normal: der Antwortende, duel: beide, sonst alle */
  who: string[]
  teams: { A: string[]; B: string[] }
  q: number
  quotes: Record<string, { yes: number; no: number }>
  bets: Record<string, Bet>
  selfStake: number | null
  typed: Record<string, string>
  ok: Record<string, boolean>
  insider: string | null
  /** Doppelt oder nichts: Gewinn, der auf dem Spiel steht */
  doubling: number
  doubled: boolean
  overrides: string[]
  step: number
  buzzed: string | null
  locked: string[]
  winner: string | null
  score: { A: number; B: number }
  count: number
  turn: number
  wrong: Wrong[]
  judged: Record<string, boolean>
  votes: Record<string, string>
  loser: string | null
  lifeLost: string[]
  /** „Der Dümmste fliegt“: an die Zahl der Leute angepasst */
  lives?: number
  passes?: number
  pays: Pay[]
  /** Der Letzte darf sich aus zwei Fragen die Kategorie aussuchen */
  choice?: number[]
  /** Bluff: wahre und erfundene Antworten; `by` sind die Erfinder, leer heißt wahr oder aus dem Vorrat */
  list: { id: string; text: string; by: string[]; ok: boolean }[]
  lies: Record<string, string>
  /** Bluff: hat aus Versehen die richtige Antwort eingetippt */
  nope: string[]
  bids: Record<string, number>
  /** Auktion: bezahlter Preis. Pleitegeier: seine Beute */
  price: number
  polls: Record<string, string>
  ask: string | null
  points: number
  last: { text: string; right: string; ok: boolean; dup?: boolean } | null
  /** „Nenne fünf“: Nummer der Liste, gefundene Einträge und Fehlversuche */
  li: number
  found: string[]
  miss: string[]
}
export interface Settings {
  length: 2 | 3 | 4
  /** abgewählte Spezialrunden */
  off: Kind[]
  /** Flinte abschaltbar */
  gun?: boolean
  nade?: boolean
  /** Erklärkarten abschaltbar */
  cards?: boolean
  /** Roulette und Blackjack, Barkeeper */
  casino?: boolean
  bar?: boolean
  passes: 1 | 2 | 3
  lives: 1 | 2
}
export type Stats = Record<string, Record<string, { n: number; r: number }>>
export interface State {
  phase: Phase
  until: number | null
  total: number
  pausedLeft: number | null
  players: Player[]
  /** Nachzügler: kommen zur nächsten Runde an den Tisch */
  waiting?: Player[]
  /** Bringt der Besuch einen Kredit, ruht so lange die Phase `hold` */
  guest?: string
  hold?: { phase: Phase; left: number; total: number }
  /** Wer schießt auf wen (`by` ist beim Kopfgeld der Sheriff), und in welcher Runde zuletzt geschossen wurde */
  gun?: { by: string; at: string | null; amt: number }
  lastShot?: number
  /** Granate: wer sie hat, welche Kategorie (`li` in BOMBS), was schon genannt wurde, letzter Versuch, Sekunden je Zug, „Zählt doch“-Stimmen */
  nade?: { at: string; li: number; used: string[]; last: { by: string; text: string; ok: boolean; dup?: boolean } | null; secs: number; votes: string[]; amt: number }
  /** Wann heute noch eine Granate kommt, als Anteil der Partie */
  nades?: number[]
  /** Feste Termine der übrigen Extras, als Anteil der Partie */
  slots?: { kind: 'casino' | 'halb' | 'bar'; at: number }[]
  /** Der Letzte (`by`) schickt den Barkeeper zu `at` */
  bar?: { by: string; at: string | null; amt: number }
  /** Bei wem der Barkeeper schon kassiert hat */
  barred?: string[]
  /** Welche Casino-Spiele noch kommen: eins in der Mitte, eins vor dem Finale */
  games?: Game[]
  endGame?: boolean
  casino?: {
    game: Game
    /** Roulette: Einsätze je Feld. Blackjack: alles unter „bj“ */
    bets: Record<string, Record<string, number>>
    ready: string[]
    /** Wer zu wenig hat, spielt mit Chips vom Haus und kann nichts verlieren */
    free: string[]
    n: number
    deck: number[]
    hands: Record<string, number[]>
    bank: number[]
    out: Record<string, number>
  }
  /** Jemand hat sich verzockt oder Geld geliehen: Der Don ist unterwegs */
  heat?: boolean
  /** Runden, in denen Sheriff, Don oder Barkeeper da waren */
  visits?: { kind: Kind; at: number; who?: string }[]
  settings: Settings
  /** Karten, die diese Partie schon dran waren, und wer die aktuelle gelesen hat */
  cards?: CardId[]
  read?: string[]
  plan: PlanItem[]
  idx: number
  r: Round | null
  used: number[]
  stats: Stats
  /** Ergebnisse dieses Abends, ändern die Quoten erst danach */
  log: { name: string; cat: string; d: number; ok: boolean; g?: number }[]
  seq: number
}

export type Msg =
  | { t: 'hello'; name: string; photo: string }
  | { t: 'selfStake'; amt: number }
  | { t: 'bet'; on: string; side: 'yes' | 'no'; amt: number }
  | { t: 'pass' }
  | { t: 'read' }
  | { t: 'answer'; text: string; n?: number }
  | { t: 'lie'; text: string }
  | { t: 'bid'; amt: number }
  | { t: 'poll'; pid: string }
  | { t: 'buzz' }
  | { t: 'said' }
  | { t: 'judge'; ok: boolean }
  | { t: 'vote'; pid: string }
  | { t: 'double'; yes: boolean }
  | { t: 'override' }
  | { t: 'loan' } | { t: 'shoot'; pid: string }
  | { t: 'wahl'; n: number } | { t: 'bar'; pid: string }
  | { t: 'table'; bets: Record<string, number> } | { t: 'hit' } | { t: 'stand' }
  | { t: 'look'; dir: 1 | -1 }

export const START_CHIPS = 1000
export const MAX_PLAYERS = 10
export const LOAN = 100
export const LOAN_LIMIT = 50
export const SELF_MIN = 100
const ALLIN_SHARE = 0.8
/** Auktion: Gewinn für die richtige Antwort, je nach Schwierigkeit */
export const PRIZE: Record<number, number> = { 1: 300, 2: 500, 3: 800 }
/** 60 Sekunden: darauf kann man setzen */
export const RANGES = [{ text: '0 bis 2', to: 2, yes: 3.5 }, { text: '3 bis 5', to: 5, yes: 2.3 }, { text: '6 bis 8', to: 8, yes: 2.6 }, { text: '9 oder mehr', to: Infinity, yes: 4.5 }]
export const rangeOf = (points: number) => 'b' + RANGES.findIndex((x) => points <= x.to)
export const nearPot = (n: number) => 50 * n
const FOOLED = 100
/** So viele richtige Wetten in Folge laden die Flinte, so viele Chips verliert der Getroffene */
export const STREAK = 2
export const LOOT = 100
/** So viele Runden ist die Flinte danach leer */
const RELOAD = 3
/** So viel kostet es, wenn die Granate bei einem hochgeht */
export const NADE = 150
/** Sekunden für den ersten Begriff; mit jeder richtigen Antwort wird es etwas knapper */
const FUSE = { from: 15, less: 0.5, min: 5 }
/** Name des Schützen beim Kopfgeld */
export const SHERIFF = 'sheriff'
/** Schutzgeld: So viel kostet eine falsche Antwort */
export const PROTECTION = 150
/** Der Barkeeper: Der Letzte schickt ihn zu jemandem, der muss so viel Trinkgeld blechen, und das bekommt der Letzte */
export const tipOf = (chips: number) => Math.min(clamp(r5(chips * 0.2), 100, 500), Math.max(0, chips))
/** So viel zahlt der Sheriff, wenn der Gejagte es weiß */
export const BOUNTY = 300
/** Ab diesem Vorsprung vor dem Zweiten kommt der Sheriff */
const LEAD = 1.3
/** So viele Runden hat der Tisch danach mindestens Ruhe vor dem Sheriff: einmal reihum plus drei */
export const sheriffGap = (players: number) => players + 3
/** Abstand zwischen zwei Besuchen in Runden */
const VISIT_GAP = 4

/** „Nenne fünf“: darauf kann man setzen, Quoten je Schwierigkeit */
export const LIST_RANGES = [{ text: '0 bis 2', to: 2, yes: [2.8, 2.2, 1.6] }, { text: '3 oder 4', to: 4, yes: [2.6, 2.4, 3.2] }, { text: 'Alle 5', to: Infinity, yes: [1.8, 3, 5] }]
/** Chips je richtige Antwort; alle fünf bringen noch einmal 200 dazu */
export const LIST_PAY: Record<number, number> = { 1: 50, 2: 80, 3: 120 }
export const betText = (id: string) => (id[0] === 'n' ? LIST_RANGES[Number(id[1])].text : RANGES[Number(id[1])].text)

const r5 = (n: number) => Math.round(n / 5) * 5
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
const nameKey = (n: string) => n.trim().toLowerCase()

export function newState(stats: Stats = {}, used: number[] = [], settings?: Settings): State {
  return {
    phase: 'lobby', until: null, total: 0, pausedLeft: null, players: [],
    settings: { length: 3, passes: 3, lives: 2, ...settings, off: (settings?.off ?? []).filter((k) => VISITS.includes(k) || SPECIALS.some(([x]) => x === k)) },
    plan: [], idx: -1, r: null, used, stats, log: [], seq: 0,
  }
}

export const P = (s: State, id: string) => s.players.find((p) => p.id === id)!
export const isAllIn = (amt: number, chips: number) => amt > 0 && amt >= chips * ALLIN_SHARE
export const loanCost = (nth: number) => (nth === 0 ? 150 : 200)
export const debt = (p: Player) => p.loans.reduce((a, b) => a + b, 0)
export const worth = (p: Player) => p.chips - debt(p)
/** Grobe Menge für den Fernseher: 1 wenig, 2 mittel, 3 viel – mehr erfährt niemand. */
export const rough = (amt: number) => (amt <= 0 ? 0 : amt < 100 ? 1 : amt < 300 ? 2 : 3)

// ---------- Antworten prüfen ----------

/** Passt die Antwort zur Frage? Auswahl: genau die richtige Option. Schätzfrage: nah genug dran. */
export function solves(text: string, q: Question): boolean {
  if (q.opts) return norm(text) === norm(q.a[0])
  if (q.tol !== undefined) {
    const n = num(text)
    return n !== null && Math.abs(n - Number(q.a[0])) <= q.tol
  }
  // „Deflation“ ist kein Tippfehler von „Inflation“
  if (q.alt?.some((x) => norm(x) === norm(text))) return false
  return check(text, q.a) || check(text, surnames(q))
}
/** Wird nach einem Menschen gefragt, genügt der Nachname („Jackson“), solange keine falsche Antwort genauso heißt. */
const WHO = /^(Wer|Wen|Wem|Wessen|Von wem|Nach wem|Mit wem|Welche Figur|Welche[rs]? (\S+ )?\S*(Schauspieler|Sänger|Rapper|Musiker|Boxer|Torwart|Läufer|Komponist|Maler|kämpfer|Gitarrist|Trainer|Stürmer|Spieler|Star|Quarterback|figur|boss|Präsident|Frau|Darsteller|Regisseur|Moderator|Komiker|Kanzler)(in)?)(?=[\s?]|$)/
const last = (x: string) => x.trim().split(/\s+/).at(-1)!
export function surnames(q: Question): string[] {
  if (!WHO.test(q.q)) return []
  const taken = (q.alt ?? []).map((x) => norm(last(x)))
  return q.a.filter((x) => /^\p{Lu}\S* (\S+ )*\p{Lu}\S{2,}$/u.test(x) && !/ (und|oder) /.test(x)).map(last).filter((x) => !taken.includes(norm(x)))
}
/** Zahl aus einer getippten Schätzung lesen („1.200 m“ → 1200). */
export function num(text: string): number | null {
  const m = text.replace(/(\d)[. ](?=\d{3}(\D|$))/g, '$1').replace(',', '.').match(/-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : null
}
/** Wie weit liegt die Schätzung daneben? */
export function off(r: Round, id: string): number {
  const n = num(r.typed[id] ?? '')
  return n === null ? Infinity : Math.abs(n - Number(QUESTIONS[r.q].a[0]))
}

// ---------- Quoten ----------

const BASE: Record<number, number> = { 1: 0.78, 2: 0.55, 3: 0.35 }
export function chance(stats: Stats, name: string, cat: string, d: number): number {
  const st = stats[nameKey(name)] ?? {}
  const c = st[cat] ?? { n: 0, r: 0 }
  const all = Object.values(st).reduce((a, b) => ({ n: a.n + b.n, r: a.r + b.r }), { n: 0, r: 0 })
  // r = Summe (Ergebnis − Erwartung): positiv heißt besser als gedacht
  return clamp(BASE[d] + (0.7 * c.r) / (c.n + 2) + (0.3 * all.r) / (all.n + 5), 0.18, 0.88)
}
/** Bei Auswahlfragen kann man raten: das steckt in den Quoten. */
export const guess = (q: Question) => (!q.opts ? 0 : q.opts.length > 1 ? 0.2 : 0.35)
const lucky = (p: number, g: number) => p + (1 - p) * g
const odds = (stats: Stats, name: string, q: Question) => Math.min(0.9, lucky(chance(stats, name, q.c, q.d), guess(q)))
const quote = (p: number) => Math.round(clamp(0.98 / p, 1.1, 5) * 10) / 10
export function quotesFor(s: State, pid: string, q: Question, mod: Mod) {
  const p = odds(s.stats, P(s, pid).name, q)
  const yes = quote(p)
  const no = quote(1 - p)
  return mod === 'sturz' ? { yes: no, no: yes } : { yes, no }
}
/** Nach dem Abend: Ergebnisse in die dauerhaften Quoten übernehmen. */
export function mergeStats(s: State): Stats {
  const out: Stats = structuredClone(s.stats)
  for (const l of s.log) {
    const c = ((out[nameKey(l.name)] ??= {})[l.cat] ??= { n: 0, r: 0 })
    // alte Abende verblassen langsam
    c.n = c.n * 0.97 + 1
    c.r = c.r * 0.97 + ((l.ok ? 1 : 0) - lucky(BASE[l.d], l.g ?? 0))
  }
  return out
}

/** Gewinn (ohne Einsatz). All-in bringt höchstens das Doppelte des Einsatzes. */
export function profit(amt: number, factor: number, chips: number, blind = false): number {
  let p = amt * factor * (blind ? 2 : 1)
  if (isAllIn(amt, chips)) p = Math.min(p, amt * 2)
  return r5(p)
}

// ---------- Ablauf ----------

type Rng = () => number
const shuffle = <T,>(a: T[], rng: Rng) => {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x
}

export function makePlan(s: State, rng: Rng): PlanItem[] {
  const ids = s.players.map((p) => p.id)
  // Je mehr Leute, desto weniger Einzelrunden pro Kopf, sonst dauert der Abend zu lange
  const n = Math.max(1, s.settings.length - (ids.length >= 7 ? 2 : ids.length >= 5 ? 1 : 0))
  const mods = shuffle<Mod>(['blind', 'sturz', ...(ids.length > 2 ? (['insider'] as Mod[]) : []), 'blind', 'sturz'], rng)
  const normals: PlanItem[] = []
  for (let pass = 0; pass < n; pass++) {
    const order = shuffle(ids, rng)
    // Im ersten Durchgang höchstens eine Sonderregel, damit alle reinkommen
    const hot = new Set(shuffle(order, rng).slice(0, pass === 0 ? 1 : Math.ceil(ids.length / 2)))
    for (const id of order) normals.push({ kind: 'normal', mod: hot.has(id) ? mods[normals.length % mods.length] : 'none', who: [id] })
  }
  // Spezialrunden gleichmäßig dazwischen; erst wenn jede dran war, wiederholt sich eine
  const kinds = SPECIALS.filter(([k, min]) => ids.length >= min && !s.settings.off.includes(k)).map(([k]) => k)
  // „Nenne fünf“ kommt öfter als die anderen
  const lists = kinds.includes('liste') ? { 2: 2, 3: 3, 4: 4 }[s.settings.length] : 0
  const rest = kinds.filter((k) => k !== 'liste')
  const other = !rest.length ? 0 : { 2: 3, 3: 6, 4: 10 }[s.settings.length]
  const count = lists + other
  const specials: Kind[] = []
  // „Der Dümmste fliegt“ gehört in jede Partie, sobald genug Leute da sind
  if (other && rest.includes('dumm')) specials.push(...shuffle<Kind>(['dumm', ...shuffle(rest.filter((k) => k !== 'dumm'), rng).slice(0, other - 1)], rng))
  while (specials.length < other) specials.push(...shuffle(rest, rng).slice(0, other - specials.length))
  for (let i = 0; i < lists; i++) specials.splice(Math.round(((i + 0.5) * count) / lists), 0, 'liste')
  let star: string[] = []
  const next = () => (star.length ? star : (star = shuffle(ids, rng))).pop()!
  const plan: PlanItem[] = []
  let done = 0
  normals.forEach((x, i) => {
    plan.push(x)
    for (; done < Math.round(((i + 1) / normals.length) * count); done++) {
      const kind = specials[done]
      const a = kind === 'duel' || kind === 'blitz' || kind === 'liste' ? next() : ''
      let b = kind === 'duel' ? next() : ''
      if (b && b === a) b = ids.find((i) => i !== a)!
      plan.push({ kind, mod: 'none', who: kind === 'duel' ? [a, b] : kind === 'blitz' || kind === 'liste' ? [a] : kind === 'geier' || kind === 'auktion' ? [] : ids })
    }
  })
  return plan
}

/** Geschätzte Dauer der Partie in Minuten, auf 5 gerundet (mit Testspielern gemessen). */
export function minutes(s: State): number {
  const n = s.players.length
  const sum = makePlan(s, () => 0.5).reduce((a, x) => a + (x.kind === 'dumm' ? 6.5 : 1.15 + n * 0.05), 0) + (s.settings.length === 2 ? 2.5 : 4) * 1.3 + 3 + (s.settings.casino === false ? 0 : 3)
  return Math.max(5, Math.round(sum / 5) * 5)
}

/** Diese Kategorien kommen öfter dran als die anderen */
const WEIGHT: Record<string, number> = { geschichte: 3, fussball: 3, autos: 3, sport: 2, film: 2, serien: 2, musik: 2, rap: 2, erde: 2, promis: 2, games: 2, essen: 2, spruch: 2, marken: 2 }
function pick(s: State, rng: Rng, want: number[], fits: (q: Question) => boolean = () => true): number {
  const ok = (q: Question) => fits(q) && (q.c !== 'falle' || fits === dumb)
  const free = (ds: number[]) => {
    const used = new Set(s.used)
    return QUESTIONS.map((_, i) => i).filter((i) => !used.has(i) && ds.includes(QUESTIONS[i].d) && ok(QUESTIONS[i]))
  }
  let pool = free(want)
  if (!pool.length) pool = free([1, 2, 3])
  if (!pool.length) {
    // Vorrat leer: nur die Fragen dieser Art wieder freigeben
    s.used = s.used.filter((i) => i < 0 || !ok(QUESTIONS[i]))
    pool = free(want)
    if (!pool.length) pool = free([1, 2, 3])
  }
  // erst Kategorie, dann Frage, damit große Kategorien nicht dominieren
  const cats = [...new Set(pool.map((i) => QUESTIONS[i].c))].flatMap((c) => Array<string>(c === 'falle' ? 14 : WEIGHT[c] ?? 1).fill(c))
  const cat = cats[Math.floor(rng() * cats.length)]
  const inCat = pool.filter((i) => QUESTIONS[i].c === cat)
  const i = inCat[Math.floor(rng() * inCat.length)]
  s.used.push(i)
  return i
}

const SECS: Partial<Record<Phase, number>> = {
  title: 4.5, stake: 15, quote: 4.2, bet: 40, lift: 7, answer: 30, reveal: 8, payout: 7, double: 12,
  buzz: 25, say: 15, judge: 12, vote: 25, voted: 5, lie: 50, bid: 30, sold: 5, blitz: 60, poll: 30, liste: 60,
  bank: 6.5, aim: 15, shot: 8, granate: 7, boom: 8, runde: 3.4, wahl: 15, halbzeit: 11, tresen: 18, zeche: 9,
  roulette: 45, kugel: 10, einsatz: 25, karten: 30, kasse: 9,
}
const isOpen = (x: Question) => !x.opts && x.tol === undefined
/** „Der Dümmste fliegt“: leichte offene Fragen und als einzige Runde auch Trickfragen */
const dumb = (x: Question) => isOpen(x) && (x.d === 1 || x.c === 'falle')
/** Schätzfragen gibt es nur im Schätzduell, wo der Nächste gewinnt */
const noGuess = (x: Question) => x.tol === undefined
const FITS: Partial<Record<Kind, (q: Question) => boolean>> = {
  // laut antworten: nur offene Fragen. Am Buzzer: nichts mit 50:50 und nichts zum Schätzen
  dumm: dumb,
  duel: (x) => x.opts?.length !== 1 && x.tol === undefined,
  team: (x) => x.opts?.length !== 1 && x.tol === undefined,
  bluff: (x) => !!x.free && x.c !== 'emoji' && !/ oder |Nenne/.test(x.q),
  near: (x) => x.tol !== undefined,
  blitz: (x) => !!quick(x).opts,
  // Nur Auswahlfragen: Beim Don gibt es keinen Streit um Tippfehler
  don: (x) => x.opts?.length === 3,
  finale: (x) => x.opts?.length === 3,
}
const LEVEL: Partial<Record<Kind, number[]>> = { dumm: [1, 2], bluff: [2, 3], geier: [2, 3], kopfgeld: [2, 3], finale: [2], don: [2, 3], near: [1, 2, 3], blitz: [1, 2, 3] }
/** Frage für „Wer von uns?“; benutzte stehen als negative Nummern in `used`. */
function pickPrompt(s: State, rng: Rng): string {
  let free = PROMPTS.map((_, i) => i).filter((i) => !s.used.includes(-1 - i))
  if (!free.length) {
    s.used = s.used.filter((i) => i >= 0 || i <= -1000)
    free = PROMPTS.map((_, i) => i)
  }
  const i = free[Math.floor(rng() * free.length)]
  s.used.push(-1 - i)
  return PROMPTS[i]
}
/** Liste für „Nenne fünf“; benutzte stehen ab −1001 in `used`. */
function pickList(s: State, rng: Rng): number {
  let free = LISTS.map((_, i) => i).filter((i) => !s.used.includes(-1001 - i))
  if (!free.length) {
    s.used = s.used.filter((i) => i > -1001 || i <= -5001)
    free = LISTS.map((_, i) => i)
  }
  const i = free[Math.floor(rng() * free.length)]
  s.used.push(-1001 - i)
  return i
}
function go(s: State, phase: Phase, now: number, secs = SECS[phase]) {
  s.phase = phase
  s.total = (secs ?? 0) * 1000
  s.until = secs ? now + s.total : null
  s.pausedLeft = null
  s.seq++
}

export function start(s: State, now: number, rng: Rng) {
  if (s.players.length < 2) return
  s.players.forEach((p) => Object.assign(p, { chips: START_CHIPS, loans: [], bets: 0, hits: 0, answered: 0, right: 0, streak: 0 }))
  Object.assign(s, { guest: undefined, hold: undefined, gun: undefined, lastShot: undefined, visits: [], heat: false, nade: undefined, bar: undefined, barred: [], casino: undefined, cards: [], endGame: false })
  // Ein- oder zweimal, in einer kurzen Partie nur einmal
  s.nades = [0.2 + rng() * 0.3, ...(s.settings.length > 2 && rng() < 0.6 ? [0.65 + rng() * 0.25] : [])]
  s.log = []
  s.slots = [
    { kind: 'casino', at: 0.3 + rng() * 0.12 }, { kind: 'halb', at: 0.5 }, { kind: 'bar', at: 0.56 + rng() * 0.1 },
    ...(s.settings.length > 2 ? [{ kind: 'bar' as const, at: 0.82 }] : []),
  ]
  s.games = shuffle<Game>(['roulette', 'blackjack'], rng)
  s.plan = [...makePlan(s, rng), { kind: 'finale', mod: 'none', who: [] }]
  s.idx = -1
  nextRound(s, now, rng)
}

export const here = (s: State) => s.players.filter((p) => p.online).map((p) => p.id)
/** Wer gegangen ist, hält den Tisch nicht auf: Seine Runden rutschen nach hinten, bis er wieder da ist. */
function playable(s: State, it: PlanItem): boolean {
  if (['normal', 'duel', 'blitz', 'liste', 'kopfgeld'].includes(it.kind)) return it.who.every((i) => P(s, i)?.online)
  return here(s).length >= (SPECIALS.find(([k]) => k === it.kind)?.[1] ?? 2)
}
/** Nachzügler setzen sich dazu und bekommen noch eine eigene Runde. */
function seatWaiting(s: State, rng: Rng) {
  for (const p of s.waiting ?? []) {
    s.players.push(p)
    if (s.plan[s.idx].kind !== 'finale') s.plan.splice(s.idx + 1 + Math.floor(rng() * Math.max(1, s.plan.length - s.idx - (s.plan.at(-1)?.kind === 'finale' ? 1 : 0))), 0, { kind: 'normal', mod: 'none', who: [p.id] })
  }
  s.waiting = []
}

function nextRound(s: State, now: number, rng: Rng) {
  s.idx++
  if (s.idx < s.plan.length) {
    seatWaiting(s, rng)
    // Sind fast alle weg, ist eher die Verbindung gestört: dann nichts umstellen
    if (here(s).length >= 2) {
      const k = s.plan.findIndex((it, i) => i >= s.idx && playable(s, it))
      // Vor dem Finale fehlen nur noch Leute, die weg sind: ihre Runden entfallen
      if (k > s.idx && s.plan[k].kind === 'finale') s.plan.splice(s.idx, k - s.idx)
      else if (k < 0) s.plan.length = s.idx
      else if (k > s.idx) s.plan.splice(s.idx, 0, ...s.plan.splice(k, 1))
    }
  }
  if (s.idx >= s.plan.length) {
    s.r = null
    const any = s.players.some((p) => p.loans.length)
    if (any) return go(s, 'debts', now, 3 + 2.2 * s.players.filter((p) => p.loans.length).length)
    return finish(s, now)
  }
  const it = s.plan[s.idx]
  if (it.kind === 'finale' && !s.endGame && s.settings.casino !== false) {
    s.idx--
    s.endGame = true
    return openCasino(s, now, rng)
  }
  const ids = here(s).length >= 2 ? here(s) : s.players.map((p) => p.id)
  const everyone = ['don', 'finale', 'all', 'dumm', 'team', 'bluff', 'near', 'wer'].includes(it.kind)
  const mix = shuffle(ids, rng)
  const half = Math.floor(ids.length / 2)
  const mixed = rng() < 0.4 ? [1] : rng() < 0.7 ? [2] : [3]
  const li = it.kind === 'liste' ? pickList(s, rng) : -1
  const q = it.kind === 'wer' || li >= 0 ? 0 : pick(s, rng, LEVEL[it.kind] ?? (it.kind === 'normal' || it.kind === 'auktion' ? mixed : [1, 2]), FITS[it.kind] ?? noGuess)
  const r: Round = {
    kind: it.kind, mod: it.mod, who: everyone ? ids : it.who, teams: { A: mix.slice(0, half), B: mix.slice(half, half * 2) },
    q, quotes: {}, bets: {}, selfStake: null, typed: {}, ok: {}, insider: null, doubling: 0, doubled: false, overrides: [],
    step: 0, buzzed: null, locked: [], winner: null, score: { A: 0, B: 0 }, count: 1, turn: 0, wrong: [],
    judged: {}, votes: {}, loser: null, lifeLost: [], pays: [],
    list: [], lies: {}, nope: [], bids: {}, price: 0, polls: {}, ask: li >= 0 ? LISTS[li].q : it.kind === 'wer' ? pickPrompt(s, rng) : null, points: 0, last: null,
    li, found: [], miss: [],
  }
  s.r = r
  if (it.kind === 'finale') r.who = ranking(s).map((p) => p.id).filter((i) => ids.includes(i)).reverse()
  // Wer hinten liegt, sucht sich die Kategorie aus: aufholen durch Können
  if (it.kind === 'normal' && s.idx > 1 && trails(s, it.who[0])) {
    const c = QUESTIONS[q].c, d = QUESTIONS[q].d
    r.choice = [q, pick(s, rng, [d], (x) => noGuess(x) && x.c !== c)]
  }
  if (it.kind === 'normal' || it.kind === 'all') for (const id of r.who) r.quotes[id] = quotesFor(s, id, QUESTIONS[q], it.mod)
  if (it.kind === 'duel') {
    // So reihen, wie die beiden von der Tischmitte aus gesehen sitzen: links zuerst
    const at = (id: string) => s.players.findIndex((p) => p.id === id), n = s.players.length
    if ((at(it.who[1]) - at(it.who[0]) + n) % n > n / 2) r.who = [it.who[1], it.who[0]]
    const [a, b] = r.who
    const pa = odds(s.stats, P(s, a).name, QUESTIONS[q])
    const pb = odds(s.stats, P(s, b).name, QUESTIONS[q])
    const w = clamp(pa / (pa + pb), 0.2, 0.8)
    r.quotes[a] = { yes: quote(w), no: 0 }
    r.quotes[b] = { yes: quote(1 - w), no: 0 }
  }
  if (it.kind === 'geier') {
    const id = ranking(s).find((p) => ids.includes(p.id))!.id
    r.who = [id]
    r.price = Math.max(0, r5(P(s, id).chips * 0.25))
    r.quotes[id] = quotesFor(s, id, QUESTIONS[q], 'none')
  }
  if (it.kind === 'kopfgeld') {
    r.quotes[it.who[0]] = quotesFor(s, it.who[0], QUESTIONS[q], 'none')
    r.price = clamp(r5(P(s, it.who[0]).chips * 0.2), 100, 600)
  }
  // Auf den Nächsten am Ziel: man selbst zählt nicht mit, darum gibt es einen Gegner weniger
  if (it.kind === 'near') for (const id of ids) r.quotes[id] = { yes: clamp(ids.length - 1, 2, 5), no: 0 }
  if (it.kind === 'blitz') RANGES.forEach((x, i) => (r.quotes['b' + i] = { yes: x.yes, no: 0 }))
  if (it.kind === 'liste') LIST_RANGES.forEach((x, i) => (r.quotes['n' + i] = { yes: x.yes[LISTS[li].d - 1], no: 0 }))
  if (it.kind === 'wer') for (const { id } of s.players) r.quotes[id] = { yes: Math.round(clamp(ids.length * 0.6, 2, 5) * 10) / 10, no: 0 }
  if (it.kind === 'team') r.quotes = { A: { yes: 2, no: 0 }, B: { yes: 2, no: 0 } }
  if (it.kind === 'dumm') {
    // Viele Leute: weniger Fragerunden und nur ein Leben, sonst dauert allein diese Runde eine halbe Stunde
    r.lives = ids.length > 4 ? 1 : s.settings.lives
    r.passes = Math.min(s.settings.passes, Math.max(1, Math.floor(12 / ids.length)))
    s.players.forEach((p) => (p.lives = r.lives!))
    for (const id of ids) r.quotes[id] = { yes: Math.max(2, ids.length - 1), no: 0 }
  }
  if (it.mod === 'insider') r.insider = shuffle(ids.filter((i) => !it.who.includes(i)), rng)[0]
  go(s, 'runde', now)
}
const showTitle = (s: State, now: number) => {
  const r = s.r!
  go(s, 'title', now, VISITS.includes(r.kind) ? 10 : (r.kind === 'normal' && r.mod === 'none') || cardDue(s) ? 3.5 : 6.5)
}
/** Allein auf dem letzten Platz und deutlich hinter dem Ersten? */
const trails = (s: State, id: string) => {
  const on = [...s.players].filter((p) => p.online).sort((a, b) => worth(a) - worth(b))
  return on.length > 1 && on[0].id === id && worth(on[0]) < worth(on[1]) && worth(on[0]) < worth(on.at(-1)!) * 0.85
}

/** Wer darf in dieser Runde wetten? */
export function bettors(s: State): string[] {
  const r = s.r
  if (!r) return []
  const ids = s.players.map((p) => p.id)
  if (r.kind === 'don' || r.kind === 'finale') return []
  return isSolo(r.kind) || r.kind === 'duel' ? ids.filter((i) => !r.who.includes(i)) : ids
}
/** Wer tippt gerade eine Antwort? */
export function answering(s: State): string[] {
  const r = s.r!
  if (r.kind === 'duel' || r.kind === 'team') return r.buzzed ? [r.buzzed] : []
  return r.kind === 'geier' ? s.players.map((p) => p.id) : r.who
}
/** Nur einer steht im Mittelpunkt */
export const isSolo = (k: Kind) => k === 'normal' || k === 'geier' || k === 'auktion' || k === 'blitz' || k === 'liste' || k === 'kopfgeld'
/** Nach der Auflösung zählt genau eine Antwort */
export const isSingle = (k: Kind) => k === 'normal' || k === 'auktion' || k === 'kopfgeld'
/** Schutzgeld: Wann der Don beim i-ten Spieler abdrückt (Sekunden nach der Auflösung) */
export const donAt = (i: number) => 3 + i * 2.2
/** Reihenfolge, in der die Antworten aufgedeckt werden: der Spannendste zuletzt */
export function revealOrder(s: State): string[] {
  const r = s.r!
  if (r.kind === 'geier') return [...s.players.map((p) => p.id).filter((i) => i !== r.who[0]), r.who[0]]
  if (r.kind === 'near') return [...r.who].sort((a, b) => (off(r, b) === off(r, a) ? 0 : off(r, b) - off(r, a)))
  return r.who
}
/** Schätzduell: die Nächsten am Ziel (bei Gleichstand mehrere) */
export function closest(r: Round, ids: string[]): string[] {
  const best = Math.min(...ids.map((i) => off(r, i)))
  return best === Infinity ? [] : ids.filter((i) => off(r, i) === best)
}
/** „Wer von uns?“: Stimmen je Spieler und die Gewählten */
export const pollCount = (r: Round, id: string) => Object.values(r.polls).filter((v) => v === id).length
export function elected(s: State): string[] {
  const top = Math.max(...s.players.map((p) => pollCount(s.r!, p.id)))
  return top ? s.players.map((p) => p.id).filter((i) => pollCount(s.r!, i) === top) : []
}
export const teamOf = (r: Round, id: string): 'A' | 'B' | null => (r.teams.A.includes(id) ? 'A' : r.teams.B.includes(id) ? 'B' : null)

/** Kandidaten, auf die ein Spieler setzen darf. */
export function targets(s: State, pid: string): string[] {
  const r = s.r!
  if (r.kind === 'blitz') return RANGES.map((_, i) => 'b' + i)
  if (r.kind === 'liste') return LIST_RANGES.map((_, i) => 'n' + i)
  if (isSolo(r.kind) || r.kind === 'duel') return r.who
  if (r.kind === 'bluff') return r.list.filter((x) => !x.by.includes(pid)).map((x) => x.id)
  if (r.kind === 'wer') return s.players.map((p) => p.id)
  if (r.kind === 'team') {
    const t = teamOf(r, pid)
    return t ? [t] : ['A', 'B']
  }
  return r.who.filter((i) => i !== pid)
}

const online = (s: State, ids: string[]) => ids.filter((i) => P(s, i)?.online)
const isBlindBet = (r: Round) => r.mod === 'blind' || r.kind === 'duel' || r.kind === 'team' || r.kind === 'dumm' || r.kind === 'geier' || r.kind === 'blitz'
/** Ist die Frage gerade öffentlich sichtbar? */
export function questionVisible(s: State): boolean {
  const r = s.r
  if (!r) return false
  if (!['bet', 'lift', 'answer', 'reveal', 'payout', 'buzz', 'say', 'judge', 'vote', 'voted', 'lie', 'blitz', 'poll', 'liste', 'debts', 'final'].includes(s.phase)) return false
  if (s.phase === 'bet' || s.phase === 'lift') return !isBlindBet(r)
  return s.phase !== 'vote' && s.phase !== 'voted' && !(r.kind === 'dumm' && s.phase === 'payout')
}

export const cardOf = (s: State): CardId => (s.nade ? 'granate' : s.casino ? s.casino.game : s.bar ? 'bar' : s.r!.kind)
/** Kommt jetzt eine Erklärkarte? Die normale Wette wird nur einmal erklärt, Spezialrunden jedes Mal. */
export const cardDue = (s: State) => s.settings.cards !== false && (cardOf(s) === 'bar' ? !s.cards?.includes('bar') : cardOf(s) !== 'normal' || (s.r!.mod === 'none' && !s.cards?.includes('normal')))
/** Beim ersten Mal in Ruhe lesen, danach nur zur Erinnerung. Haben alle „Verstanden“ gedrückt, geht es sofort weiter. */
function showCard(s: State, now: number) {
  const id = cardOf(s), again = !!s.cards?.includes(id)
  s.cards = [...(s.cards ?? []).filter((x) => x !== id), id]
  s.read = []
  go(s, 'karte', now, again ? 7 : 15)
}
function afterCard(s: State, now: number) {
  if (s.nade) return go(s, 'granate', now)
  if (s.casino) return go(s, s.casino.game === 'roulette' ? 'roulette' : 'einsatz', now)
  if (s.bar) return go(s, 'tresen', now)
  afterTitle(s, now)
}
function afterTitle(s: State, now: number) {
  const r = s.r!
  if (r.choice) return go(s, 'wahl', now)
  if (r.kind === 'finale') return go(s, 'bid', now)
  if (r.kind === 'normal') return r.mod === 'blind' ? go(s, 'quote', now) : go(s, 'stake', now)
  if (r.kind === 'duel' || r.kind === 'geier' || isGuestSolo(r.kind)) return go(s, 'quote', now)
  if (r.kind === 'all' || r.kind === 'near' || r.kind === 'don') return go(s, 'answer', now)
  if (r.kind === 'bluff') return go(s, 'lie', now)
  if (r.kind === 'auktion') return go(s, 'bid', now)
  if (r.kind === 'wer') return go(s, 'poll', now)
  go(s, 'bet', now)
}
/** Bluff: Lügen einsammeln, gleiche zusammenlegen, mit Vorrat auffüllen, Wahrheit dazwischen. */
function afterLie(s: State, now: number, rng: Rng) {
  const r = s.r!
  const q = QUESTIONS[r.q]
  const neat = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
  const list = [{ text: neat(q.a[0]), by: [] as string[], ok: true }]
  for (const [id, text] of Object.entries(r.lies)) {
    const same = list.find((x) => !x.ok && norm(x.text) === norm(text))
    if (same) same.by.push(id)
    else list.push({ text: neat(text), by: [id], ok: false })
  }
  // Zu wenige Lügen: mit den falschen Antworten der Frage auffüllen
  for (const x of shuffle(q.opts ?? q.alt ?? [], rng)) {
    if (list.length >= 4) break
    if (!list.some((y) => norm(y.text) === norm(x))) list.push({ text: neat(x), by: [], ok: false })
  }
  r.list = shuffle(list, rng).map((x, i) => ({ id: 'o' + i, ...x }))
  for (const x of r.list) r.quotes[x.id] = { yes: 2.5, no: 0 }
  go(s, 'bet', now, 50)
}
/** Auktion: Das höchste Gebot bekommt die Frage, bei Gleichstand entscheidet das Los. */
function afterBid(s: State, now: number, rng: Rng) {
  const r = s.r!
  if (r.kind === 'finale') return go(s, 'answer', now)
  const top = Math.max(0, ...Object.values(r.bids))
  if (!top) return go(s, 'payout', now, 5)
  const id = shuffle(Object.keys(r.bids).filter((i) => r.bids[i] === top), rng)[0]
  r.who = [id]
  r.price = top
  r.quotes[id] = quotesFor(s, id, QUESTIONS[r.q], 'none')
  go(s, 'sold', now)
}
/** Aufgedeckt wird nur, worauf jemand gesetzt hat, und am Ende die Wahrheit. */
export const bluffOrder = (r: Round) => [...r.list.filter((x) => !x.ok && Object.values(r.bets).some((b) => b.on === x.id)), ...r.list.filter((x) => x.ok)]

function afterBet(s: State, now: number, rng: Rng) {
  const r = s.r!
  if (r.kind === 'normal') {
    if (r.selfStake === null) r.selfStake = defaultStake(s, r.who[0])
    return go(s, 'answer', now)
  }
  if (r.kind === 'all') {
    r.who = shuffle(r.who, rng)
    return go(s, 'reveal', now, 2.6 * (r.who.length + 1) + 2)
  }
  if (r.kind === 'dumm') return go(s, 'say', now)
  if (r.kind === 'geier' || r.kind === 'auktion' || isGuestSolo(r.kind)) return go(s, 'answer', now)
  if (r.kind === 'near') return go(s, 'reveal', now, 2.2 * (r.who.length + 1) + 3)
  if (r.kind === 'bluff') return go(s, 'reveal', now, 3 * bluffOrder(r).length + 5)
  if (r.kind === 'blitz' || r.kind === 'liste') return go(s, r.kind, now)
  if (r.kind === 'wer') return go(s, 'reveal', now, 8)
  go(s, 'buzz', now)
}
const defaultStake = (s: State, id: string) => Math.min(SELF_MIN, Math.max(0, P(s, id).chips))

function log(s: State, id: string, ok: boolean) {
  const q = QUESTIONS[s.r!.q]
  const p = P(s, id)
  p.answered++
  if (ok) p.right++
  s.log.push({ name: p.name, cat: q.c, d: q.d, ok, g: guess(q) })
}

function afterAnswer(s: State, now: number) {
  const r = s.r!
  const q = QUESTIONS[r.q]
  if (r.kind === 'all') {
    for (const id of r.who) r.ok[id] = solves(r.typed[id] ?? '', q)
    return go(s, 'bet', now)
  }
  if (r.kind === 'near') return go(s, 'bet', now)
  if (r.kind === 'don') {
    for (const id of r.who) r.ok[id] = solves(r.typed[id] ?? '', q)
    return go(s, 'reveal', now, donAt(r.who.length) + 1.5)
  }
  if (r.kind === 'finale') {
    for (const id of r.who) r.ok[id] = solves(r.typed[id] ?? '', q)
    return go(s, 'reveal', now, 2.6 * (r.who.length + 1) + 2)
  }
  if (r.kind === 'geier') {
    for (const p of s.players) r.ok[p.id] = solves(r.typed[p.id] ?? '', q)
    return go(s, 'reveal', now, 2.6 * (s.players.length + 1) + 2)
  }
  if (isSingle(r.kind)) {
    r.ok[r.who[0]] = solves(r.typed[r.who[0]] ?? '', q)
    return go(s, 'reveal', now)
  }
  // Buzzer-Runden
  const b = r.buzzed!
  const ok = solves(r.typed[b] ?? '', q)
  r.ok[b] = ok
  if (ok) return buzzWon(s, now, b)
  r.locked.push(...(r.kind === 'team' ? r.teams[teamOf(r, b)!] : [b]))
  r.buzzed = null
  const open = (r.kind === 'team' ? [...r.teams.A, ...r.teams.B] : r.who).filter((i) => !r.locked.includes(i))
  if (!open.length) return buzzWon(s, now, null)
  go(s, 'buzz', now, 12)
}
function buzzWon(s: State, now: number, id: string | null) {
  const r = s.r!
  r.winner = id
  if (r.kind === 'team' && id) r.score[teamOf(r, id)!]++
  go(s, 'reveal', now, r.kind === 'team' ? 5 : 6)
}

function pay(s: State, pid: string, delta: number, text: string, ok: boolean) {
  P(s, pid).chips += delta
  s.r!.pays.push({ pid, delta, text, ok })
}
function settleBet(s: State, pid: string, won: boolean, quoteV: number, label: string, blind: boolean) {
  const b = s.r!.bets[pid]
  if (!b || b.pass) return
  const p = P(s, pid)
  p.bets++
  if (won) p.hits++
  p.streak = won ? (p.streak ?? 0) + 1 : 0
  if (!won && isAllIn(b.amt, p.chips)) s.heat = true
  pay(s, pid, won ? profit(b.amt, quoteV - 1, p.chips, blind) : -b.amt, label, won)
}

function afterReveal(s: State, now: number, rng: Rng) {
  const r = s.r!
  r.pays = []
  if (r.kind === 'normal') {
    const id = r.who[0]
    const ok = r.ok[id]
    log(s, id, ok)
    if (r.doubling) {
      pay(s, id, ok ? r.doubling : -r.doubling, 'Doppelt oder nichts', ok)
      r.doubling = 0
      return go(s, 'payout', now)
    }
    const me = P(s, id)
    const stake = r.selfStake ?? 0
    const gain = ok ? profit(Math.max(stake, 50), r.quotes[id].yes, Math.max(me.chips, 50), r.mod === 'blind') : -stake
    for (const b of bettors(s)) {
      const bet = r.bets[b]
      if (bet && !bet.pass) settleBet(s, b, (bet.side === 'yes') === ok, r.quotes[id][bet.side], bet.side === 'yes' ? 'weiß es' : 'weiß es nicht', r.mod === 'blind')
    }
    // Der Pflichteinsatz ist kein freiwilliges All-in
    if (!ok && stake > SELF_MIN && isAllIn(stake, me.chips)) s.heat = true
    pay(s, id, gain, 'auf sich selbst', ok)
  } else if (r.kind === 'all') {
    for (const id of r.who) log(s, id, r.ok[id])
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, (bet.side === 'yes') === r.ok[bet.on], r.quotes[bet.on][bet.side], `${P(s, bet.on).name} weiß es${bet.side === 'yes' ? '' : ' nicht'}`, false)
    }
    for (const id of r.who) if (r.ok[id]) pay(s, id, 100, 'selbst gewusst', true)
  } else if (r.kind === 'duel') {
    if (r.winner) {
      const w = r.winner
      const l = r.who.find((i) => i !== w)!
      for (const id of bettors(s)) {
        const bet = r.bets[id]
        if (bet && !bet.pass) settleBet(s, id, bet.on === w, r.quotes[w].yes, P(s, bet.on).name, false)
      }
      pay(s, w, 200, 'Duell gewonnen', true)
      pay(s, l, -Math.min(100, Math.max(0, P(s, l).chips)), 'Duell verloren', false)
    }
  } else if (r.kind === 'auktion' || r.kind === 'geier') {
    const id = r.who[0]
    const ok = r.ok[id]
    for (const b of bettors(s)) {
      const bet = r.bets[b]
      if (bet && !bet.pass) settleBet(s, b, (bet.side === 'yes') === ok, r.quotes[id][bet.side], bet.side === 'yes' ? 'weiß es' : 'weiß es nicht', false)
    }
    if (r.kind === 'auktion') {
      log(s, id, ok)
      if (!ok && isAllIn(r.price, P(s, id).chips)) s.heat = true
      pay(s, id, ok ? PRIZE[QUESTIONS[r.q].d] : -r.price, ok ? 'Frage ersteigert und gewusst' : 'Gebot verloren', ok)
    } else {
      for (const p of s.players) if (r.typed[p.id] !== undefined) log(s, p.id, r.ok[p.id])
      const knew = bettors(s).filter((i) => r.ok[i])
      if (ok) pay(s, id, Math.max(100, r.price), 'Beute verteidigt', true)
      else if (knew.length && r.price) {
        pay(s, id, -r.price, 'Beute verloren', false)
        for (const i of knew) pay(s, i, Math.max(5, r5(r.price / knew.length)), 'Anteil an der Beute', true)
      }
    }
  } else if (isGuestSolo(r.kind)) {
    const id = r.who[0], ok = r.ok[id]
    log(s, id, ok)
    const right: string[] = []
    for (const b of bettors(s)) {
      const bet = r.bets[b]
      if (!bet || bet.pass) continue
      settleBet(s, b, (bet.side === 'yes') === ok, r.quotes[id][bet.side], bet.side === 'yes' ? 'weiß es' : 'weiß es nicht', false)
      if (!ok && bet.side === 'no') right.push(b)
    }
    if (ok) pay(s, id, BOUNTY, 'Kopfgeld selbst kassiert', true)
    else if (r.kind === 'kopfgeld') {
      const loot = Math.min(r.price, Math.max(0, P(s, id).chips))
      pay(s, id, -loot, 'vom Sheriff erwischt', false)
      if (loot) for (const i of right) pay(s, i, Math.max(5, r5(loot / right.length)), 'Anteil am Kopfgeld', true)
    }
  } else if (r.kind === 'don') {
    const right = r.who.filter((i) => r.ok[i])
    let pot = 0
    for (const id of r.who) {
      log(s, id, r.ok[id])
      if (r.ok[id]) continue
      const fee = Math.min(PROTECTION, Math.max(0, P(s, id).chips))
      pot += fee
      pay(s, id, -fee, 'Schutzgeld', false)
    }
    // Wussten es alle, zahlt der Don
    for (const id of right) pay(s, id, pot ? Math.max(100, r5(pot / right.length)) : 100, pot ? 'Anteil am Schutzgeld' : 'Der Don zahlt', true)
  } else if (r.kind === 'finale') {
    for (const id of r.who) {
      log(s, id, r.ok[id])
      const amt = r.bids[id] ?? 0
      if (amt) pay(s, id, r.ok[id] ? amt : -amt, r.ok[id] ? 'Finale gewonnen' : 'Finale verloren', r.ok[id])
    }
  } else if (r.kind === 'near') {
    const won = closest(r, r.who)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      // Die eigene Schätzung zählt bei der eigenen Wette nicht mit: absichtlich daneben tippen bringt nichts
      const best = closest(r, r.who.filter((i) => i !== id))
      if (bet && !bet.pass && best.length) settleBet(s, id, best.includes(bet.on), r.quotes[bet.on].yes, `${P(s, bet.on).name} am nächsten`, false)
    }
    const exact = won.length > 0 && off(r, won[0]) === 0
    for (const id of won) pay(s, id, r5((nearPot(r.who.length) * (exact ? 2 : 1)) / won.length), exact ? 'genau getroffen' : 'am nächsten dran', true)
  } else if (r.kind === 'bluff') {
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, r.list.find((x) => x.id === bet.on)!.ok, 2.5, r.list.find((x) => x.id === bet.on)!.ok ? 'Wahrheit erkannt' : 'reingefallen', false)
    }
    for (const x of r.list) {
      const n = Object.values(r.bets).filter((b) => b.on === x.id).length
      if (n) for (const id of x.by) pay(s, id, FOOLED * n, n === 1 ? 'einen reingelegt' : `${n} reingelegt`, true)
    }
  } else if (r.kind === 'blitz') {
    const hit = rangeOf(r.points)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, bet.on === hit, r.quotes[bet.on].yes, `${RANGES[Number(bet.on[1])].text} Punkte`, false)
    }
    if (r.points) pay(s, r.who[0], r.points * 50, r.points === 1 ? '1 Punkt geholt' : `${r.points} Punkte geholt`, true)
  } else if (r.kind === 'liste') {
    const n = r.found.length
    const hit = 'n' + LIST_RANGES.findIndex((x) => n <= x.to)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, bet.on === hit, r.quotes[bet.on].yes, `${betText(bet.on)} Treffer`, false)
    }
    if (n) pay(s, r.who[0], n * LIST_PAY[LISTS[r.li].d] + (n >= LIST_NEED ? 200 : 0), n >= LIST_NEED ? 'alle fünf genannt' : `${n} von 5 genannt`, true)
  } else if (r.kind === 'wer') {
    const won = elected(s)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass && won.length) settleBet(s, id, won.includes(bet.on), r.quotes[bet.on].yes, P(s, bet.on).name, false)
    }
    for (const id of won) pay(s, id, 100, 'Schmerzensgeld', true)
  } else if (r.kind === 'team') {
    const { A, B } = r.score
    const done = r.count >= 3 && A !== B
    if (!done && !(Math.abs(A - B) === 2 && r.count === 2) && r.count < 6) {
      r.count++
      r.q = pick(s, rng, [1, 2], FITS.team)
      Object.assign(r, { typed: {}, ok: {}, buzzed: null, locked: [], winner: null })
      return go(s, 'buzz', now)
    }
    if (A !== B) {
      const w = A > B ? 'A' : 'B'
      r.winner = w
      for (const id of bettors(s)) {
        const bet = r.bets[id]
        if (bet) settleBet(s, id, bet.on === w, 2, bet.on === 'A' ? 'Team Grün' : 'Team Gold', false)
      }
    }
  }
  go(s, 'payout', now)
}

function afterPayout(s: State, now: number, rng: Rng) {
  const r = s.r!
  const id = r.who[0]
  if (r.kind === 'normal' && !r.doubled && r.ok[id] && P(s, id).online) {
    r.doubled = true
    return go(s, 'double', now)
  }
  roundOver(s, now, rng)
}

/** Zwischen zwei Runden passiert höchstens eine Sache: ein fester Termin, die Flinte oder ein Besuch. */
function roundOver(s: State, now: number, rng: Rng) {
  const left = s.plan.length - 1 - s.idx, at = (s.idx + 1) / s.plan.length
  if (left > 1 && here(s).length >= 2) {
    const due: { at: number; run: () => void }[] = []
    if (s.settings.nade !== false && s.nades?.length && at >= s.nades[0]) due.push({ at: s.nades[0], run: () => {
      s.nades!.shift()
      s.nade = { at: shuffle(here(s), rng)[0], li: pickBomb(s, rng), used: [], last: null, secs: FUSE.from, votes: [], amt: 0 }
      open(s, now, 'granate')
    } })
    for (const x of s.slots ?? []) {
      if (at < x.at || (x.kind === 'casino' && s.settings.casino === false) || (x.kind === 'bar' && (s.settings.bar === false || !barCall(s, at)))) continue
      due.push({ at: x.at, run: () => {
        s.slots = s.slots!.filter((y) => y !== x)
        if (x.kind === 'halb') return go(s, 'halbzeit', now)
        if (x.kind === 'casino') return openCasino(s, now, rng)
        s.bar = { by: barCall(s, at)!, at: null, amt: 0 }
        open(s, now, 'tresen')
      } })
    }
    const first = due.sort((a, b) => a.at - b.at)[0]
    if (first) return first.run()
    if (s.settings.gun !== false && s.idx - (s.lastShot ?? -RELOAD) >= RELOAD) {
      const by = [...s.players].filter((p) => p.online && (p.streak ?? 0) >= STREAK).sort((a, b) => b.streak! - a.streak!)[0]
      if (by) {
        by.streak = 0
        s.lastShot = s.idx
        s.gun = { by: by.id, at: null, amt: 0 }
        return go(s, 'aim', now)
      }
    }
    invite(s)
  }
  nextRound(s, now, rng)
}
/** Erst die Erklärkarte, dann das Extra */
const open = (s: State, now: number, phase: Phase) => (cardDue(s) ? showCard(s, now) : go(s, phase, now))

/** Zwischenstand zur Halbzeit: Reihenfolge und Sekunden je Spieler, gleich für Kamera und Anzeige */
export const halfOrder = (s: State) => ranking(s).map((p) => p.id).reverse()
export const HALF = (n: number) => Math.min(2, 8.4 / n)

// --- Barkeeper ---
/** Wen der Barkeeper gerade besuchen könnte: wer noch nicht dran war, sonst alle anderen */
export function barTargets(s: State): string[] {
  const o = here(s).filter((i) => i !== s.bar?.by)
  const fresh = o.filter((i) => !s.barred?.includes(i))
  return fresh.length ? fresh : o
}
/** Der Letzte darf rufen, sobald er zurückliegt. Gegen Ende reicht jeder Rückstand. */
function barCall(s: State, at: number): string | null {
  const on = [...s.players].filter((p) => p.online).sort((a, b) => worth(a) - worth(b)), low = on[0], top = on.at(-1)!
  return worth(low) < worth(top) * (at > 0.72 ? 1 : 0.9) ? low.id : null
}
function serve(s: State, now: number, at: string) {
  s.bar!.at = at
  s.bar!.amt = tipOf(P(s, at).chips)
  ;(s.barred ??= []).push(at)
  go(s, 'zeche', now)
}

// --- Casino ---
/** Höchstens die Hälfte der Chips: Das Casino soll Spaß machen, aber nicht den Abend entscheiden. */
export const tableMax = (s: State, id: string) => Math.max(TABLE_MIN, r5(P(s, id).chips / 2))
function openCasino(s: State, now: number, rng: Rng) {
  const game = s.games?.shift() ?? (rng() < 0.5 ? 'roulette' : 'blackjack')
  s.casino = {
    game, bets: {}, ready: [], free: s.players.filter((p) => p.chips < TABLE_MIN).map((p) => p.id), n: -1,
    deck: shuffle(Array.from({ length: 208 }, (_, i) => i % 52), rng), hands: {}, bank: [], out: {},
  }
  open(s, now, game === 'roulette' ? 'roulette' : 'einsatz')
}
const totalOf = (b: Record<string, number> | undefined) => Object.values(b ?? {}).reduce((a, x) => a + x, 0)
function spin(s: State, now: number, rng: Rng) {
  const c = s.casino!
  // Mitmachen ist Pflicht: Wer nichts gelegt hat, spielt den Mindesteinsatz auf Rot oder Schwarz
  for (const id of here(s)) if (!totalOf(c.bets[id])) c.bets[id] = { [rng() < 0.5 ? 'red' : 'black']: TABLE_MIN }
  c.n = Math.floor(rng() * 37)
  for (const [id, b] of Object.entries(c.bets)) c.out[id] = spinResult(b, c.n)
  go(s, 'kugel', now)
}
function deal(s: State, now: number) {
  const c = s.casino!
  for (const id of here(s)) if (!totalOf(c.bets[id])) c.bets[id] = { bj: TABLE_MIN }
  c.ready = []
  for (const id of Object.keys(c.bets)) {
    c.hands[id] = [c.deck.pop()!, c.deck.pop()!]
    if (handValue(c.hands[id]) === 21) c.ready.push(id)
  }
  c.bank = [c.deck.pop()!, c.deck.pop()!]
  go(s, 'karten', now)
  if (allStand(s)) bankPlays(s, now)
}
const allStand = (s: State) => here(s).every((i) => !s.casino!.hands[i] || s.casino!.ready.includes(i))
function bankPlays(s: State, now: number) {
  const c = s.casino!
  // Sind alle über 21, braucht die Bank nicht zu ziehen
  if (Object.values(c.hands).some((h) => handValue(h) <= 21)) while (handValue(c.bank) < 17) c.bank.push(c.deck.pop()!)
  for (const [id, h] of Object.entries(c.hands)) c.out[id] = Math.round(beat(h, c.bank) * c.bets[id].bj)
  go(s, 'haus', now, 3 + c.bank.length * 1.1)
}
function cashOut(s: State, now: number) {
  const c = s.casino!
  for (const id of Object.keys(c.out)) {
    const p = P(s, id)
    if (c.out[id] < 0) c.out[id] = c.free.includes(id) ? 0 : -Math.min(-c.out[id], Math.max(0, p.chips))
    p.chips += c.out[id]
  }
  go(s, 'kasse', now)
}
function play(s: State, pid: string, m: Msg, now: number, rng: Rng): boolean {
  const c = s.casino
  if (!c || c.ready.includes(pid)) return false
  if (m.t === 'table') {
    if (s.phase !== 'roulette' && s.phase !== 'einsatz') return false
    const bets: Record<string, number> = {}
    for (const [f, x] of Object.entries(m.bets ?? {})) {
      const amt = Math.floor(Number(x))
      if (!(amt > 0) || (s.phase === 'einsatz' ? f !== 'bj' : !Object.hasOwn(FIELDS, f)) || (/^n\d/.test(f) && amt > NUMBER_MAX)) return false
      bets[f] = amt
    }
    const sum = totalOf(bets)
    if (sum < TABLE_MIN || sum > tableMax(s, pid)) return false
    c.bets[pid] = bets
    c.ready.push(pid)
    if (here(s).every((i) => c.ready.includes(i))) advance(s, now, rng)
    return true
  }
  if (s.phase !== 'karten' || !c.hands[pid]) return false
  if (m.t === 'hit') c.hands[pid].push(c.deck.pop()!)
  if (m.t === 'stand' || handValue(c.hands[pid]) >= 21) c.ready.push(pid)
  if (allStand(s)) bankPlays(s, now)
  return true
}

export const bombOf = (s: State) => BOMBS[s.nade!.li]
/** Reihum: der Nächste am Tisch, der da ist */
export function nextHand(s: State): string {
  const n = s.players.length, i = s.players.findIndex((p) => p.id === s.nade!.at)
  for (let k = 1; k < n; k++) if (s.players[(i + k) % n].online) return s.players[(i + k) % n].id
  return s.nade!.at
}
/** Kategorie für die Granate; benutzte stehen ab −5001 in `used`. */
function pickBomb(s: State, rng: Rng): number {
  let free = BOMBS.map((_, i) => i).filter((i) => !s.used.includes(-5001 - i))
  if (!free.length) {
    s.used = s.used.filter((i) => i > -5001)
    free = BOMBS.map((_, i) => i)
  }
  const i = free[Math.floor(rng() * free.length)]
  s.used.push(-5001 - i)
  return i
}
/** Wie `findIn`, versteht aber auch Mehrzahl und Einzahl („Hunde“ für „Hund“). */
export function findBomb(l: (typeof BOMBS)[0], text: string): number {
  const t = text.trim().toLowerCase(), flat = t.replace(/äu/g, 'au').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u')
  const forms = (w: string) => [w, ...['e', 'n', 's', 'en', 'er'].filter((y) => w.endsWith(y) && w.length - y.length > 2).map((y) => w.slice(0, -y.length)), w + 'e', w + 'n']
  const exact = (x: string) => l.a.findIndex((a) => a.some((y) => norm(y) === norm(x)))
  const first = findIn(l, text)
  if (first >= 0) return first
  // Umlaut-Mehrzahl („Mäuse“, „Äpfel“) nur genau, sonst rät es zu wild
  for (const x of forms(t)) { const i = findIn(l, x); if (i >= 0) return i }
  if (flat !== t) for (const x of forms(flat)) { const i = exact(x); if (i >= 0) return i }
  return -1
}
/** Begriff zählt: merken und die Granate an den Nächsten geben, der etwas weniger Zeit hat. */
function named(s: State, now: number, rng: Rng) {
  const g = s.nade!
  g.used.push(g.last!.text)
  g.votes = []
  if (g.used.length >= bombOf(s).a.length) {
    // Alles gesagt: Blindgänger
    s.nade = undefined
    return nextRound(s, now, rng)
  }
  g.at = nextHand(s)
  g.secs = Math.max(FUSE.min, g.secs - FUSE.less)
  go(s, 'heiss', now, g.secs)
}
/** Sheriff oder Don: kommt, wer einen Anlass hat und am seltensten da war. */
function invite(s: State) {
  const past = (s.visits ??= []), max = s.settings.length === 2 ? 1 : 2
  // Nicht als letzte Runde und nie zwei Besuche dicht hintereinander
  if (s.idx >= s.plan.length - 1 || s.idx - (past.at(-1)?.at ?? -1) < VISIT_GAP || here(s).length < 2) return
  const can = (k: Kind) => !s.settings.off.includes(k) && past.filter((x) => x.kind === k).length < max
  const times = (k: Kind) => past.filter((x) => x.kind === k).length
  const [top, second] = ranking(s).filter((p) => p.online)
  const why: Partial<Record<Kind, boolean>> = {
    // Nie zweimal denselben jagen, sonst bekommt einer den ganzen Abend Prügel
    kopfgeld: !!second && !past.some((x) => x.kind === 'kopfgeld' && (x.who === top.id || s.idx + 1 - x.at < sheriffGap(s.players.length))) && worth(top) >= START_CHIPS * 1.5 && worth(top) >= worth(second) * LEAD,
    don: s.heat || (!times('don') && s.idx > s.plan.length * 0.6),
  }
  const kind = VISITS.filter((k) => why[k] && can(k)).sort((a, b) => times(a) - times(b))[0]
  if (!kind) return
  if (kind === 'don') s.heat = false
  past.push({ kind, at: s.idx + 1, who: kind === 'kopfgeld' ? top.id : undefined })
  s.plan.splice(s.idx + 1, 0, { kind, mod: 'none', who: kind === 'don' ? [] : [top.id] })
}
function fire(s: State, now: number, at: string) {
  s.gun = { by: s.gun!.by, at, amt: Math.min(LOOT, Math.max(0, P(s, at).chips)) }
  go(s, 'shot', now)
}

// --- Der Dümmste fliegt ---

/** Alle, die in dieser Runde antworten, der Reihe nach. */
export const dummTurn = (s: State) => s.r!.who[s.r!.turn % s.r!.who.length]

function afterJudge(s: State, now: number, rng: Rng) {
  const r = s.r!
  const id = dummTurn(s)
  const votes = Object.values(r.judged)
  const yes = votes.filter(Boolean).length
  const ok = yes * 2 >= votes.length
  log(s, id, ok)
  if (!ok) r.wrong.push({ pid: id, q: QUESTIONS[r.q].q, a: QUESTIONS[r.q].a[0] })
  r.turn++
  r.judged = {}
  const n = r.who.length
  const passDone = r.turn % n === 0
  // Nach den vollen Fragerunden wird abgestimmt; war alles richtig, geht es reihum weiter
  if (passDone && r.turn >= n * (r.passes ?? s.settings.passes) && r.wrong.length) {
    const cand = [...new Set(r.wrong.map((w) => w.pid))]
    if (cand.length === 1) return loseLife(s, now, cand[0])
    r.votes = {}
    return go(s, 'vote', now)
  }
  // Notbremse: Nach sehr vielen fehlerfreien Runden fliegt eben keiner, Einsätze gehen zurück
  if (passDone && r.turn >= n * 12) {
    r.pays = []
    return go(s, 'payout', now)
  }
  r.q = pick(s, rng, LEVEL.dumm!, FITS.dumm)
  go(s, 'say', now)
}
function afterVote(s: State, now: number, rng: Rng) {
  const r = s.r!
  const wrongs = (id: string) => r.wrong.filter((w) => w.pid === id).length
  const got = (id: string) => Object.values(r.votes).filter((v) => v === id).length
  const cand = shuffle([...new Set(r.wrong.map((w) => w.pid))], rng).sort((a, b) => got(b) - got(a) || wrongs(b) - wrongs(a))
  loseLife(s, now, cand[0])
}
function loseLife(s: State, now: number, id: string) {
  P(s, id).lives--
  s.r!.loser = id
  s.r!.lifeLost.push(id)
  // Wer fliegt, braucht Zeit für seine Runde durch den Pub
  go(s, 'voted', now, P(s, id).lives > 0 ? 5 : 8.5)
}
function afterVoted(s: State, now: number, rng: Rng) {
  const r = s.r!
  const id = r.loser!
  if (P(s, id).lives > 0) {
    Object.assign(r, { turn: 0, passes: 1, wrong: [], votes: {}, judged: {}, loser: null })
    r.q = pick(s, rng, LEVEL.dumm!, FITS.dumm)
    return go(s, 'say', now)
  }
  r.pays = []
  for (const b of bettors(s)) {
    const bet = r.bets[b]
    if (bet && !bet.pass) settleBet(s, b, bet.on === id, r.quotes[bet.on].yes, `${P(s, bet.on).name} fliegt`, false)
  }
  for (const id of r.who) if (!r.lifeLost.includes(id)) pay(s, id, 150, 'kein Leben verloren', true)
  pay(s, id, -Math.min(200, Math.max(0, P(s, id).chips)), 'geflogen', false)
  go(s, 'payout', now, 9)
}

function finish(s: State, now: number) {
  s.players.forEach((p) => {
    p.chips -= debt(p)
  })
  s.stats = mergeStats(s)
  s.log = []
  go(s, 'final', now)
}
/** Am Ende stehen alle, die noch da sind, vor denen, die gegangen sind. */
export const ranking = (s: State) => [...s.players].sort((a, b) => (s.phase === 'final' ? Number(b.online) - Number(a.online) : 0) || b.chips - a.chips || b.hits - a.hits)

/** Zeit abgelaufen oder „Weiter“ gedrückt. */
export function advance(s: State, now: number, rng: Rng) {
  switch (s.phase) {
    case 'runde': return showTitle(s, now)
    case 'wahl': return go(s, s.r!.mod === 'blind' ? 'quote' : 'stake', now)
    case 'halbzeit': return nextRound(s, now, rng)
    // Wer trödelt, schickt ihn automatisch zum Führenden
    case 'tresen': return serve(s, now, ranking(s).find((p) => barTargets(s).includes(p.id))!.id)
    case 'zeche': {
      const b = s.bar!
      P(s, b.at!).chips -= b.amt
      P(s, b.by).chips += b.amt
      s.bar = undefined
      return nextRound(s, now, rng)
    }
    case 'roulette': return spin(s, now, rng)
    case 'einsatz': return deal(s, now)
    case 'karten': return bankPlays(s, now)
    case 'kugel': case 'haus': return cashOut(s, now)
    case 'kasse':
      s.casino = undefined
      return nextRound(s, now, rng)
    case 'title': return cardDue(s) ? showCard(s, now) : afterTitle(s, now)
    case 'karte': return afterCard(s, now)
    case 'stake':
      s.r!.selfStake ??= defaultStake(s, s.r!.who[0])
      return go(s, 'quote', now)
    case 'quote': return go(s, 'bet', now)
    case 'bet': return go(s, 'lift', now)
    case 'lift': return afterBet(s, now, rng)
    case 'answer': return afterAnswer(s, now)
    case 'reveal': {
      const r = s.r!, id = r.who[0]
      if (r.kind !== 'kopfgeld' || r.ok[id]) return afterReveal(s, now, rng)
      // Erst knallt es, dann wird abgerechnet
      s.gun = { by: SHERIFF, at: id, amt: Math.min(r.price, Math.max(0, P(s, id).chips)) }
      return go(s, 'shot', now, 9)
    }
    case 'payout': return afterPayout(s, now, rng)
    case 'double': return roundOver(s, now, rng)
    // Wer trödelt, trifft automatisch den Führenden
    case 'aim': return fire(s, now, ranking(s).find((p) => p.online && p.id !== s.gun!.by)?.id ?? s.players.find((p) => p.id !== s.gun!.by)!.id)
    case 'shot': {
      const g = s.gun!
      if (g.by === SHERIFF) {
        s.gun = undefined
        return afterReveal(s, now, rng)
      }
      P(s, g.at!).chips -= g.amt
      P(s, g.by).chips += g.amt
      s.gun = undefined
      return nextRound(s, now, rng)
    }
    case 'granate':
      return go(s, 'heiss', now, s.nade!.secs)
    case 'heiss': {
      const p = P(s, s.nade!.at)
      s.nade!.amt = Math.min(NADE, Math.max(0, p.chips))
      p.chips -= s.nade!.amt
      return go(s, 'boom', now)
    }
    case 'boom':
      s.nade = undefined
      return nextRound(s, now, rng)
    case 'bank': {
      const h = s.hold!
      go(s, h.phase, now, Math.max(8, h.left / 1000))
      s.total = Math.max(h.total, s.total)
      s.hold = s.guest = undefined
      return
    }
    case 'buzz': return buzzWon(s, now, null)
    case 'say': return go(s, 'judge', now)
    case 'judge': return afterJudge(s, now, rng)
    case 'vote': return afterVote(s, now, rng)
    case 'voted': return afterVoted(s, now, rng)
    case 'debts': return finish(s, now)
    case 'lie': return afterLie(s, now, rng)
    case 'bid': return afterBid(s, now, rng)
    case 'sold': return go(s, 'bet', now)
    case 'poll': return go(s, 'bet', now)
    case 'blitz': return go(s, 'reveal', now, 6)
    case 'liste': return go(s, 'reveal', now, 12)
  }
}
export function tick(s: State, now: number, rng: Rng): boolean {
  if (s.until === null || s.pausedLeft !== null) return false
  // Wer gerade die Verbindung verliert, wirft die Granate von selbst weiter
  if (s.phase === 'heiss' && now < s.until && !P(s, s.nade!.at).online && here(s).length) {
    s.nade!.at = nextHand(s)
    go(s, 'heiss', now, s.nade!.secs)
    return true
  }
  if (now < s.until) return false
  advance(s, now, rng)
  return true
}
export function togglePause(s: State, now: number) {
  if (s.pausedLeft !== null) {
    s.until = now + s.pausedLeft
    s.pausedLeft = null
  } else if (s.until !== null) s.pausedLeft = Math.max(0, s.until - now)
}

export function join(s: State, id: string, name: string, photo: string): string | null {
  name = name.trim().slice(0, 14)
  if (!name) return null
  const table = [...s.players, ...(s.waiting ?? [])]
  const same = table.find((p) => p.id === id)
  if (same) {
    same.online = true
    if (s.phase === 'lobby') same.name = name
    if (photo) same.photo = photo
    return id
  }
  // Gleicher Name und gerade getrennt: derselbe Mensch kommt mit neuem Tab zurück
  const back = table.find((p) => nameKey(p.name) === nameKey(name))
  if (back) {
    if (back.online) return null
    back.online = true
    return back.id
  }
  if (table.length >= MAX_PLAYERS) return null
  const color = Array.from({ length: MAX_PLAYERS }, (_, i) => i).find((c) => !table.some((p) => p.color === c))!
  ;(s.phase === 'lobby' ? s.players : (s.waiting ??= [])).push({ id, name, photo, color, online: true, chips: START_CHIPS, loans: [], lives: 0, bets: 0, hits: 0, answered: 0, right: 0 })
  return id
}

/** Eingabe eines Handys. Gibt true zurück, wenn sich etwas geändert hat. */
export function act(s: State, pid: string, m: Msg, now: number, rng: Rng): boolean {
  const r = s.r
  const me = s.players.find((p) => p.id === pid)
  if (me && m.t === 'look' && s.phase === 'lobby') {
    // nächste freie Figur
    for (let i = 1; i < MAX_PLAYERS; i++) {
      const c = (me.color + (m.dir === -1 ? -i : i) + MAX_PLAYERS) % MAX_PLAYERS
      if (s.players.some((p) => p.color === c)) continue
      me.color = c
      return true
    }
    return false
  }
  if (me && s.pausedLeft === null) {
    if (m.t === 'read') {
      if (s.phase !== 'karte' || !s.read || s.read.includes(pid)) return false
      s.read.push(pid)
      if (here(s).every((i) => s.read!.includes(i))) afterCard(s, now)
      return true
    }
    if (m.t === 'bar') {
      if (s.phase !== 'tresen' || s.bar!.by !== pid || !barTargets(s).includes(m.pid)) return false
      serve(s, now, m.pid)
      return true
    }
    if (m.t === 'table' || m.t === 'hit' || m.t === 'stand') return play(s, pid, m, now, rng)
  }
  if (!me || !r || s.pausedLeft !== null) return false
  const q = QUESTIONS[r.q]
  const doneBets = () => online(s, bettors(s)).every((i) => r.bets[i])
  const selfOpen = r.kind === 'normal' && r.selfStake === null && (s.phase === 'stake' || (s.phase === 'bet' && r.mod === 'blind'))
  switch (m.t) {
    case 'loan':
      if (me.chips >= LOAN_LIMIT || r.bets[pid] || r.bids[pid] !== undefined || !['lie', 'bid', 'poll', 'title', 'stake', 'quote', 'bet', 'answer', 'double'].includes(s.phase)) return false
      me.loans.push(loanCost(me.loans.length))
      me.chips += LOAN
      s.heat = true
      // Beim Wetten und Bieten bringt der Bankvogel das Geld persönlich
      if (['bet', 'stake', 'bid'].includes(s.phase)) {
        s.hold = { phase: s.phase, left: Math.max(0, (s.until ?? now) - now), total: s.total }
        s.guest = pid
        go(s, 'bank', now)
      }
      return true
    case 'shoot':
      if (s.phase !== 'aim' || s.gun?.by !== pid || m.pid === pid || !s.players.some((p) => p.id === m.pid)) return false
      fire(s, now, m.pid)
      return true
    case 'selfStake': {
      if (!selfOpen || r.who[0] !== pid) return false
      r.selfStake = clamp(Math.floor(Number(m.amt) || 0), defaultStake(s, pid), Math.max(0, me.chips))
      if (s.phase === 'stake' || doneBets()) advance(s, now, rng)
      return true
    }
    case 'bet': {
      if (s.phase !== 'bet' || !bettors(s).includes(pid) || r.bets[pid] || !targets(s, pid).includes(m.on)) return false
      const amt = Math.floor(Number(m.amt))
      if (!(amt >= 10) || amt > me.chips) return false
      r.bets[pid] = { on: m.on, side: m.side === 'no' && r.quotes[m.on].no ? 'no' : 'yes', amt, pass: false }
      break
    }
    case 'wahl':
      if (s.phase !== 'wahl' || r.who[0] !== pid || r.choice?.[m.n] === undefined) return false
      r.q = r.choice[m.n]
      r.quotes[pid] = quotesFor(s, pid, QUESTIONS[r.q], r.mod)
      advance(s, now, rng)
      return true
    case 'pass':
      if (s.phase !== 'bet' || !bettors(s).includes(pid) || r.bets[pid]) return false
      r.bets[pid] = { on: '', side: 'yes', amt: 0, pass: true }
      break
    case 'lie': {
      const text = String(m.text).trim().replace(/[.!]+$/, '').slice(0, 40)
      if (s.phase !== 'lie' || r.lies[pid] !== undefined || !norm(text)) return false
      if (solves(text, { ...q, opts: undefined, alt: undefined })) {
        if (!r.nope.includes(pid)) r.nope.push(pid)
        return true
      }
      r.lies[pid] = text
      if (online(s, s.players.map((p) => p.id)).every((i) => r.lies[i] !== undefined)) advance(s, now, rng)
      return true
    }
    case 'bid': {
      const amt = Math.floor(Number(m.amt))
      if (s.phase !== 'bid' || r.bids[pid] !== undefined || !(amt >= 0) || amt > Math.max(0, me.chips)) return false
      r.bids[pid] = amt < 10 ? 0 : amt
      if (online(s, s.players.map((p) => p.id)).every((i) => r.bids[i] !== undefined)) advance(s, now, rng)
      return true
    }
    case 'poll':
      if (s.phase !== 'poll' || r.polls[pid] || !s.players.some((p) => p.id === m.pid)) return false
      r.polls[pid] = m.pid
      if (online(s, s.players.map((p) => p.id)).every((i) => r.polls[i])) advance(s, now, rng)
      return true
    case 'answer': {
      if (s.phase === 'heiss') {
        const g = s.nade!, text = String(m.text).trim().slice(0, 40)
        if (g.at !== pid || !norm(text)) return false
        const i = findBomb(BOMBS[g.li], text), term = i < 0 ? text : BOMBS[g.li].a[i][0]
        const dup = g.used.some((x) => norm(x) === norm(term))
        g.votes = []
        g.last = { by: pid, text: term, ok: i >= 0 && !dup, dup }
        if (g.last.ok) named(s, now, rng)
        return true
      }
      if (s.phase === 'liste') {
        const text = String(m.text).trim().slice(0, 60)
        if (r.who[0] !== pid || m.n !== r.count || !norm(text)) return false
        const i = findIn(LISTS[r.li], text)
        const right = i < 0 ? '' : LISTS[r.li].a[i][0]
        const dup = i >= 0 ? r.found.includes(right) : r.miss.some((x) => norm(x) === norm(text))
        r.last = { text, right, ok: i >= 0, dup }
        r.count++
        r.overrides = []
        if (!dup) (i >= 0 ? r.found : r.miss).push(i >= 0 ? right : text)
        if (r.found.length >= LIST_NEED || r.miss.length >= LIST_MISSES) advance(s, now, rng)
        return true
      }
      if (s.phase === 'blitz') {
        // `n` verhindert, dass ein Doppeltipp schon die nächste Frage beantwortet
        if (r.who[0] !== pid || m.n !== r.count || !options(quick(q))!.includes(m.text)) return false
        const ok = solves(m.text, quick(q))
        r.points = Math.max(0, r.points + (ok ? 1 : -1))
        r.last = { text: m.text, right: q.a[0], ok }
        r.count++
        r.q = pick(s, rng, LEVEL.blitz!, FITS.blitz)
        return true
      }
      if (s.phase !== 'answer' || r.typed[pid] !== undefined) return false
      if (!answering(s).includes(pid)) return false
      r.typed[pid] = String(m.text).trim().slice(0, 60)
      if (online(s, answering(s)).every((i) => r.typed[i] !== undefined)) advance(s, now, rng)
      return true
    }
    case 'buzz': {
      if (s.phase !== 'buzz' || r.locked.includes(pid)) return false
      if (!(r.kind === 'team' ? teamOf(r, pid) : r.who.includes(pid))) return false
      r.buzzed = pid
      go(s, 'answer', now, 15)
      return true
    }
    case 'said':
      if (s.phase !== 'say' || dummTurn(s) !== pid) return false
      advance(s, now, rng)
      return true
    case 'judge': {
      const judges = s.players.map((p) => p.id).filter((i) => i !== dummTurn(s))
      if (s.phase !== 'judge' || !judges.includes(pid)) return false
      r.judged[pid] = !!m.ok
      if (online(s, judges).every((i) => r.judged[i] !== undefined)) advance(s, now, rng)
      return true
    }
    case 'vote':
      if (s.phase !== 'vote' || m.pid === pid || !r.wrong.some((w) => w.pid === m.pid)) return false
      r.votes[pid] = m.pid
      if (online(s, s.players.map((p) => p.id)).every((i) => r.votes[i])) advance(s, now, rng)
      return true
    case 'double': {
      if (s.phase !== 'double' || r.who[0] !== pid) return false
      if (!m.yes) {
        advance(s, now, rng)
        return true
      }
      r.doubling = Math.max(0, r.pays.find((p) => p.pid === pid && p.text === 'auf sich selbst')?.delta ?? 0)
      r.q = pick(s, rng, [Math.min(3, q.d + 1)], noGuess)
      Object.assign(r, { typed: {}, ok: {}, overrides: [], bets: {}, pays: [] })
      go(s, 'answer', now)
      return true
    }
    case 'override': {
      if (s.phase === 'heiss') {
        const g = s.nade!
        if (!g.last || g.last.ok || g.last.dup || g.at === pid || g.votes.includes(pid)) return false
        g.votes.push(pid)
        if (g.votes.length * 2 > here(s).filter((i) => i !== g.at).length) {
          g.last = { ...g.last, ok: true }
          named(s, now, rng)
        }
        return true
      }
      if (r.kind === 'liste') {
        if ((s.phase !== 'liste' && s.phase !== 'reveal') || !missOpen(r) || r.who[0] === pid || r.overrides.includes(pid)) return false
        r.overrides.push(pid)
        if (r.overrides.length * 2 > online(s, s.players.map((p) => p.id)).filter((i) => i !== r.who[0]).length) acceptMiss(s, now, rng)
        return true
      }
      // Tippfehler-Einspruch: Mehrheit der anderen dreht das Urteil um
      if (s.phase !== 'reveal' || !isSingle(r.kind) || r.who[0] === pid || r.overrides.includes(pid)) return false
      r.overrides.push(pid)
      const others = online(s, s.players.map((p) => p.id)).filter((i) => i !== r.who[0])
      if (r.overrides.length * 2 > others.length) {
        flip(s, r.who[0], now)
      }
      return true
    }
    default:
      return false
  }
  if (s.phase === 'bet' && doneBets() && !(r.kind === 'normal' && r.mod === 'blind' && r.selfStake === null)) advance(s, now, rng)
  return true
}
/** Der letzte Versuch war falsch und kann noch angefochten werden */
export const missOpen = (r: { last: Round['last'] }) => !!r.last && !r.last.ok && !r.last.dup
/** „Zählt doch“: Die Liste kannte eine richtige Antwort nicht. */
export function acceptMiss(s: State, now: number, rng: Rng) {
  const r = s.r
  if (!r || r.kind !== 'liste' || (s.phase !== 'liste' && s.phase !== 'reveal') || !missOpen(r) || !r.miss.length) return
  const text = r.miss.pop()!
  r.found.push(text)
  r.last = { text, right: text, ok: true }
  r.overrides = []
  // Am dritten Fehler gescheitert, der gar keiner war: weiterspielen
  if (s.phase === 'reveal') go(s, r.found.length >= LIST_NEED ? 'reveal' : 'liste', now, r.found.length >= LIST_NEED ? 12 : 25)
  else if (r.found.length >= LIST_NEED) advance(s, now, rng)
}
/** Urteil umdrehen (Tippfehler, strittige Schreibweise). */
export function flip(s: State, id: string, now: number) {
  const r = s.r
  if (s.phase !== 'reveal' || !r || !(id in r.ok) || (!isSingle(r.kind) && r.kind !== 'all' && r.kind !== 'geier')) return
  r.ok[id] = !r.ok[id]
  r.overrides = []
  if (isSingle(r.kind)) s.until = now + 5000
}

// ---------- Ansicht für ein Handy ----------

export interface View {
  you: string | null
  /** Wartet auf die nächste Runde */
  waits: boolean
  /** Zu wem der Bankvogel gerade kommt */
  guest: string | null
  gun: { by: string; at: string | null; amt: number } | null
  card: { id: CardId; read: boolean; n: number } | null
  nade: { at: string; next: string; amt: number; what: string; n: number; last: { by: string; text: string; ok: boolean; dup?: boolean } | null; voted: boolean } | null
  streak: number
  /** Kategorien, unter denen der Letzte wählen darf */
  choices: string[] | null
  bar: { by: string; at: string | null; amt: number; targets: string[] } | null
  casino: { game: Game; mine: Record<string, number> | null; ready: string[]; free: boolean; max: number; hand: number[] | null; bank: number[]; n: number; out: number | null } | null
  full: boolean
  phase: Phase
  left: number | null
  paused: boolean
  players: { id: string; name: string; color: number; photo: string; online: boolean; chips: number; lives: number; debt: number; loans: number }[]
  round: number
  rounds: number
  r: null | {
    kind: Kind; mod: Mod; who: string[]; teams: Round['teams']; cat: string; d: number
    q: string | null; solution: string | null; opts: string[] | null; tol: number | null
    quotes: Round['quotes']; targets: string[]; bettor: boolean
    myBet: Bet | null; mySelf: number | null; myTyped: string | null
    insider: null | { pid: string; bet: Bet | null }[]
    buzzed: string | null; locked: string[]; score: Round['score']
    ok: boolean | null; overrides: number; overrode: boolean
    turn: string | null; judged: boolean | null; wrong: Wrong[]; myVote: string | null; loser: string | null
    pays: Pay[]; don: { at: number; ok: boolean } | null; doubleWin: number; seq: number
    count: number; list: { id: string; text: string; mine: boolean }[]; lied: string | null; nope: boolean
    found: string[]; miss: string[]
    myBid: number | null; price: number; prize: number; points: number; last: Round['last']; polled: string | null
  }
}
export function viewFor(s: State, pid: string | null, now: number): View {
  const guest = s.phase === 'bank' ? s.guest! : null
  const self = s.players.find((p) => p.id === pid)
  // Während des Besuchs bleibt das Handy auf seiner Seite stehen, damit nichts Angetipptes verloren geht
  if (s.phase === 'bank' && s.hold) s = { ...s, phase: s.hold.phase }
  const r = s.r
  const q = r ? QUESTIONS[r.q] : null
  const c = s.casino
  const open = s.phase === 'reveal' || s.phase === 'payout' || s.phase === 'judge'
  return {
    you: s.players.some((p) => p.id === pid) ? pid : null, waits: !!s.waiting?.some((p) => p.id === pid), guest, gun: s.gun ?? null, nade: s.nade ? { at: s.nade.at, next: nextHand(s), amt: s.nade.amt, what: bombOf(s).q, n: s.nade.used.length, last: s.nade.last, voted: !!pid && s.nade.votes.includes(pid) } : null, card: s.phase === 'karte' ? { id: cardOf(s), read: !!pid && !!s.read?.includes(pid), n: s.read?.length ?? 0 } : null, streak: self?.streak ?? 0,
    choices: s.phase === 'wahl' ? r!.choice!.map((i) => CATS[QUESTIONS[i].c]) : null,
    bar: s.bar && ['tresen', 'zeche'].includes(s.phase) ? { ...s.bar, targets: barTargets(s) } : null,
    casino: c && self ? {
      game: c.game, mine: c.bets[self.id] ?? null, ready: c.ready, free: c.free.includes(self.id), max: tableMax(s, self.id), hand: c.hands[self.id] ?? null,
      // Bis die Bank dran ist, liegt nur ihre erste Karte offen. Zahl und Ergebnis verrät zuerst der Fernseher.
      bank: s.phase === 'karten' ? c.bank.slice(0, 1) : s.phase === 'kasse' ? c.bank : [], n: s.phase === 'kasse' ? c.n : -1, out: s.phase === 'kasse' ? (c.out[self.id] ?? null) : null,
    } : null,
    full: s.players.length >= MAX_PLAYERS, phase: s.phase,
    left: s.pausedLeft ?? (s.until === null ? null : Math.max(0, s.until - now)),
    paused: s.pausedLeft !== null,
    players: s.players.map((p) => ({ id: p.id, name: p.name, color: p.color, photo: '', online: p.online, chips: p.chips, lives: p.lives, debt: debt(p), loans: p.loans.length })),
    round: s.idx + 1, rounds: s.plan.length,
    r: !r || !q ? null : {
      kind: r.kind, mod: r.mod, who: r.who, teams: r.teams,
      cat: r.li >= 0 ? CATS[LISTS[r.li].c] : r.ask ? 'Wer von uns?' : CATS[q.c], d: r.li >= 0 ? LISTS[r.li].d : q.d,
      q: questionVisible(s) ? (r.ask ?? q.q) : null, solution: open && r.kind !== 'wer' && r.kind !== 'blitz' && r.kind !== 'liste' ? solution(q) : null,
      opts: questionVisible(s) && !r.ask && s.phase !== 'lie' ? options(r.kind === 'blitz' ? quick(q) : q) : null, tol: r.ask || r.kind === 'near' ? null : (q.tol ?? null),
      quotes: r.quotes, targets: pid ? targets(s, pid) : [], bettor: !!pid && bettors(s).includes(pid),
      myBet: pid ? (r.bets[pid] ?? null) : null,
      mySelf: pid && r.kind === 'normal' && r.who[0] === pid ? r.selfStake : null,
      myTyped: pid ? (r.typed[pid] ?? null) : null,
      insider: pid && r.insider === pid ? bettors(s).filter((i) => i !== pid).map((i) => ({ pid: i, bet: r.bets[i] ?? null })) : null,
      buzzed: r.buzzed, locked: r.locked, score: r.score,
      ok: open && isSingle(r.kind) && r.who.length ? (r.ok[r.who[0]] ?? null) : null,
      overrides: r.overrides.length, overrode: !!pid && r.overrides.includes(pid),
      turn: r.kind === 'dumm' ? dummTurn(s) : null,
      judged: pid ? (r.judged[pid] ?? null) : null,
      wrong: s.phase === 'vote' ? r.wrong : [], myVote: pid ? (r.votes[pid] ?? null) : null, loser: r.loser,
      pays: s.phase === 'payout' ? r.pays : [],
      don: s.phase === 'reveal' && r.kind === 'don' && pid && r.who.includes(pid) ? { at: donAt(r.who.indexOf(pid)), ok: r.ok[pid] } : null,
      doubleWin: r.pays.find((p) => p.text === 'auf sich selbst')?.delta ?? 0, seq: s.seq,
      count: r.count, list: r.list.map((x) => ({ id: x.id, text: x.text, mine: !!pid && x.by.includes(pid) })),
      lied: pid ? (r.lies[pid] ?? null) : null, nope: !!pid && r.nope.includes(pid),
      found: r.found, miss: r.miss,
      myBid: pid ? (r.bids[pid] ?? null) : null, price: s.phase === 'bid' ? 0 : r.price, prize: PRIZE[q.d],
      points: r.points, last: r.last, polled: pid ? (r.polls[pid] ?? null) : null,
    },
  }
}
