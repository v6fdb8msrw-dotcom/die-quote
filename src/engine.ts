import { will } from './kondor'
import { check, norm } from './text'
export { check, norm }
import { PROMPTS } from './prompts'
import { beat, FIELDS, type Game, handValue, NUMBER_MAX, spinResult, TABLE_MIN } from './casino'
import { BOMBS } from './begriffe'
import { findIn, LIST_MISSES, LIST_NEED, LISTS } from './lists'
import { CATS, full, options, QUESTIONS, quick, solution, type Question } from './questions'

/**
 * Reine Spiellogik. Läuft nur auf dem Hauptgerät (Fernseher/Laptop).
 * `act` verarbeitet Eingaben der Handys, `tick` lässt die Zeit laufen.
 * Handys bekommen ausschließlich `viewFor(...)`: darin stehen nie fremde Einsätze,
 * bevor aufgelöst wird (Ausnahme: der Insider).
 */

export type Kind = 'normal' | 'all' | 'duel' | 'team' | 'dumm' | 'bluff' | 'geier' | 'auktion' | 'near' | 'blitz' | 'wer' | 'liste' | 'emoji' | 'kopfgeld' | 'don' | 'gericht' | 'finale'
/** Spezialrunden und wie viele Leute sie mindestens brauchen */
export const SPECIALS: [Kind, number][] = [['liste', 2], ['all', 2], ['duel', 3], ['dumm', 3], ['team', 4], ['bluff', 3], ['geier', 2], ['auktion', 2], ['near', 3], ['blitz', 2], ['wer', 3], ['emoji', 2]]
/** Diese Runden lost niemand aus, sie brauchen einen Anlass: Den Sheriff ruft ein klarer Vorsprung, den Don ein verzocktes All-in oder ein Kredit, den Richter jemand mit Schulden */
export const VISITS: Kind[] = ['kopfgeld', 'don', 'gericht']
export const isGuestSolo = (k: Kind) => k === 'kopfgeld' || k === 'gericht'
export type Mod = 'none' | 'blind' | 'sturz' | 'insider'
export type Phase =
  | 'lobby' | 'title' | 'stake' | 'quote' | 'bet' | 'lift' | 'answer' | 'reveal' | 'payout' | 'double'
  | 'buzz' | 'say' | 'judge' | 'vote' | 'voted' | 'debts' | 'final'
  | 'lie' | 'bid' | 'sold' | 'blitz' | 'poll' | 'liste' | 'emoji' | 'geloest'
  | 'bank' | 'aim' | 'shot'
  | 'runde' | 'wahl' | 'halbzeit' | 'tresen' | 'zeche'
  | 'roulette' | 'kugel' | 'einsatz' | 'karten' | 'haus' | 'kasse'
  | 'granate' | 'heiss' | 'boom' | 'karte' | 'weiter'
  | 'kampf' | 'hiebe' | 'ko' | 'elster' | 'raten' | 'ertappt' | 'uhu' | 'orakel' | 'razzia' | 'verhoer' | 'kaefig'
  | 'koffer' | 'auf' | 'hochzeit' | 'scheidung' | 'testament' | 'erbe' | 'siegel' | 'erbt'
  | 'dreck' | 'stoss' | 'schnapp'
  | 'wurf' | 'brand' | 'loeschen'

/** Erklärkarten: eine je Rundenart und eine für die Granate (Texte in regeln.ts) */
export type CardId = Kind | 'granate' | 'bar' | 'kampf' | 'elster' | 'uhu' | 'razzia' | 'koffer' | 'hochzeit' | 'testament' | 'spatz' | 'molo' | Game
/**
 * Eine Vision des Uhus für die nächste Runde, ganz konkret mit Namen oder Zahl:
 * A verhaut seine Frage, A gewinnt mindestens x Chips, A und B wissen beide ihre Frage oder verhauen sie beide,
 * mindestens x von m Einzelfragen werden gewusst, alle werden gewusst, A führt danach.
 */
export interface Omen { k: 'patzt' | 'plus' | 'beide' | 'patzen' | 'mind' | 'alle' | 'fuehrt'; a: string; b: string; x: number; m: number; gain: number }
export type ExtraKind = 'casino' | 'halb' | 'bar' | 'nade' | 'kampf' | 'elster' | 'uhu' | 'razzia' | 'koffer' | 'hochzeit' | 'testament' | 'papagei' | 'spatz'
/** Wer in einer Partie auftreten kann. Jede Partie hat eine andere Besetzung (`makeCast`). */
export const GUESTS = ['kopfgeld', 'don', 'gericht', 'bar', 'nade', 'elster', 'uhu', 'razzia', 'koffer', 'hochzeit', 'testament'] as const
export type Guest = (typeof GUESTS)[number]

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
  /** Richtige Wetten in Folge. Zwei laden die Flinte, und geladen bleibt sie, bis geschossen wurde (`armed` = Nummer der Wette) */
  streak?: number
  armed?: number
  /** Schwerer als so wird die nächste Einzelfrage nicht */
  cap?: number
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
  /** Zu welcher Runde dieser Zug gehört. Eine Runde heißt: Jeder war einmal dran. */
  n: number
}
export interface Wrong {
  pid: string
  q: string
  a: string
  said: string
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
  votes: Record<string, string>
  loser: string | null
  lifeLost: string[]
  /** „Der Dümmste fliegt“: an die Zahl der Leute angepasst */
  lives?: number
  /** Finale: Stufe, auf der jemand ausgestiegen ist (0 = nicht mitgespielt), wer gestürzt ist und wer weiterzockt */
  out?: Record<string, number>
  fallen?: string[]
  go?: Record<string, boolean>
  pays: Pay[]
  /** Der Letzte darf sich aus zwei Fragen die Kategorie aussuchen */
  choice?: number[]
  /** Bluff: wahre und erfundene Antworten; `by` sind die Erfinder, leer heißt wahr oder aus dem Vorrat */
  list: { id: string; text: string; by: string[]; ok: boolean }[]
  lies: Record<string, string>
  /** Bluff: hat aus Versehen die richtige Antwort eingetippt */
  nope: string[]
  bids: Record<string, number>
  /** Emoji-Rätsel: wer das laufende gelöst hat (der Schnellste zuerst), letzte falsche Versuche, Gewinn und Treffer über alle Rätsel */
  emo?: { hit: string[]; miss: Record<string, string>; sum: Record<string, number>; n: Record<string, number> }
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
  /** Anzahl Runden, siehe LENGTHS */
  length: number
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
  kampf?: boolean
  elster?: boolean
  uhu?: boolean
  razzia?: boolean
  koffer?: boolean
  hochzeit?: boolean
  testament?: boolean
  papagei?: boolean
  spatz?: boolean
  molo?: boolean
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
  /** Termine der Extras, als Anteil der Partie */
  slots?: { kind: ExtraKind; at: number }[]
  /** Superhelden-Duell: Wetten auf 0 = Held oder 1 = Bösewicht, Sieger (reiner Zufall), Geld je Spieler. `free`: zu wenig Chips, wettet auf Kosten des Hauses */
  kampf?: { bets: Record<string, { on: 0 | 1; amt: number }>; free: string[]; win: 0 | 1; out: Record<string, number> }
  /** Elster: Opfer, Beute, Tipps */
  elster?: { at: string; amt: number; picks: Record<string, string>; out: Record<string, number> }
  /** Drei Visionen für Runde `n`, jeder wählt eine (`picks`). `block`: Welche man nicht wählen darf, weil man sie selbst wahr machen könnte. `got`: wer seine Frage wusste. `ok`: null = nicht entscheidbar */
  uhu?: { see: Omen[]; n: number; open: boolean; block: Record<string, number[]>; picks: Record<string, number>; base: Record<string, number>; got: Record<string, boolean>; ok: (boolean | null)[]; out: Record<string, number> }
  /** Razzia: eine Frage an alle, Antwort und Zeit in ms je Spieler */
  razzia?: { q: number; picks: Record<string, { text: string; ms: number }>; loser: string | null; amt: number }
  /** Schwarzmarkt: Koffer für `at`, Geld oder Bombe. `take`: hat ihn genommen */
  koffer?: { at: string; money: boolean; win: number; lose: number; take: boolean | null }
  dealt?: string[]
  /** Hochzeit: Die beiden teilen in Runde `n` Gewinn und Verlust. `amt` geht am Ende vom Ersten an den Zweiten (oder zurück) */
  ehe?: { who: [string, string]; n: number; base: [number, number]; open: boolean; plus: [number, number]; amt: number }
  wed?: string[]
  /** Testament: Sätze über den toten Baron, drei Fragen dazu, Antworten mit Zeit in ms je Spieler und Frage */
  testament?: { lines: string[]; qs: Question[]; no: number; picks: Record<string, Record<number, { text: string; ms: number }>>; heir: string | null; amt: number }
  /** Der Papagei hört bei dieser Wette mit. `at`: wessen Einsatz er ausgeplaudert hat */
  papagei?: { at: string | null }
  /**
   * Abstauber: Nach einer falschen Antwort dürfen die anderen buzzern. `press`: wer gedrückt hat, mit Reaktionszeit in ms.
   * `at` antwortet gerade, `said` sind die Fehlversuche, `win` hat es gewusst und bekommt `amt`.
   */
  spatz?: { amt: number; press: Record<string, number>; at: string | null; text: string; said: { pid: string; text: string }[]; win: string | null }
  /** Molotow: `bottle` hat ihn sich verdient und wirft nach der Runde. `flame`: Wer brennt, zahlt je Frage `amt`, bis er etwas weiß (`saved`) oder `max` verbrannt ist. `idx`: zuletzt gezahlt */
  bottle?: string
  /** Wann der letzte Molotow verdient wurde (Stelle im Ablauf) */
  brew?: number
  molo?: { by: string; at: string | null }
  flame?: { pid: string; amt: number; max: number; lost: number; idx: number; out: boolean; saved: boolean }
  burned?: string[]
  /** Wer in dieser Partie auftritt */
  cast?: Guest[]
  /** Wer im Käfig sitzt: Er darf in Runde `n` nicht wetten. Wer heute schon saß, ist in `jailed`. */
  jail?: { pid: string; n: number }
  jailed?: string[]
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
  /** Zuletzt angesagte Runde und wie viel am Tisch gerade gespielt wird (1 = wie am Anfang, siehe `up`) */
  shown?: number
  lvl?: number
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
  | { t: 'buzz' } | { t: 'staub'; ms: number }
  | { t: 'weiter'; yes: boolean } | { t: 'kampf'; on: 0 | 1; amt: number }
  | { t: 'dieb'; pid: string } | { t: 'omen'; n: number } | { t: 'verhoer'; text: string; ms: number } | { t: 'koffer'; yes: boolean } | { t: 'erbe'; n: number; text: string; ms: number }
  | { t: 'vote'; pid: string }
  | { t: 'double'; yes: boolean }
  | { t: 'override' }
  | { t: 'loan'; big?: boolean } | { t: 'shoot'; pid: string } | { t: 'wurf'; pid: string }
  | { t: 'wahl'; n: number } | { t: 'bar'; pid: string }
  | { t: 'table'; bets: Record<string, number> } | { t: 'hit' } | { t: 'stand' }
  | { t: 'look'; dir?: 1 | -1; fig?: number }

export const START_CHIPS = 1000
export const MAX_PLAYERS = 10
/** Wählbare Figuren (Nummern in figures.ts und parts.tsx; 10 bis 14, 21 bis 30 und 40 sind Sonderfiguren) */
export const FIGS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 16, 17, 18, 19, 20, 31, 32, 33, 34, 35, 36, 37, 38, 39]
/** Superhelden-Duell: Figuren von Held und Bösewicht. Das seltenste Ereignis im Spiel: höchstens einmal, und nur in etwa jeder zehnten Partie */
export const DUEL = [21, 41] as const
export const DUEL_CHANCE = 0.1
/** Wählbare Spiellängen in Runden */
export const LENGTHS: [number, string][] = [[10, 'Sehr kurz'], [15, 'Kurz'], [20, 'Mittel'], [30, 'Lang'], [40, 'Sehr lang']]
export const SELF_MIN = 100
/** Rund wirken: 137 → 140, 2.340 → 2.350 */
const neat = (n: number) => { const k = n >= 10000 ? 100 : n >= 1000 ? 50 : n >= 200 ? 10 : 5; return Math.round(n / k) * k }
/** Feste Beträge wachsen mit dem Durchschnitt am Tisch, sonst sind 100 Chips am Ende nichts mehr wert. */
export const scaled = (n: number, lvl = 1) => (lvl <= 1 ? n : neat(n * lvl))
export const up = (s: State, n: number) => scaled(n, s.lvl)
/** Strafe: Anteil der eigenen Chips, aber mindestens `min`. Wer weniger hat, rutscht ins Minus. */
export const cut = (chips: number, share: number, min: number) => Math.max(min, neat(Math.max(0, chips) * share))
/** Kredit: Die Bank gleicht das Minus aus und legt so viel obendrauf. Zurück kommt es mit Zinsen. */
export const LOANS = { small: { base: 300, back: 1.25 }, big: { base: 800, back: 1.5 } }
export const loanLimit = (s: State) => up(s, 50)
export function loanOffer(s: State, p: Player, big: boolean) {
  const x = big ? LOANS.big : LOANS.small, amt = up(s, x.base) - Math.min(0, p.chips)
  return { amt, back: r5(amt * x.back) }
}
const ALLIN_SHARE = 0.8
/** Auktion: Gewinn für die richtige Antwort, je nach Schwierigkeit */
export const PRIZE: Record<number, number> = { 1: 300, 2: 450, 3: 650, 4: 850, 5: 1100 }
/** 60 Sekunden: darauf kann man setzen */
export const RANGES = [{ text: '0 bis 2', to: 2, yes: 3.5 }, { text: '3 bis 5', to: 5, yes: 2.3 }, { text: '6 bis 8', to: 8, yes: 2.6 }, { text: '9 oder mehr', to: Infinity, yes: 4.5 }]
export const rangeOf = (points: number) => 'b' + RANGES.findIndex((x) => points <= x.to)
export const nearPot = (n: number) => 100 * n
/** Grundbeträge der Belohnungen, wachsen über `up` mit */
export const GOOD = { all: 150, duel: 300, blitz: 75, five: 300, wer: 150, fooled: 150, stay: 200, clean: 200, don: 150, uhu: [200, 400, 800], koffer: 300, erbe: 600, emoji: [200, 150, 100, 75] }
/** Emoji-Rätsel je Runde, und wie lange man für eines hat */
export const EMOJIS = 3
const EMOJI_SECS = 28
/** So viel bringt es, als n-ter richtig zu liegen (ab dem vierten gleich viel) */
export const emojiPay = (i: number) => GOOD.emoji[Math.min(i, GOOD.emoji.length - 1)]
/** Strafen: Anteil und Mindestbetrag */
export const BAD = { gun: [0.15, 100], nade: [0.15, 150], don: [0.2, 150], sheriff: [0.25, 200], bar: [0.25, 150], dumm: [0.25, 200], duel: [0.1, 100], beute: [0.15, 100], elster: [0.05, 50], uhu: [0.05, 50], razzia: [0.1, 100], koffer: [0.2, 150], spatz: [0.05, 50], molo: [0.25, 150] } as const
export const bad = (s: State, id: string, k: keyof typeof BAD) => cut(P(s, id).chips, BAD[k][0], BAD[k][1])
/** So viele richtige Wetten in Folge laden die Flinte, so viele Chips verliert der Getroffene */
export const STREAK = 2
/** So viele Züge lang schießt danach keiner */
const RELOAD = 4
/** Sekunden für den ersten Begriff; mit jeder richtigen Antwort wird es etwas knapper */
const FUSE = { from: 15, less: 0.5, min: 5 }
/** Name des Schützen beim Kopfgeld */
export const SHERIFF = 'sheriff'
/** Der Barkeeper: Der Letzte schickt ihn zu jemandem, der muss so viel Trinkgeld blechen, und das bekommt der Letzte */
export const tipOf = (chips: number) => cut(chips, ...BAD.bar)
/** So viel zahlt der Sheriff, wenn der Gejagte es weiß */
export const BOUNTY = 400
/** Ab diesem Vorsprung vor dem Zweiten kommt der Sheriff */
const LEAD = 1.3
/** So viele Runden hat der Tisch danach mindestens Ruhe vor dem Sheriff: einmal reihum plus drei */
export const sheriffGap = (players: number) => players + 3
/** Abstand zwischen zwei Besuchen in Runden */
const VISIT_GAP = 4

/** „Nenne fünf“: darauf kann man setzen, Quoten je Schwierigkeit */
export const LIST_RANGES = [{ text: '0 bis 2', to: 2, yes: [2.8, 2.2, 1.6] }, { text: '3 oder 4', to: 4, yes: [2.6, 2.4, 3.2] }, { text: 'Alle 5', to: Infinity, yes: [1.8, 3, 5] }]
/** Chips je richtige Antwort; alle fünf bringen noch einmal GOOD.five dazu */
export const LIST_PAY: Record<number, number> = { 1: 75, 3: 120, 5: 180 }
export const betText = (id: string) => (id[0] === 'n' ? LIST_RANGES[Number(id[1])].text : RANGES[Number(id[1])].text)

const r5 = (n: number) => Math.round(n / 5) * 5
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
const nameKey = (n: string) => n.trim().toLowerCase()

export function newState(stats: Stats = {}, used: number[] = [], settings?: Settings): State {
  return {
    phase: 'lobby', until: null, total: 0, pausedLeft: null, players: [],
    settings: { ...settings, length: LENGTHS.some(([n]) => n === settings?.length) ? settings!.length : 20, off: (settings?.off ?? []).filter((k) => VISITS.includes(k) || SPECIALS.some(([x]) => x === k)) },
    plan: [], idx: -1, r: null, used, stats, log: [], seq: 0,
  }
}

export const P = (s: State, id: string) => s.players.find((p) => p.id === id)!
export const isAllIn = (amt: number, chips: number) => amt > 0 && amt >= chips * ALLIN_SHARE
export const debt = (p: Player) => p.loans.reduce((a, b) => a + b, 0)
export const worth = (p: Player) => p.chips - debt(p)
/** Grobe Menge für den Fernseher: 1 wenig, 2 mittel, 3 viel – mehr erfährt niemand. */
export const rough = (amt: number, lvl = 1) => (amt <= 0 ? 0 : amt < 100 * lvl ? 1 : amt < 300 * lvl ? 2 : 3)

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
  return n === null ? Infinity : Math.abs(n - Number(asked(r).a[0]))
}

// ---------- Quoten ----------

const BASE: Record<number, number> = { 1: 0.88, 2: 0.74, 3: 0.52, 4: 0.36, 5: 0.2 }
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

/** Züge für einzelne Leute. Alles andere spielt der ganze Tisch zusammen. */
export const isTurn = (k: Kind) => k === 'normal' || k === 'duel' || k === 'blitz' || k === 'liste'
/**
 * Eine Runde ist entweder „reihum“ (jeder hat genau einen Zug, beim Duell zwei Leute zusammen)
 * oder eine Gruppenrunde, in der alle gleichzeitig spielen. Runde 1 geht immer reihum, die letzte ist das Finale.
 */
export function makePlan(s: State, rng: Rng): PlanItem[] {
  const ids = s.players.map((p) => p.id), n = ids.length, total = s.settings.length, body = total - 1
  const on = SPECIALS.filter(([k, min]) => n >= min && !s.settings.off.includes(k)).map(([k]) => k)
  const solo = on.filter(isTurn), rest = on.filter((k) => !isTurn(k) && k !== 'dumm')
  const dumm = on.includes('dumm') ? (total >= 30 ? 2 : 1) : 0
  // Je mehr Leute, desto länger dauert einmal reihum, also seltener
  let circles = Math.max(2, Math.round(body * (n === 2 ? 0.6 : clamp(2.1 / (n + 1.3), 0.15, 0.5))))
  if (!rest.length) circles = body - dumm
  const at = new Set(Array.from({ length: circles }, (_, i) => Math.floor((i * body) / circles)))
  const groups: Kind[] = []
  while (groups.length < body - circles - dumm) {
    const next = shuffle(rest, rng)
    // Nie zweimal dasselbe hintereinander
    if (next.length > 1 && next[0] === groups.at(-1)) next.push(next.shift()!)
    groups.push(...next.slice(0, body - circles - dumm - groups.length))
  }
  for (let i = 0; i < dumm; i++) groups.splice(Math.round(((i + 0.3 + rng() * 0.5) / dumm) * groups.length), 0, 'dumm')
  const mods = shuffle<Mod>(['blind', 'sturz', ...(n > 2 ? (['insider'] as Mod[]) : []), 'blind', 'sturz'], rng)
  let m = 0, deck: Kind[] = []
  // „Nenne fünf“ kommt öfter als die anderen
  const draw = () => (deck.length ? deck : (deck = shuffle([...solo, ...(solo.includes('liste') ? (['liste'] as Kind[]) : [])], rng))).pop()!
  const plan: PlanItem[] = []
  for (let k = 0; k < body; k++) {
    if (!at.has(k)) {
      const kind = groups.shift()!
      plan.push({ kind, mod: 'none', who: kind === 'geier' || kind === 'auktion' ? [] : ids, n: k + 1 })
      continue
    }
    const left = shuffle(ids, rng), turns: PlanItem[] = []
    if (k && solo.length) for (let i = 0; i < (n <= 4 ? 1 : n <= 7 ? 2 : 3); i++) {
      const kind = draw()
      turns.push({ kind, mod: 'none', who: left.splice(0, kind === 'duel' ? 2 : 1), n: k + 1 })
    }
    // In der ersten Runde höchstens eine Sonderregel, damit alle reinkommen
    const hot = k ? Math.ceil(left.length / 2) : 1
    left.forEach((id, i) => turns.push({ kind: 'normal', mod: i < hot ? mods[m++ % mods.length] : 'none', who: [id], n: k + 1 }))
    plan.push(...shuffle(turns, rng))
  }
  return [...plan, { kind: 'finale', mod: 'none', who: [], n: total }]
}

/** Geschätzte Dauer der Partie in Minuten, auf 5 gerundet (mit Testspielern gemessen). */
export function minutes(s: State): number {
  const n = s.players.length
  const sum = makePlan(s, () => 0.5).reduce((a, x) => a + (x.kind === 'dumm' ? 4 + n * 0.35 : (1.15 + n * 0.05) * (n > 6 ? 0.88 : 1)), 0) + 5 + s.settings.length * 0.42 - 3 + (s.settings.casino === false ? 0 : 3)
  return Math.max(5, Math.round(sum / 5) * 5)
}

/** Die laufende Frage, so wie sie gestellt wird: in normalen Runden zum Tippen, in Sonderrunden auch mit A bis D */
export const asked = (r: Round): Question => (r.kind === 'normal' ? QUESTIONS[r.q] : full(QUESTIONS[r.q]))

/** Diese Kategorien kommen öfter dran als die anderen */
const WEIGHT: Record<string, number> = { geschichte: 3, fussball: 3, autos: 3, promis: 3, sport: 2, film: 2, serien: 2, musik: 2, rap: 2, erde: 2, games: 2, essen: 2, spruch: 2, marken: 2 }
/** Fragen je Stufe, damit nicht jedes Mal alle durchgesehen werden */
const BY = [0, 1, 2, 3, 4, 5].map((d) => QUESTIONS.flatMap((q, i) => (q.d === d ? [i] : [])))
/**
 * Bilderfragen (Tims Vorgabe: etwa jede achte Frage, klassisch bleiben die Wissensfragen) gibt es nur, wo Platz für ein Bild ist
 * und niemand unter Zeitdruck steht. Der Anteil liegt hier über einem Achtel, weil alle übrigen Rundenarten nie eine bekommen.
 */
const PIC_SHARE = 0.21
const PIC_KINDS: Kind[] = ['normal', 'all', 'duel', 'team']
export const isPic = (q: Question) => !!(q.pic || q.steps)
function pick(s: State, rng: Rng, want: number[], fits: (q: Question) => boolean = () => true, pics = false): number {
  // Gibt es in der gewünschten Stufe kein freies Bild mehr, dann lieber eine Wissensfrage als eine falsche Stufe
  const pic = pics && rng() < PIC_SHARE && QUESTIONS.some((q, i) => isPic(q) && want.includes(q.d) && fits(q) && !s.used.includes(i))
  const ok = (q: Question) => fits(q) && (q.c !== 'falle' || fits === dumb) && (q.c !== 'emoji' || fits === riddle) && isPic(q) === pic
  const free = (ds: number[]) => {
    const used = new Set(s.used)
    return ds.flatMap((d) => BY[d].filter((i) => !used.has(i) && ok(QUESTIONS[i])))
  }
  let pool = free(want)
  if (!pool.length) pool = free([1, 2, 3, 4, 5])
  if (!pool.length) {
    // Vorrat leer: nur die Fragen dieser Art wieder freigeben
    s.used = s.used.filter((i) => i < 0 || !ok(QUESTIONS[i]))
    pool = free(want)
    if (!pool.length) pool = free([1, 2, 3, 4, 5])
  }
  // erst Kategorie, dann Frage, damit große Kategorien nicht dominieren
  const cats = [...new Set(pool.map((i) => QUESTIONS[i].c))].flatMap((c) => Array<string>(c === 'falle' ? 14 : WEIGHT[c] ?? 1).fill(c))
  // Bei Bildern zählt jedes gleich viel, sonst kämen die aus kleinen Kategorien ständig wieder
  const cat = pic ? QUESTIONS[pool[Math.floor(rng() * pool.length)]].c : cats[Math.floor(rng() * cats.length)]
  const inCat = pool.filter((i) => QUESTIONS[i].c === cat)
  const i = inCat[Math.floor(rng() * inCat.length)]
  s.used.push(i)
  return i
}

const SECS: Partial<Record<Phase, number>> = {
  title: 4.5, stake: 15, quote: 4.2, bet: 40, lift: 7, answer: 30, reveal: 8, payout: 7, double: 12,
  kampf: 22, hiebe: 10, ko: 7.5, elster: 8, raten: 25, ertappt: 9, uhu: 30, orakel: 10, razzia: 6.5, verhoer: 20, kaefig: 10, dreck: 6, stoss: 10, schnapp: 14, wurf: 15, brand: 9, loeschen: 9.5, koffer: 18, auf: 9, hochzeit: 10, scheidung: 8, testament: 24, erbe: 15, siegel: 4, erbt: 10, buzz: 25, say: 25, judge: 5, weiter: 15, vote: 20, voted: 5, lie: 50, bid: 30, sold: 5, blitz: 60, poll: 30, liste: 60,
  bank: 6.5, aim: 15, shot: 8, granate: 7, boom: 8, runde: 3.4, wahl: 15, halbzeit: 11, tresen: 18, zeche: 9,
  roulette: 45, kugel: 10, einsatz: 25, karten: 30, kasse: 9,
}
const riddle = (x: Question) => x.c === 'emoji'
const isOpen = (x: Question) => !x.opts && x.tol === undefined
/** „Der Dümmste fliegt“: leichte offene Fragen und als einzige Runde auch Trickfragen */
const dumb = (x: Question) => isOpen(full(x)) && (x.d < 3 || x.c === 'falle')
/** Schätzfragen gibt es nur im Schätzduell, wo der Nächste gewinnt */
const noGuess = (x: Question) => x.tol === undefined
/** Normale Runden: nur, was man tippen kann (oder „Stimmt’s?“), nie A bis D */
const plain = (x: Question) => noGuess(x) && x.opts?.length !== 3
const FITS: Partial<Record<Kind, (q: Question) => boolean>> = {
  normal: plain,
  // laut antworten: nur offene Fragen. Am Buzzer: nichts mit 50:50 und nichts zum Schätzen
  dumm: dumb,
  duel: (x) => full(x).opts?.length !== 1 && x.tol === undefined,
  team: (x) => x.opts?.length !== 1 && x.tol === undefined,
  bluff: (x) => !!x.free && x.c !== 'emoji' && !/ oder |Nenne/.test(x.q),
  near: (x) => x.tol !== undefined,
  blitz: (x) => !!quick(x).opts,
  // Nur Auswahlfragen: Beim Don gibt es keinen Streit um Tippfehler
  don: (x) => full(x).opts?.length === 3,
  finale: (x) => full(x).opts?.length === 3,
  emoji: riddle,
}
const LEVEL: Partial<Record<Kind, number[]>> = { dumm: [1, 2], bluff: [3, 4, 5], geier: [3, 4], kopfgeld: [3, 4], gericht: [2, 3], finale: [3], don: [3, 4], near: [1, 2, 3, 4, 5], blitz: [2, 3, 4], emoji: [1, 2] }
/**
 * Wie schwer die eigene Einzelfrage wird (Tims Vorgabe): nicht stur eine Stufe höher nach jeder richtigen Antwort, sondern danach,
 * wie gut es in der ganzen Partie läuft (`formOf`), mit viel Zufall. Ganz leichte Fragen bekommt fast nur, wer nichts auf die Reihe
 * bekommt, der Normalfall ist 2 bis 4, und 5 sehen nur die, bei denen es richtig gut läuft.
 * Je Zeile: Form, dann der Anteil der Stufen 1 bis 5 in Prozent. Dazwischen wird gemittelt.
 */
const MIX: [number, number[]][] = [
  [0.2, [30, 42, 23, 5, 0]], [0.35, [5, 40, 38, 17, 0]], [0.5, [0, 31, 41, 27, 1]], [0.68, [0, 17, 37, 37, 9]], [0.82, [0, 8, 26, 41, 25]],
]
/** 0 bis 1: Anteil richtiger Antworten in dieser Partie (am Anfang 0,5), dazu ein kleiner Teil nach Platzierung */
export function formOf(s: State, pid: string): number {
  const p = P(s, pid), n = s.players.length, chips = (x: Player) => x.chips - debt(x)
  const ahead = n > 1 ? s.players.filter((x) => chips(x) < chips(p)).length - s.players.filter((x) => chips(x) > chips(p)).length : 0
  return clamp((p.right + 1.5) / (p.answered + 3) + (n > 1 ? (ahead / (n - 1)) * 0.06 : 0), 0, 1)
}
export function levelFor(form: number, rng: Rng): number {
  const f = clamp(form, MIX[0][0], MIX[MIX.length - 1][0]), i = Math.max(1, MIX.findIndex(([x]) => x >= f)), [a, A] = MIX[i - 1], [b, B] = MIX[i], k = (f - a) / (b - a)
  let x = rng() * 100
  for (let d = 0; d < 5; d++) if ((x -= A[d] + (B[d] - A[d]) * k) < 0) return d + 1
  return 3
}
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
/**
 * Ab sieben Leuten zählt jede Sekunde neunfach: Was nur angeschaut wird, läuft dann etwas flotter.
 * Und wenn zwei Drittel fertig sind, haben die Trödler nur noch kurz Zeit (`hurry`).
 */
export const crowd = (s: State) => s.players.filter((p) => p.online).length > 6
const FAST: Partial<Record<Phase, number>> = { title: 0.8, quote: 0.75, reveal: 0.8, payout: 0.75, double: 0.75, runde: 0.8, stake: 0.8, voted: 0.8, sold: 0.8 }
/** Sekunden je aufgedeckter Antwort, gleich für Ablauf und Anzeige */
export const beatOf = (s: State, k: Kind) => (k === 'near' ? 2.2 : 2.6) * (crowd(s) ? 0.68 : 1)
function hurry(s: State, now: number, all: string[], done: (id: string) => boolean, secs: number) {
  const left = all.filter((i) => !done(i)).length
  if (all.length > 5 && left && left * 3 <= all.length && s.until !== null) s.until = Math.min(s.until, now + secs * 1000)
}
function go(s: State, phase: Phase, now: number, secs?: number) {
  if (phase === 'payout') smoulder(s)
  // Ausdrücklich verlangte Zeiten (Aufdecken, Don) bleiben, wie sie sind
  secs ??= SECS[phase] === undefined ? undefined : SECS[phase]! * (crowd(s) ? FAST[phase] ?? 1 : 1)
  s.phase = phase
  s.total = (secs ?? 0) * 1000
  s.until = secs ? now + s.total : null
  s.pausedLeft = null
  s.seq++
}

export function start(s: State, now: number, rng: Rng) {
  if (s.players.length < 2) return
  s.players.forEach((p) => Object.assign(p, { chips: START_CHIPS, loans: [], bets: 0, hits: 0, answered: 0, right: 0, streak: 0, armed: undefined, cap: undefined }))
  Object.assign(s, { guest: undefined, hold: undefined, gun: undefined, lastShot: undefined, visits: [], heat: false, nade: undefined, koffer: undefined, testament: undefined, papagei: undefined, spatz: undefined, dealt: [], ehe: undefined, wed: [], elster: undefined, uhu: undefined, razzia: undefined, jail: undefined, jailed: [], bar: undefined, barred: [], casino: undefined, cards: [], endGame: false, shown: 0, lvl: 1, kampf: undefined, bottle: undefined, molo: undefined, flame: undefined, burned: [] })
  s.log = []
  s.cast = makeCast(s, rng)
  s.slots = makeExtras(s, rng)
  s.brew = undefined
  s.games = shuffle<Game>(['roulette', 'blackjack'], rng)
  s.plan = makePlan(s, rng)
  s.idx = -1
  nextRound(s, now, rng)
}

/** Die Besetzung: Nicht jeder tritt in jeder Partie auf. Wer letztes Mal gefehlt hat, ist eher dran. */
export function makeCast(s: State, rng: Rng): Guest[] {
  const x = s.settings, len = x.length, can = GUESTS.filter((k) => (k === 'kopfgeld' || k === 'don' || k === 'gericht' ? !x.off.includes(k) : x[k] !== false && (k !== 'hochzeit' || s.players.length > 2)))
  const luck = new Map(can.map((k) => [k, rng() + (s.cast?.includes(k) ? 0.45 : 0)])), mix = [...can].sort((a, b) => luck.get(a)! - luck.get(b)!)
  const visit = (k: Guest) => VISITS.includes(k as Kind), n = len <= 10 ? 4 : len <= 15 ? 5 : len <= 20 ? 6 : len <= 30 ? 7 : 8, v = mix.filter(visit).slice(0, len <= 15 ? 1 : 2)
  return [...v, ...mix.filter((k) => !visit(k)).slice(0, n - v.length)]
}
/**
 * Termine der Extras. Casino und Halbzeit sind fest, die Überraschungen der Besetzung kommen aus einem gemischten Beutel:
 * Jede ist einmal dran, bevor sich eine wiederholt. Höchstens zweimal, in langen Partien dreimal.
 */
export function makeExtras(s: State, rng: Rng): NonNullable<State['slots']> {
  const x = s.settings, cast = s.cast ?? GUESTS, all = (['nade', 'elster', 'uhu', 'razzia', 'koffer', 'hochzeit', 'testament'] as const).filter((k) => cast.includes(k))
  const count = { 10: 3, 15: 5, 20: 7, 30: 10 }[x.length] ?? 13, bars = { 10: 1, 15: 1, 20: 2, 30: 2 }[x.length] ?? 3
  const bag: ExtraKind[] = []
  while (all.length && bag.length < Math.min(count, all.length * (x.length <= 20 ? 2 : 3))) {
    const next = shuffle<ExtraKind>(all, rng)
    if (next.length > 1 && next[0] === bag.at(-1)) next.push(next.shift()!)
    bag.push(...next)
  }
  bag.length = Math.min(bag.length, count)
  // Diese drei passen nicht vor jede Runde. In kurzen Partien kommen sie früh, sonst fielen sie oft aus
  const picky = (k: ExtraKind) => Number(k !== 'razzia' && k !== 'uhu' && k !== 'hochzeit')
  if (x.length <= 15) bag.sort((a, b) => picky(a) - picky(b))
  return [
    ...(x.casino === false ? [] : [{ kind: 'casino' as const, at: 0.3 + rng() * 0.12 }]), { kind: 'halb', at: 0.5 },
    ...(!cast.includes('bar') ? [] : Array.from({ length: bars }, (_, i) => ({ kind: 'bar' as const, at: 0.4 + ((i + rng() * 0.5) / bars) * 0.5 }))),
    // Der Papagei schaut nur in jeder zweiten Partie vorbei, und dann genau einmal
    ...(x.papagei === false || rng() < 0.5 ? [] : [{ kind: 'papagei' as const, at: 0.15 + rng() * 0.6 }]),
    // Der Spatz kommt genau zweimal, jeweils bei der nächsten falschen Antwort. `at` zählt hier die Einzelfragen, nicht die Runden
    ...(x.spatz === false || s.players.length < 3 ? [] : [0.05, 0.4].map((at) => ({ kind: 'spatz' as const, at: at + rng() * 0.15 }))),
    ...(x.kampf === false || rng() >= DUEL_CHANCE ? [] : [{ kind: 'kampf' as const, at: 0.15 + rng() * 0.6 }]),
    ...bag.map((kind, i) => ({ kind, at: 0.04 + ((i + rng() * 0.7) / bag.length) * 0.86 })),
  ]
}

export const here = (s: State) => s.players.filter((p) => p.online).map((p) => p.id)
/** Wer gegangen ist, hält den Tisch nicht auf: Sein Zug rutscht ans Ende der Runde und entfällt, wenn er dann noch fehlt. */
function playable(s: State, it: PlanItem): boolean {
  if (isTurn(it.kind) || isGuestSolo(it.kind)) return it.who.every((i) => P(s, i)?.online)
  return here(s).length >= (SPECIALS.find(([k]) => k === it.kind)?.[1] ?? 2)
}
/** Nachzügler setzen sich dazu und sind ab jetzt in jeder Runde reihum einmal dran. */
function seatWaiting(s: State, rng: Rng) {
  for (const p of s.waiting ?? []) {
    s.players.push(p)
    for (const n of new Set(s.plan.slice(s.idx).filter((x) => isTurn(x.kind)).map((x) => x.n))) {
      const at = s.plan.map((x, i) => (i >= s.idx && x.n === n ? i : -1)).filter((i) => i >= 0)
      s.plan.splice(at[0] + Math.floor(rng() * (at.length + 1)), 0, { kind: 'normal', mod: 'none', who: [p.id], n })
    }
  }
  s.waiting = []
}

export function nextRound(s: State, now: number, rng: Rng) {
  s.idx++
  if (s.idx < s.plan.length) {
    seatWaiting(s, rng)
    // Sind fast alle weg, ist eher die Verbindung gestört: dann nichts umstellen
    while (here(s).length >= 2 && s.idx < s.plan.length && !playable(s, s.plan[s.idx])) {
      const it = s.plan[s.idx], k = s.plan.findIndex((x, i) => i > s.idx && x.n === it.n && playable(s, x))
      const on = it.who.filter((i) => P(s, i)?.online)
      if (k > 0) s.plan.splice(s.idx, 0, ...s.plan.splice(k, 1))
      else if (it.kind === 'duel' && on.length) s.plan[s.idx] = { ...it, kind: 'normal', who: on }
      else if (!isTurn(it.kind) && !VISITS.includes(it.kind)) s.plan[s.idx] = { ...it, kind: 'all', who: [] }
      else s.plan.splice(s.idx, 1)
    }
  }
  if (s.idx >= s.plan.length) {
    s.r = null
    const any = s.players.some((p) => p.loans.length)
    if (any) return go(s, 'debts', now, 3 + 2.2 * s.players.filter((p) => p.loans.length).length)
    return finish(s, now)
  }
  // Fiel der letzte Zug der Strafrunde aus, ist sie trotzdem vorbei
  if (s.jail && s.plan[s.idx].n > s.jail.n) s.jail = undefined
  s.lvl = Math.max(1, Math.round((s.players.reduce((a, p) => a + Math.max(0, worth(p)), 0) / s.players.length / START_CHIPS) * 10) / 10)
  const it = s.plan[s.idx]
  if (it.kind === 'finale' && !s.endGame && s.settings.casino !== false) {
    s.idx--
    s.endGame = true
    return openCasino(s, now, rng)
  }
  const ids = here(s).length >= 2 ? here(s) : s.players.map((p) => p.id)
  const everyone = ['don', 'finale', 'all', 'dumm', 'team', 'bluff', 'near', 'wer', 'emoji'].includes(it.kind)
  const mix = shuffle(ids, rng)
  const half = Math.floor(ids.length / 2)
  const mixed = [it.kind === 'normal' ? Math.min(levelFor(formOf(s, it.who[0]), rng), P(s, it.who[0]).cap ?? 5) : levelFor(0.5, rng)]
  const li = it.kind === 'liste' ? pickList(s, rng) : -1
  const q = it.kind === 'wer' || li >= 0 ? 0 : pick(s, rng, LEVEL[it.kind] ?? (it.kind === 'normal' || it.kind === 'auktion' ? mixed : [2, 3]), FITS[it.kind] ?? noGuess, PIC_KINDS.includes(it.kind))
  const r: Round = {
    kind: it.kind, mod: it.mod, who: everyone ? ids : it.who, teams: { A: mix.slice(0, half), B: mix.slice(half, half * 2) },
    q, quotes: {}, bets: {}, selfStake: null, typed: {}, ok: {}, insider: null, doubling: 0, doubled: false, overrides: [],
    step: 0, buzzed: null, locked: [], winner: null, score: { A: 0, B: 0 }, count: 1, turn: 0, wrong: [],
    votes: {}, loser: null, lifeLost: [], pays: [],
    list: [], lies: {}, nope: [], bids: {}, price: 0, polls: {}, ask: li >= 0 ? LISTS[li].q : it.kind === 'wer' ? pickPrompt(s, rng) : null, points: 0, last: null,
    li, found: [], miss: [],
  }
  s.r = r
  if (it.kind === 'emoji') r.emo = { hit: [], miss: {}, sum: {}, n: {} }
  if (it.kind === 'finale') r.who = ranking(s).map((p) => p.id).filter((i) => ids.includes(i)).reverse()
  // Expertenfrage oder Letztplatzierter: Man sucht sich das Thema aus zweien aus
  if (it.kind === 'normal') offer(s, rng)
  if (it.kind === 'normal' || it.kind === 'all') for (const id of r.who) r.quotes[id] = quotesFor(s, id, asked(r), it.mod)
  if (it.kind === 'duel') {
    // So reihen, wie die beiden von der Tischmitte aus gesehen sitzen: links zuerst
    const at = (id: string) => s.players.findIndex((p) => p.id === id), n = s.players.length
    if ((at(it.who[1]) - at(it.who[0]) + n) % n > n / 2) r.who = [it.who[1], it.who[0]]
    const [a, b] = r.who
    const pa = odds(s.stats, P(s, a).name, asked(r))
    const pb = odds(s.stats, P(s, b).name, asked(r))
    const w = clamp(pa / (pa + pb), 0.2, 0.8)
    r.quotes[a] = { yes: quote(w), no: 0 }
    r.quotes[b] = { yes: quote(1 - w), no: 0 }
  }
  if (it.kind === 'geier') {
    const id = ranking(s).find((p) => ids.includes(p.id))!.id
    r.who = [id]
    r.price = Math.max(0, r5(P(s, id).chips * 0.25))
    r.quotes[id] = quotesFor(s, id, asked(r), 'none')
  }
  if (it.kind === 'kopfgeld') {
    r.quotes[it.who[0]] = quotesFor(s, it.who[0], asked(r), 'none')
    r.price = bad(s, it.who[0], 'sheriff')
  }
  if (it.kind === 'gericht') {
    r.quotes[it.who[0]] = quotesFor(s, it.who[0], asked(r), 'none')
    r.price = r5(debt(P(s, it.who[0])) / 2)
  }
  // Auf den Nächsten am Ziel: man selbst zählt nicht mit, darum gibt es einen Gegner weniger
  if (it.kind === 'near') for (const id of ids) r.quotes[id] = { yes: clamp(ids.length - 1, 2, 5), no: 0 }
  if (it.kind === 'blitz') RANGES.forEach((x, i) => (r.quotes['b' + i] = { yes: x.yes, no: 0 }))
  if (it.kind === 'liste') LIST_RANGES.forEach((x, i) => (r.quotes['n' + i] = { yes: x.yes[(LISTS[li].d - 1) / 2], no: 0 }))
  if (it.kind === 'wer') for (const { id } of s.players) r.quotes[id] = { yes: Math.round(clamp(ids.length * 0.6, 2, 5) * 10) / 10, no: 0 }
  if (it.kind === 'team') r.quotes = { A: { yes: 2, no: 0 }, B: { yes: 2, no: 0 } }
  if (it.kind === 'dumm') {
    // Tims Vorgabe: bis vier Leute drei Leben, ab fünf zwei, ab sieben nur eins, sonst zieht es sich
    r.lives = ids.length > 6 ? 1 : ids.length > 4 ? 2 : 3
    s.players.forEach((p) => (p.lives = r.lives!))
    for (const id of ids) r.quotes[id] = { yes: Math.max(2, ids.length - 1), no: 0 }
  }
  if (it.mod === 'insider') r.insider = shuffle(ids.filter((i) => !it.who.includes(i) && i !== s.jail?.pid), rng)[0] ?? null
  // Nur eine neue Runde wird angesagt, nicht jeder Zug. Besuche gehören zu keiner Runde.
  if (VISITS.includes(it.kind) || s.shown === it.n) return showTitle(s, now)
  s.shown = it.n
  go(s, 'runde', now)
}
/** Welche Runde läuft, und wie viele Leute in ihr schon dran waren oder gerade dran sind (0 bei Gruppenrunden) */
export function turnOf(s: State) {
  const it = s.plan[s.idx], turns = it ? s.plan.filter((x) => x.n === it.n && isTurn(x.kind)) : []
  return { n: it?.n ?? 1, of: s.settings.length, done: it && isTurn(it.kind) ? s.plan.slice(0, s.idx + 1).filter((x) => x.n === it.n && isTurn(x.kind)).flatMap((x) => x.who).length : 0, all: turns.flatMap((x) => x.who).length }
}
const showTitle = (s: State, now: number) => {
  const r = s.r!
  go(s, 'title', now, VISITS.includes(r.kind) ? 10 : (r.kind === 'normal' && r.mod === 'none') || cardDue(s) ? 3.5 : crowd(s) ? 5 : 6.5)
}
/** Allein auf dem letzten Platz und deutlich hinter dem Ersten? */
const trails = (s: State, id: string) => {
  const on = [...s.players].filter((p) => p.online).sort((a, b) => worth(a) - worth(b))
  return on.length > 1 && on[0].id === id && worth(on[0]) < worth(on[1]) && worth(on[0]) < worth(on.at(-1)!) * 0.85
}
/** Zwei Kategorien zur Wahl (Tims Vorgabe): bei jeder Expertenfrage, auch bei „Doppelt oder nichts“, und für den Letztplatzierten auf seiner Stufe */
function offer(s: State, rng: Rng): boolean {
  const r = s.r!, { c, d } = QUESTIONS[r.q]
  const last = !r.doubling && s.plan[s.idx].n > 1 && trails(s, r.who[0])
  r.choice = d === 5 || last ? [r.q, pick(s, rng, [d], (x) => plain(x) && x.c !== c, true)] : undefined
  return !!r.choice
}

/** Wer darf in dieser Runde wetten? */
export function bettors(s: State): string[] {
  const r = s.r
  if (!r) return []
  // Aus dem Käfig wettet keiner
  const ids = s.players.map((p) => p.id).filter((i) => i !== s.jail?.pid)
  if (r.kind === 'don' || r.kind === 'finale' || r.kind === 'emoji') return []
  return isSolo(r.kind) || r.kind === 'duel' ? ids.filter((i) => !r.who.includes(i)) : ids
}
/** Wer tippt gerade eine Antwort? */
export function answering(s: State): string[] {
  const r = s.r!
  if (r.kind === 'duel' || r.kind === 'team') return r.buzzed ? [r.buzzed] : []
  if (r.kind === 'finale') return climbing(r)
  return r.kind === 'geier' ? s.players.map((p) => p.id) : r.who
}
/** Finale: wer noch auf der Leiter steht, und was der Einsatz je Stufe als Gewinn bringt (Auszahlung das 2-, 4- und 8-fache) */
export const climbing = (r: Round) => r.who.filter((i) => r.out?.[i] === undefined && !r.fallen?.includes(i))
export const STEPS = [0, 1, 3, 7]
/** Mindesteinsatz im Finale: ein Fünftel */
export const finaleMin = (chips: number) => (chips > 0 ? Math.min(chips, Math.max(10, r5(chips * 0.2))) : 0)
/** Nur einer steht im Mittelpunkt */
export const isSolo = (k: Kind) => k === 'normal' || k === 'geier' || k === 'auktion' || k === 'blitz' || k === 'liste' || isGuestSolo(k)
/** Nach der Auflösung zählt genau eine Antwort */
export const isSingle = (k: Kind) => k === 'normal' || k === 'auktion' || isGuestSolo(k)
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
  if (!['bet', 'lift', 'answer', 'dreck', 'stoss', 'schnapp', 'reveal', 'payout', 'buzz', 'say', 'judge', 'vote', 'voted', 'lie', 'blitz', 'poll', 'liste', 'debts', 'final'].includes(s.phase)) return false
  if (s.phase === 'bet' || s.phase === 'lift') return !isBlindBet(r)
  return s.phase !== 'vote' && s.phase !== 'voted' && !(r.kind === 'dumm' && s.phase === 'payout')
}

export const cardOf = (s: State): CardId => (s.spatz ? 'spatz' : s.molo || s.phase === 'loeschen' ? 'molo' : s.nade ? 'granate' : s.casino ? s.casino.game : s.bar ? 'bar' : s.kampf ? 'kampf' : s.elster ? 'elster' : s.uhu?.open ? 'uhu' : s.razzia ? 'razzia' : s.koffer ? 'koffer' : s.ehe?.open ? 'hochzeit' : s.testament ? 'testament' : s.r!.kind)
/** Läuft gerade ein Extra zwischen zwei Runden? */
export const extraOf = (s: State) => !!(s.molo || s.phase === 'loeschen' || s.nade || s.casino || s.bar || s.kampf || s.elster || s.uhu?.open || s.razzia || s.koffer || s.ehe?.open || s.testament)
/** Diese Karten kommen nur beim ersten Mal */
const ONCE: CardId[] = ['bar', 'kampf', 'elster', 'uhu', 'razzia', 'koffer', 'hochzeit', 'testament', 'spatz', 'molo']
/** Kommt jetzt eine Erklärkarte? Die normale Wette wird nur einmal erklärt, Spezialrunden jedes Mal. */
export const cardDue = (s: State) => s.settings.cards !== false && (ONCE.includes(cardOf(s)) ? !s.cards?.includes(cardOf(s)) : cardOf(s) !== 'normal' || (s.r!.mod === 'none' && !s.cards?.includes('normal')))
/** Beim ersten Mal in Ruhe lesen, danach nur zur Erinnerung. Haben alle „Verstanden“ gedrückt, geht es sofort weiter. */
function showCard(s: State, now: number) {
  const id = cardOf(s), again = !!s.cards?.includes(id)
  s.cards = [...(s.cards ?? []).filter((x) => x !== id), id]
  s.read = []
  go(s, 'karte', now, again ? 7 : 15)
}
function afterCard(s: State, now: number, rng: Rng) {
  if (s.spatz) return go(s, 'stoss', now)
  if (s.molo) return go(s, 'wurf', now)
  if (s.nade) return go(s, 'granate', now)
  if (s.casino) return go(s, s.casino.game === 'roulette' ? 'roulette' : 'einsatz', now)
  if (s.bar) return go(s, 'tresen', now)
  if (s.kampf) return go(s, 'kampf', now)
  if (s.elster) return go(s, 'elster', now)
  if (s.uhu?.open) return go(s, 'uhu', now)
  if (s.razzia) return go(s, 'razzia', now)
  if (s.koffer) return go(s, 'koffer', now)
  if (s.ehe?.open) return go(s, 'hochzeit', now)
  if (s.testament) return go(s, 'testament', now)
  afterTitle(s, now, rng)
}
function afterTitle(s: State, now: number, rng: Rng) {
  const r = s.r!
  if (r.choice) return go(s, 'wahl', now)
  if (r.kind === 'finale') return go(s, 'bid', now)
  if (r.kind === 'normal') return r.mod === 'blind' ? go(s, 'quote', now) : go(s, 'stake', now)
  if (r.kind === 'duel' || r.kind === 'geier' || isGuestSolo(r.kind)) return go(s, 'quote', now)
  if (r.kind === 'all' || r.kind === 'near' || r.kind === 'don') return go(s, 'answer', now)
  if (r.kind === 'bluff') return go(s, 'lie', now)
  if (r.kind === 'auktion') return go(s, 'bid', now)
  if (r.kind === 'wer') return go(s, 'poll', now)
  if (r.kind === 'emoji') return go(s, 'emoji', now, EMOJI_SECS)
  openBets(s, now, rng)
}
/** Bluff: Lügen einsammeln, gleiche zusammenlegen, mit Vorrat auffüllen, Wahrheit dazwischen. */
function afterLie(s: State, now: number, rng: Rng) {
  const r = s.r!
  const q = asked(r)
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
  openBets(s, now, rng, 50)
}
/** Emoji-Rätsel: nächstes Rätsel (jedes etwas schwerer) oder abrechnen */
function afterEmoji(s: State, now: number, rng: Rng) {
  const r = s.r!, e = r.emo!
  if (r.count < EMOJIS) {
    r.count++
    r.q = pick(s, rng, r.count === 2 ? [2, 3] : [3, 4, 5], riddle)
    e.hit = []
    e.miss = {}
    return go(s, 'emoji', now, EMOJI_SECS)
  }
  r.pays = []
  for (const [id, sum] of Object.entries(e.sum)) pay(s, id, sum, `${e.n[id]} von ${EMOJIS} erkannt`, true)
  go(s, 'payout', now)
}
/** Auktion: Das höchste Gebot bekommt die Frage, bei Gleichstand entscheidet das Los. */
function afterBid(s: State, now: number, rng: Rng) {
  const r = s.r!
  if (r.kind === 'finale') {
    r.out = {}
    r.fallen = []
    for (const id of r.who) {
      r.bids[id] = Math.max(r.bids[id] ?? 0, finaleMin(P(s, id).chips))
      if (!r.bids[id]) r.out[id] = 0
    }
    return climbing(r).length ? go(s, 'answer', now) : go(s, 'payout', now)
  }
  const top = Math.max(0, ...Object.values(r.bids))
  if (!top) return go(s, 'payout', now, 5)
  const id = shuffle(Object.keys(r.bids).filter((i) => r.bids[i] === top), rng)[0]
  r.who = [id]
  r.price = top
  r.quotes[id] = quotesFor(s, id, asked(r), 'none')
  go(s, 'sold', now)
}
/** Aufgedeckt wird nur, worauf jemand gesetzt hat, und am Ende die Wahrheit. */
export const bluffOrder = (r: Round) => [...r.list.filter((x) => !x.ok && Object.values(r.bets).some((b) => b.on === x.id)), ...r.list.filter((x) => x.ok)]

/** Darf niemand wetten (zu zweit, und einer sitzt im Käfig), entfällt das Wetten */
function openBets(s: State, now: number, rng: Rng, secs?: number) {
  const r = s.r!
  // Er petzt nur, solange danach noch jemand wetten kann, und nur wenn die Frage schon zu sehen ist
  const bird = s.slots?.find((x) => x.kind === 'papagei')
  s.papagei = bird && s.plan[s.idx].n / s.settings.length >= bird.at && r.kind === 'normal' && (r.mod === 'none' || r.mod === 'sturz') && online(s, bettors(s)).length > 2 ? { at: null } : undefined
  if (bettors(s).length || (r.kind === 'normal' && r.mod === 'blind')) return go(s, 'bet', now, secs)
  afterBet(s, now, rng)
}
function afterBet(s: State, now: number, rng: Rng) {
  const r = s.r!
  if (r.kind === 'normal') {
    if (r.selfStake === null) r.selfStake = defaultStake(s, r.who[0])
    return go(s, 'answer', now)
  }
  if (r.kind === 'all') {
    r.who = shuffle(r.who, rng)
    return go(s, 'reveal', now, beatOf(s, 'all') * (r.who.length + 1) + 2)
  }
  if (r.kind === 'dumm') return go(s, 'say', now)
  if (r.kind === 'geier' || r.kind === 'auktion' || isGuestSolo(r.kind)) return go(s, 'answer', now)
  if (r.kind === 'near') return go(s, 'reveal', now, beatOf(s, 'near') * (r.who.length + 1) + 3)
  if (r.kind === 'bluff') return go(s, 'reveal', now, 3 * bluffOrder(r).length + 5)
  if (r.kind === 'blitz' || r.kind === 'liste') return go(s, r.kind, now)
  if (r.kind === 'wer') return go(s, 'reveal', now, 8)
  go(s, 'buzz', now)
}
/** Pflichteinsatz auf sich selbst: ein Zehntel, mindestens 100 */
export const defaultStake = (s: State, id: string) => Math.min(Math.max(SELF_MIN, r5(P(s, id).chips * 0.1)), Math.max(0, P(s, id).chips))

function log(s: State, id: string, ok: boolean) {
  const q = asked(s.r!)
  const p = P(s, id)
  p.answered++
  if (ok) p.right++
  // Schweres nicht gewusst: Die nächste Frage ist mindestens eine Stufe leichter, bis wieder etwas sitzt
  if (s.r!.kind === 'normal') p.cap = ok ? undefined : q.d > 3 ? q.d - 1 : p.cap
  if (ok && s.flame?.pid === id) s.flame.out = s.flame.saved = true
  s.log.push({ name: p.name, cat: q.c, d: q.d, ok, g: guess(q) })
}

function afterAnswer(s: State, now: number, rng: Rng) {
  const r = s.r!
  const q = asked(r)
  if (r.kind === 'all') {
    for (const id of r.who) r.ok[id] = solves(r.typed[id] ?? '', q)
    return openBets(s, now, rng)
  }
  if (r.kind === 'near') return openBets(s, now, rng)
  if (r.kind === 'don') {
    for (const id of r.who) r.ok[id] = solves(r.typed[id] ?? '', q)
    return go(s, 'reveal', now, donAt(r.who.length) + 1.5)
  }
  if (r.kind === 'finale') {
    const up = climbing(r)
    for (const id of up) r.ok[id] = solves(r.typed[id] ?? '', q)
    return go(s, 'reveal', now, beatOf(s, 'finale') * (up.length + 1) + 2)
  }
  if (r.kind === 'geier') {
    for (const p of s.players) r.ok[p.id] = solves(r.typed[p.id] ?? '', q)
    return go(s, 'reveal', now, beatOf(s, 'geier') * (s.players.length + 1) + 2)
  }
  if (isSingle(r.kind)) {
    r.ok[r.who[0]] = solves(r.typed[r.who[0]] ?? '', q)
    return dusty(s) ? go(s, 'dreck', now) : go(s, 'reveal', now)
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
// --- Abstauber ---
/** Mehr als so viele Versuche gibt es nicht, sonst zieht es sich */
const TRIES = 3
/** Falsch beantwortet, und ein Termin ist fällig: Ein Drittel von dem, was der Gefragte gewonnen hätte, liegt auf dem Tisch */
function dusty(s: State): boolean {
  const r = s.r!, id = r.who[0], q = asked(r)
  const all = s.plan.filter((x) => x.kind === 'normal'), past = all.filter((x) => s.plan.indexOf(x) <= s.idx).length
  // Ein „Stimmt’s?“ oder eine Schätzfrage wäre nach dem ersten Fehler geschenkt
  if (r.kind !== 'normal' || r.ok[id] || r.doubling || q.opts?.length === 1 || q.tol !== undefined || rivals(s).length < 2) return false
  const due = s.slots?.find((x) => x.kind === 'spatz' && past / all.length >= x.at)
  if (!due) return false
  s.slots = s.slots!.filter((x) => x !== due)
  const me = P(s, id), lost = profit(Math.max(r.selfStake ?? 0, 50), r.quotes[id].yes, Math.max(me.chips, 50), r.mod === 'blind')
  s.spatz = { amt: Math.max(up(s, 100), neat(lost / 3)), press: {}, at: null, text: '', said: [], win: null }
  return true
}
/** Wer noch abstauben darf */
export const rivals = (s: State) => here(s).filter((i) => i !== s.r!.who[0] && !s.spatz?.said.some((x) => x.pid === i))
/** Antwortmöglichkeiten ohne die schon verbrannten */
export const leftOver = (s: State) => {
  const o = options(asked(s.r!)), gone = [s.r!.typed[s.r!.who[0]] ?? '', ...(s.spatz?.said.map((x) => x.text) ?? [])].map(norm)
  return o?.filter((x) => !gone.includes(norm(x))) ?? null
}
/** Der Schnellste hat das Wort. Gemessen wird am Handy, damit eine langsame Verbindung nichts ausmacht. */
function pounce(s: State, now: number) {
  const z = s.spatz!, first = Object.entries(z.press).filter(([i]) => rivals(s).includes(i)).sort((a, b) => a[1] - b[1])[0]
  if (!first) return go(s, 'reveal', now)
  z.at = first[0]
  z.press = {}
  go(s, 'schnapp', now)
}
function dusted(s: State, now: number) {
  const z = s.spatz!
  if (solves(z.text, asked(s.r!))) {
    z.win = z.at
    return go(s, 'reveal', now)
  }
  z.said.push({ pid: z.at!, text: z.text })
  z.at = null
  z.text = ''
  go(s, z.said.length < TRIES && rivals(s).length && leftOver(s)?.length !== 1 ? 'stoss' : 'reveal', now)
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
  if (p.streak >= STREAK) { p.streak = 0; p.armed ??= s.seq }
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
    if (!ok && stake > defaultStake(s, id) && isAllIn(stake, me.chips)) s.heat = true
    pay(s, id, gain, 'auf sich selbst', ok)
    if (ok) mixDrink(s, id)
    // Gilt die Antwort nach dem Einspruch doch, gibt es nichts abzustauben, und keiner zahlt
    if (s.spatz && !ok) {
      if (s.spatz.win) pay(s, s.spatz.win, s.spatz.amt, 'abgestaubt', true)
      for (const x of s.spatz.said) pay(s, x.pid, -bad(s, x.pid, 'spatz'), 'daneben gestaubt', false)
    }
    s.spatz = undefined
  } else if (r.kind === 'all') {
    for (const id of r.who) log(s, id, r.ok[id])
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, (bet.side === 'yes') === r.ok[bet.on], r.quotes[bet.on][bet.side], `${P(s, bet.on).name} weiß es${bet.side === 'yes' ? '' : ' nicht'}`, false)
    }
    for (const id of r.who) if (r.ok[id]) pay(s, id, up(s, GOOD.all), 'selbst gewusst', true)
  } else if (r.kind === 'duel') {
    if (r.winner) {
      const w = r.winner
      const l = r.who.find((i) => i !== w)!
      for (const id of bettors(s)) {
        const bet = r.bets[id]
        if (bet && !bet.pass) settleBet(s, id, bet.on === w, r.quotes[w].yes, P(s, bet.on).name, false)
      }
      pay(s, w, up(s, GOOD.duel), 'Duell gewonnen', true)
      pay(s, l, -bad(s, l, 'duel'), 'Duell verloren', false)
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
      pay(s, id, ok ? up(s, PRIZE[asked(r).d]) : -r.price, ok ? 'Frage ersteigert und gewusst' : 'Gebot verloren', ok)
    } else {
      for (const p of s.players) if (r.typed[p.id] !== undefined) log(s, p.id, r.ok[p.id])
      const knew = bettors(s).filter((i) => r.ok[i])
      if (ok) pay(s, id, Math.max(up(s, 100), r.price), 'Beute verteidigt', true)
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
    if (r.kind === 'gericht') {
      const p = P(s, id), was = debt(p)
      // Richtig streicht die Hälfte, falsch kostet ein Zehntel Gebühren. Chips fließen keine.
      if (ok) p.loans = p.loans.map((x) => r5(x / 2))
      else p.loans.push(Math.max(10, r5(was * 0.1)))
      r.price = Math.abs(was - debt(p))
      r.pays.push({ pid: id, delta: 0, text: ok ? `${r.price.toLocaleString('de-DE')} Schulden gestrichen` : `${r.price.toLocaleString('de-DE')} Schulden dazu`, ok })
    } else if (ok) pay(s, id, up(s, BOUNTY), 'Kopfgeld selbst kassiert', true)
    else {
      const loot = r.price
      pay(s, id, -loot, 'vom Sheriff erwischt', false)
      if (loot) for (const i of right) pay(s, i, Math.max(5, r5(loot / right.length)), 'Anteil am Kopfgeld', true)
    }
  } else if (r.kind === 'don') {
    const right = r.who.filter((i) => r.ok[i])
    let pot = 0
    for (const id of r.who) {
      log(s, id, r.ok[id])
      if (r.ok[id]) continue
      const fee = bad(s, id, 'don')
      pot += fee
      pay(s, id, -fee, 'Schutzgeld', false)
    }
    // Wussten es alle, zahlt der Don
    for (const id of right) pay(s, id, pot ? Math.max(up(s, 100), r5(pot / right.length)) : up(s, GOOD.don), pot ? 'Anteil am Schutzgeld' : 'Der Don zahlt', true)
  } else if (r.kind === 'finale') {
    const q = asked(r), was = climbing(r)
    for (const id of was) {
      log(s, id, r.ok[id])
      if (!r.ok[id]) r.fallen!.push(id)
    }
    const up = climbing(r)
    if (r.count < 3 && up.length) {
      // Das nächste Thema steht schon fest, damit man weiß, worauf man sich einlässt
      const next = pick(s, rng, r.count === 1 ? [4] : [5], (x) => FITS.finale!(x) && x.c !== q.c)
      r.go = {}
      r.q = next
      return go(s, 'weiter', now)
    }
    for (const id of up) r.out![id] = r.count
    settleFinale(s)
  } else if (r.kind === 'near') {
    const won = closest(r, r.who)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      // Die eigene Schätzung zählt bei der eigenen Wette nicht mit: absichtlich daneben tippen bringt nichts
      const best = closest(r, r.who.filter((i) => i !== id))
      if (bet && !bet.pass && best.length) settleBet(s, id, best.includes(bet.on), r.quotes[bet.on].yes, `${P(s, bet.on).name} am nächsten`, false)
    }
    const exact = won.length > 0 && off(r, won[0]) === 0
    for (const id of won) pay(s, id, r5((up(s, nearPot(r.who.length)) * (exact ? 2 : 1)) / won.length), exact ? 'genau getroffen' : 'am nächsten dran', true)
  } else if (r.kind === 'bluff') {
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, r.list.find((x) => x.id === bet.on)!.ok, 2.5, r.list.find((x) => x.id === bet.on)!.ok ? 'Wahrheit erkannt' : 'reingefallen', false)
    }
    for (const x of r.list) {
      const n = Object.values(r.bets).filter((b) => b.on === x.id).length
      if (n) for (const id of x.by) pay(s, id, up(s, GOOD.fooled) * n, n === 1 ? 'einen reingelegt' : `${n} reingelegt`, true)
    }
  } else if (r.kind === 'blitz') {
    const hit = rangeOf(r.points)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, bet.on === hit, r.quotes[bet.on].yes, `${RANGES[Number(bet.on[1])].text} Punkte`, false)
    }
    if (r.points) pay(s, r.who[0], r.points * up(s, GOOD.blitz), r.points === 1 ? '1 Punkt geholt' : `${r.points} Punkte geholt`, true)
  } else if (r.kind === 'liste') {
    const n = r.found.length
    const hit = 'n' + LIST_RANGES.findIndex((x) => n <= x.to)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass) settleBet(s, id, bet.on === hit, r.quotes[bet.on].yes, `${betText(bet.on)} Treffer`, false)
    }
    if (n) pay(s, r.who[0], n * up(s, LIST_PAY[LISTS[r.li].d]) + (n >= LIST_NEED ? up(s, GOOD.five) : 0), n >= LIST_NEED ? 'alle fünf genannt' : `${n} von 5 genannt`, true)
  } else if (r.kind === 'wer') {
    const won = elected(s)
    for (const id of bettors(s)) {
      const bet = r.bets[id]
      if (bet && !bet.pass && won.length) settleBet(s, id, won.includes(bet.on), r.quotes[bet.on].yes, P(s, bet.on).name, false)
    }
    for (const id of won) pay(s, id, up(s, GOOD.wer), 'Schmerzensgeld', true)
  } else if (r.kind === 'team') {
    const { A, B } = r.score
    const done = r.count >= 3 && A !== B
    if (!done && !(Math.abs(A - B) === 2 && r.count === 2) && r.count < 6) {
      r.count++
      r.q = pick(s, rng, [2, 3], FITS.team, true)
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

function settleFinale(s: State) {
  const r = s.r!
  for (const id of r.who) {
    const amt = r.bids[id]
    if (!amt) continue
    if (r.fallen!.includes(id)) pay(s, id, -amt, 'von der Leiter gefallen', false)
    else pay(s, id, amt * STEPS[r.out![id]], ['', 'nach Frage 1 ausgestiegen', 'nach Frage 2 ausgestiegen', 'alle drei gewusst'][r.out![id]], true)
  }
}
/** Finale: Wer nicht „weiter“ gesagt hat, steigt mit seinem Gewinn aus. */
function afterWeiter(s: State, now: number) {
  const r = s.r!
  for (const id of climbing(r)) if (!r.go![id]) r.out![id] = r.count
  if (!climbing(r).length) {
    r.pays = []
    settleFinale(s)
    return go(s, 'payout', now)
  }
  r.count++
  Object.assign(r, { typed: {}, ok: {} })
  go(s, 'answer', now)
}

function afterPayout(s: State, now: number, rng: Rng) {
  const r = s.r!
  const id = r.who[0]
  // Für den Uhu zählt die eigentliche Frage, nicht „Doppelt oder nichts“
  if (r.kind === 'normal' && !r.doubled && s.uhu?.n === s.plan[s.idx].n) s.uhu.got[id] = !!r.ok[id]
  if (r.kind === 'normal' && !r.doubled && r.ok[id] && P(s, id).online) {
    r.doubled = true
    return go(s, 'double', now)
  }
  roundOver(s, now, rng)
}

/** Zwischen zwei Runden passiert höchstens eine Sache: ein fester Termin, die Flinte oder ein Besuch. */
function roundOver(s: State, now: number, rng: Rng) {
  const cur = s.plan[s.idx], next = s.plan[s.idx + 1], at = cur.n / s.settings.length
  // Die Runde ist um: Der Käfig geht wieder auf
  if (s.jail && (!next || next.n > s.jail.n)) s.jail = undefined
  if (s.uhu && (!next || next.n > s.uhu.n)) return fulfil(s, now)
  if (s.ehe && (!next || next.n > s.ehe.n)) return divorce(s, now)
  // Er hat etwas gewusst (oder es ist genug verbrannt): Die Feuerwehr kommt
  if (!next) s.flame = undefined
  if (s.flame?.out) return go(s, 'loeschen', now)
  if (s.bottle && !P(s, s.bottle)?.online) s.bottle = undefined
  // Nach einem Besuch geht es gleich weiter, vor dem Finale kommt nur noch das Casino
  if (next && next.kind !== 'finale' && !VISITS.includes(cur.kind) && here(s).length >= 2) {
    // Nur die Flinte darf mitten in eine Runde platzen
    const edge = next.n !== cur.n
    const due: { at: number; run: () => void }[] = []
    if (edge) for (const x of s.slots ?? []) {
      if (at < x.at || (x.kind === 'bar' && !barCall(s, at)) || !fitsNow(s, x.kind, next.n)) continue
      due.push({ at: x.at, run: () => {
        s.slots = s.slots!.filter((y) => y !== x)
        if (x.kind === 'halb') return go(s, 'halbzeit', now)
        if (x.kind === 'casino') return openCasino(s, now, rng)
        if (x.kind === 'kampf') return crash(s, now)
        if (x.kind === 'elster') return sneak(s, now, rng)
        if (x.kind === 'uhu') return foresee(s, now, next.n, rng)
        if (x.kind === 'razzia') {
          s.razzia = { q: pick(s, rng, [2, 3, 4], (q) => full(q).opts?.length === 3), picks: {}, loser: null, amt: 0 }
          return open(s, now, 'razzia')
        }
        if (x.kind === 'koffer') return smuggle(s, now, rng)
        if (x.kind === 'hochzeit') return marry(s, now, next.n, rng)
        if (x.kind === 'testament') {
          s.testament = { ...will((a) => shuffle(a, rng)), no: 0, picks: {}, heir: null, amt: 0 }
          return open(s, now, 'testament')
        }
        if (x.kind === 'nade') {
          s.nade = { at: shuffle(here(s), rng)[0], li: pickBomb(s, rng), used: [], last: null, secs: FUSE.from, votes: [], amt: 0 }
          return open(s, now, 'granate')
        }
        s.bar = { by: barCall(s, at)!, at: null, amt: 0 }
        open(s, now, 'tresen')
      } })
    }
    const first = due.sort((a, b) => a.at - b.at)[0]
    if (first) return first.run()
    if (s.bottle && here(s).length >= 2) {
      s.molo = { by: s.bottle, at: null }
      s.bottle = undefined
      s.lastShot = s.idx
      return open(s, now, 'wurf')
    }
    if (s.settings.gun !== false && s.idx - (s.lastShot ?? -RELOAD) >= RELOAD) {
      const by = [...s.players].filter((p) => p.online && p.armed !== undefined).sort((a, b) => a.armed! - b.armed!)[0]
      if (by) {
        by.armed = undefined
        s.lastShot = s.idx
        s.gun = { by: by.id, at: null, amt: 0 }
        return go(s, 'aim', now)
      }
    }
    if (edge) invite(s)
  }
  nextRound(s, now, rng)
}
/** Wer in Runde `n` eine eigene Frage bekommt */
const solos = (s: State, n: number) => s.plan.filter((x) => x.n === n && x.kind === 'normal' && P(s, x.who[0])?.online).map((x) => x.who[0])
/** Passt das Extra vor Runde `n`? Sonst wartet es auf die nächste */
function fitsNow(s: State, k: ExtraKind, n: number): boolean {
  // Der Papagei platzt mitten in eine Wette (openBets), der Spatz nach einer falschen Antwort (dusty)
  if (k === 'papagei' || k === 'spatz') return false
  if (k === 'uhu') return solos(s, n).length >= 2
  // Der Käfig sperrt fürs Wetten in einer Runde reihum, und jemand muss noch unbescholten sein
  if (k === 'razzia') return s.plan.some((x) => x.n === n && isTurn(x.kind)) && here(s).some((i) => !s.jailed?.includes(i))
  if (k === 'hochzeit') return here(s).length > 2 && s.plan.some((x) => x.n === n && isTurn(x.kind))
  return true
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

// --- Superhelden-Duell ---
function crash(s: State, now: number) {
  s.kampf = { bets: {}, free: here(s).filter((i) => P(s, i).chips < TABLE_MIN), win: 0, out: {} }
  open(s, now, 'kampf')
}
/** Wer gewinnt, entscheidet allein der Zufall, und zwar erst nach dem letzten Schlag. Richtig verdoppelt den Einsatz. */
function knockout(s: State, now: number, rng: Rng) {
  const k = s.kampf!
  k.win = rng() < 0.5 ? 0 : 1
  for (const [id, x] of Object.entries(k.bets)) k.out[id] = x.on === k.win ? x.amt : k.free.includes(id) ? 0 : -x.amt
  settleOut(s, k.out)
  go(s, 'ko', now)
}
const settleOut = (s: State, out: Record<string, number>) => Object.entries(out).forEach(([id, x]) => { P(s, id).chips += x })

// --- Elster ---
/** Komplett zufällig, nur zu holen muss es etwas geben */
function sneak(s: State, now: number, rng: Rng) {
  const rich = here(s).filter((i) => P(s, i).chips >= 100), at = shuffle(rich.length ? rich : here(s), rng)[0]
  s.elster = { at, amt: bad(s, at, 'beute'), picks: {}, out: {} }
  open(s, now, 'elster')
}
/** Je mehr Verdächtige, desto mehr bringt der richtige Tipp */
export const tipPay = (s: State) => up(s, Math.min(500, 100 * (s.players.filter((p) => p.online).length - 1)))
function caught(s: State, now: number) {
  const e = s.elster!
  for (const [id, x] of Object.entries(e.picks)) e.out[id] = x === e.at ? tipPay(s) : -bad(s, id, 'elster')
  settleOut(s, e.out)
  P(s, e.at).chips -= e.amt
  go(s, 'ertappt', now)
}
/** Solange die Elster im Raum ist, sieht niemand, wie viele Chips jemand hat, auch nicht die eigenen */
export const hidden = (s: State) => s.phase === 'elster' || s.phase === 'raten' || (s.phase === 'karte' && !!s.elster)

// --- Uhu ---
/** Drei konkrete Visionen: leicht, mittel, schwer. Jeder sucht sich eine aus. */
function foresee(s: State, now: number, n: number, rng: Rng) {
  const own = shuffle(solos(s, n), rng), m = own.length, [a, b] = own
  const order = ranking(s).filter((p) => p.online).map((p) => p.id), climber = order[order.length > 2 && rng() < 0.5 ? 2 : 1], rich = shuffle(here(s), rng)[0]
  const o = (k: Omen['k'], lv: number, x: Partial<Omen> = {}): Omen => ({ k, a: '', b: '', x: 0, m, gain: up(s, GOOD.uhu[lv]), ...x })
  const pickOne = (l: Omen[]) => shuffle(l, rng)[0]
  const see = [
    pickOne([o('patzt', 0, { a }), o('patzt', 0, { a }), o('plus', 0, { a: rich, x: up(s, 200) })]),
    pickOne([o('beide', 1, { a, b }), ...(here(s).length > 2 ? [o('patzen', 1, { a, b })] : []), ...(m > 3 ? [o('mind', 1, { x: Math.ceil(m * 0.75) })] : [])]),
    pickOne([o('fuehrt', 2, { a: climber }), ...(m > 2 ? [o('alle', 2)] : [])]),
  ]
  // Wer eine Vision durch absichtlich falsches Antworten wahr machen könnte, darf sie nicht wählen
  const block: Record<string, number[]> = {}
  see.forEach((x, i) => {
    const no = x.k === 'patzt' ? [x.a] : x.k === 'patzen' ? [x.a, x.b] : x.k === 'fuehrt' ? order.slice(0, order.indexOf(x.a)) : []
    for (const id of no) (block[id] ??= []).push(i)
  })
  // Jedem muss etwas bleiben
  if (Object.values(block).some((l) => l.length > 2)) {
    see[1] = o('beide', 1, { a, b })
    for (const l of Object.values(block)) if (l.includes(1)) l.splice(l.indexOf(1), 1)
  }
  s.uhu = { see, n, open: true, block, picks: {}, base: Object.fromEntries(s.players.map((p) => [p.id, worth(p)])), got: {}, ok: [], out: {} }
  open(s, now, 'uhu')
}
export function omenText(s: State, o: Omen): string {
  const a = P(s, o.a)?.name, b = P(s, o.b)?.name
  return {
    patzt: `${a} beantwortet die eigene Frage falsch`, plus: `${a} gewinnt in dieser Runde mindestens ${o.x.toLocaleString('de-DE')} Chips`,
    beide: `${a} und ${b} beantworten beide ihre Frage richtig`, patzen: `${a} und ${b} verhauen beide ihre Frage`,
    mind: `Mindestens ${o.x} von ${o.m} beantworten ihre Frage richtig`, alle: `Alle ${o.m} beantworten ihre Frage richtig`, fuehrt: `${a} führt nach dieser Runde`,
  }[o.k]
}
function fulfil(s: State, now: number) {
  const u = s.uhu!, w = (id: string) => worth(P(s, id)), g = u.got, yes = Object.values(g).filter(Boolean).length, no = Object.values(g).length - yes
  // Ist jemand gegangen, bevor er dran war, bleibt die Vision offen und kostet nichts
  const both = (o: Omen, want: boolean) => (g[o.a] === !want || g[o.b] === !want ? false : g[o.a] === undefined || g[o.b] === undefined ? null : true)
  const least = (x: number, m: number) => (yes >= x ? true : m - no < x ? false : null)
  u.ok = u.see.map((o) => ({
    patzt: () => (g[o.a] === undefined ? null : !g[o.a]), plus: () => w(o.a) - (u.base[o.a] ?? w(o.a)) >= o.x,
    beide: () => both(o, true), patzen: () => both(o, false), mind: () => least(o.x, o.m), alle: () => least(o.m, o.m),
    fuehrt: () => ranking(s)[0].id === o.a,
  })[o.k]())
  u.open = true
  for (const [id, i] of Object.entries(u.picks)) u.out[id] = u.ok[i] === null ? 0 : u.ok[i] ? u.see[i].gain : -bad(s, id, 'uhu')
  settleOut(s, u.out)
  go(s, 'orakel', now)
}

// --- Razzia ---
/** Wer falsch liegt, ist verdächtig. Von denen sitzt der Langsamste, außer er saß heute schon. Wissen es alle, zieht die Polizei ab. */
export const suspects = (s: State) => here(s).filter((i) => !solves(s.razzia!.picks[i]?.text ?? '', full(QUESTIONS[s.razzia!.q])))
function arrest(s: State, now: number, rng: Rng) {
  const z = s.razzia!, late = (i: string) => z.picks[i]?.ms ?? 1e6
  z.loser = shuffle(suspects(s).filter((i) => !s.jailed?.includes(i)), rng).sort((a, b) => late(b) - late(a))[0] ?? null
  if (z.loser) {
    z.amt = bad(s, z.loser, 'razzia')
    P(s, z.loser).chips -= z.amt
    ;(s.jailed ??= []).push(z.loser)
    s.jail = { pid: z.loser, n: s.plan[s.idx + 1]?.n ?? s.settings.length }
  }
  go(s, 'kaefig', now)
}

// --- Testament ---
/** Richtige Antworten und gebrauchte Zeit */
export function knows(s: State, id: string) {
  const t = s.testament!, mine = Object.entries(t.picks[id] ?? {}).filter(([n, x]) => x.text === t.qs[Number(n)].a[0])
  return { n: mine.length, ms: mine.reduce((a, [, x]) => a + x.ms, 0) }
}
/** Wer am meisten weiß, erbt. Bei Gleichstand der Schnellste, und wenn keiner etwas weiß, niemand. */
function inherit(s: State, now: number) {
  const t = s.testament!, k = new Map(here(s).map((i) => [i, knows(s, i)]))
  t.heir = [...k].filter(([, x]) => x.n).sort(([, a], [, b]) => b.n - a.n || a.ms - b.ms)[0]?.[0] ?? null
  if (t.heir) P(s, t.heir).chips += t.amt = up(s, GOOD.erbe)
  go(s, 'erbt', now)
}

// --- Papagei ---
/** Sobald die Hälfte gesetzt hat, plaudert er einen Einsatz aus. Die übrigen bekommen noch genug Zeit, darauf zu reagieren. */
function squawk(s: State, now: number, rng: Rng) {
  const r = s.r!, all = online(s, bettors(s)), bets = all.filter((i) => r.bets[i] && !r.bets[i].pass), open = all.filter((i) => !r.bets[i])
  if (!s.papagei || s.papagei.at || !open.length || !bets.length || (all.length - open.length) * 2 < all.length) return
  s.papagei.at = shuffle(bets, rng)[0]
  s.slots = s.slots!.filter((x) => x.kind !== 'papagei')
  s.until = Math.max(s.until ?? now, now + 15000)
  s.total = Math.max(s.total, s.until - now)
}

// --- Schwarzmarkt ---
/** Der Kuckuck bietet jemandem einen Koffer an, der heute noch keinen hatte. Geld oder Bombe, genau 50 zu 50. */
function smuggle(s: State, now: number, rng: Rng) {
  const fresh = here(s).filter((i) => !s.dealt?.includes(i)), at = shuffle(fresh.length ? fresh : here(s), rng)[0]
  ;(s.dealt ??= []).push(at)
  s.koffer = { at, money: rng() < 0.5, win: Math.max(up(s, GOOD.koffer), neat(Math.max(0, P(s, at).chips) * 0.3)), lose: bad(s, at, 'koffer'), take: null }
  open(s, now, 'koffer')
}
function unlock(s: State, now: number, yes: boolean) {
  const k = s.koffer!
  k.take = yes
  if (yes) P(s, k.at).chips += k.money ? k.win : -k.lose
  go(s, 'auf', now)
}

// --- Hochzeit ---
function marry(s: State, now: number, n: number, rng: Rng) {
  const c = (i: string) => (s.wed ?? []).filter((x) => x === i).length
  const who = shuffle(here(s), rng).sort((a, b) => c(a) - c(b)).slice(0, 2) as [string, string]
  ;(s.wed ??= []).push(...who)
  s.ehe = { who, n, base: [worth(P(s, who[0])), worth(P(s, who[1]))], open: true, plus: [0, 0], amt: 0 }
  open(s, now, 'hochzeit')
}
/** Was beide in der Runde gewonnen oder verloren haben, wird geteilt */
function divorce(s: State, now: number) {
  const e = s.ehe!
  e.plus = e.who.map((i, k) => worth(P(s, i)) - e.base[k]) as [number, number]
  e.amt = r5((e.plus[0] - e.plus[1]) / 2)
  P(s, e.who[0]).chips -= e.amt
  P(s, e.who[1]).chips += e.amt
  e.open = true
  go(s, 'scheidung', now)
}

// --- Casino ---
/** Höchstens die Hälfte der Chips: Das Casino soll Spaß machen, aber nicht den Abend entscheiden. */
export const tableMax = (s: State, id: string) => Math.max(TABLE_MIN, r5(P(s, id).chips / 2))
export const tableMin = (s: State, id: string) => Math.max(TABLE_MIN, r5(P(s, id).chips * 0.1))
/** Auf eine einzelne Zahl: 2 Prozent der Chips, mindestens 20 */
export const numberMax = (s: State, id: string) => Math.max(NUMBER_MAX, r5(P(s, id).chips * 0.02))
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
  for (const id of here(s)) if (!totalOf(c.bets[id])) c.bets[id] = { [rng() < 0.5 ? 'red' : 'black']: tableMin(s, id) }
  c.n = Math.floor(rng() * 37)
  for (const [id, b] of Object.entries(c.bets)) c.out[id] = spinResult(b, c.n)
  go(s, 'kugel', now)
}
function deal(s: State, now: number) {
  const c = s.casino!
  for (const id of here(s)) if (!totalOf(c.bets[id])) c.bets[id] = { bj: tableMin(s, id) }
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
      if (!(amt > 0) || (s.phase === 'einsatz' ? f !== 'bj' : !Object.hasOwn(FIELDS, f)) || (/^n\d/.test(f) && amt > numberMax(s, pid))) return false
      bets[f] = amt
    }
    const sum = totalOf(bets)
    if (sum < tableMin(s, pid) || sum > tableMax(s, pid)) return false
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
  const past = (s.visits ??= []), max = s.settings.length <= 10 ? 1 : s.settings.length <= 20 ? 2 : 3
  // Nicht als letzte Runde und nie zwei Besuche dicht hintereinander
  if (s.idx >= s.plan.length - 1 || s.idx - (past.at(-1)?.at ?? -1) < VISIT_GAP || here(s).length < 2) return
  const can = (k: Kind) => !s.settings.off.includes(k) && (!s.cast || s.cast.includes(k as Guest)) && past.filter((x) => x.kind === k).length < max
  const times = (k: Kind) => past.filter((x) => x.kind === k).length
  const [top, second] = ranking(s).filter((p) => p.online)
  const owes = here(s).map((i) => P(s, i)).filter((p) => debt(p) > 0).sort((a, b) => debt(b) - debt(a))[0]
  const why: Partial<Record<Kind, boolean>> = {
    // Nie zweimal denselben jagen, sonst bekommt einer den ganzen Abend Prügel
    kopfgeld: !!second && !past.some((x) => x.kind === 'kopfgeld' && (x.who === top.id || s.idx + 1 - x.at < sheriffGap(s.players.length))) && worth(top) >= START_CHIPS * 1.5 && worth(top) >= worth(second) * LEAD,
    gericht: !!owes && !past.some((x) => x.kind === 'gericht' && x.who === owes.id),
    don: s.heat || (!times('don') && s.idx > s.plan.length * 0.6),
  }
  const kind = VISITS.filter((k) => why[k] && can(k)).sort((a, b) => times(a) - times(b))[0]
  if (!kind) return
  if (kind === 'don') s.heat = false
  const who = kind === 'don' ? [] : [kind === 'gericht' ? owes.id : top.id]
  past.push({ kind, at: s.idx + 1, who: who[0] })
  s.plan.splice(s.idx + 1, 0, { kind, mod: 'none', who, n: s.plan[s.idx].n })
}
function fire(s: State, now: number, at: string) {
  s.gun = { by: s.gun!.by, at, amt: bad(s, at, 'gun') }
  go(s, 'shot', now)
}

// --- Molotow ---
/**
 * Feste Regel (Tims Vorgabe): Wer seine Frage weiß, obwohl mindestens die Hälfte dagegen gewettet hat, bekommt einen Molotow.
 * Rund drei je Partie: höchstens vier, und dazwischen ist immer erst ein Stück der Partie Pause. Die Schrotflinte bleibt häufiger.
 */
const MOLO_MAX = 4, MOLO_PAUSE = 0.16
/** Mindestens die Hälfte hat gegen ihn gewettet, und er wusste es trotzdem: Dafür gibt es einen Molotow. */
function mixDrink(s: State, id: string) {
  const bets = bettors(s).map((i) => s.r!.bets[i]).filter((b) => b && !b.pass)
  if (s.settings.molo === false || s.bottle || s.flame || (s.burned?.length ?? 0) >= MOLO_MAX || s.idx - (s.brew ?? 0) < s.plan.length * MOLO_PAUSE) return
  if (bets.length && bets.filter((b) => b.side === 'no').length * 2 >= bets.length) { s.bottle = id; s.brew = s.idx }
}
/** Auf wen man werfen darf: Zweimal brennt keiner, solange noch jemand anderes da ist */
export function fuel(s: State): string[] {
  const all = here(s).filter((i) => i !== s.molo?.by), fresh = all.filter((i) => !s.burned?.includes(i))
  return fresh.length ? fresh : all
}
function ignite(s: State, now: number, at: string) {
  // Wer nie etwas weiß, verliert zusammen ein Viertel. Verteilt auf so viele Fragen, bis er selbst wieder dran war
  const max = bad(s, at, 'molo')
  s.molo!.at = at
  s.flame = { pid: at, amt: Math.max(10, r5(max / (s.players.length + 1))), max, lost: 0, idx: s.idx, out: false, saved: false }
  ;(s.burned ??= []).push(at)
  go(s, 'brand', now)
}
/** Nach jeder Frage verbrennen Chips, bis der Brennende etwas gewusst hat. Einmal je Zug, auch bei Doppelt oder nichts. */
function smoulder(s: State) {
  const f = s.flame, r = s.r
  if (!f || !r || f.out || f.idx === s.idx) return
  if (r.winner === f.pid || (r.who[0] === f.pid && (r.kind === 'blitz' ? r.points > 2 : r.kind === 'liste' && r.found.length > 2))) { f.out = f.saved = true; return }
  f.idx = s.idx
  if (!P(s, f.pid).online) return
  const amt = Math.min(f.amt, f.max - f.lost)
  f.lost += amt
  pay(s, f.pid, -amt, 'verbrannt', false)
  if (f.lost >= f.max) f.out = true
}

// --- Der Dümmste fliegt ---

/** Alle, die in dieser Runde antworten, der Reihe nach. */
export const dummTurn = (s: State) => s.r!.who[s.r!.turn % s.r!.who.length]

function afterJudge(s: State, now: number, rng: Rng) {
  const r = s.r!
  const id = dummTurn(s)
  const ok = !!r.ok[id]
  log(s, id, ok)
  if (!ok) r.wrong.push({ pid: id, q: asked(r).q, a: asked(r).a[0], said: r.typed[id] || '' })
  r.turn++
  r.overrides = []
  const n = r.who.length
  const passDone = r.turn % n === 0
  // War jeder einmal dran, wird abgestimmt; war alles richtig, geht es reihum weiter
  if (passDone && r.wrong.length) {
    const cand = [...new Set(r.wrong.map((w) => w.pid))]
    if (cand.length === 1) return loseLife(s, now, cand[0])
    r.votes = {}
    return go(s, 'vote', now)
  }
  // Notbremse: Nach sehr vielen fehlerfreien Runden fliegt eben keiner, Einsätze gehen zurück
  if (passDone && r.turn >= n * 8) {
    r.pays = []
    return go(s, 'payout', now)
  }
  askDumm(s, now, rng)
}
function askDumm(s: State, now: number, rng: Rng) {
  const r = s.r!
  r.q = pick(s, rng, LEVEL.dumm!, FITS.dumm)
  Object.assign(r, { typed: {}, ok: {} })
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
    Object.assign(r, { turn: 0, wrong: [], votes: {}, loser: null })
    return askDumm(s, now, rng)
  }
  r.pays = []
  for (const b of bettors(s)) {
    const bet = r.bets[b]
    if (bet && !bet.pass) settleBet(s, b, bet.on === id, r.quotes[bet.on].yes, `${P(s, bet.on).name} fliegt`, false)
  }
  // Der Rausgeflogene zahlt, die anderen teilen sich das Geld und bekommen eine Prämie
  const fine = bad(s, id, 'dumm'), rest = r.who.filter((i) => i !== id)
  pay(s, id, -fine, 'geflogen', false)
  for (const i of rest) pay(s, i, up(s, GOOD.stay) + r5(fine / rest.length), 'überlebt', true)
  // Bei nur einem Leben hätte das jeder, der übrig ist
  if (r.lives! > 1) for (const i of rest) if (!r.lifeLost.includes(i)) pay(s, i, up(s, GOOD.clean), 'kein Leben verloren', true)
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
export const ranking = (s: State) => [...s.players].sort((a, b) => (s.phase === 'final' ? Number(b.online) - Number(a.online) : 0) || (s.phase === 'final' ? b.chips - a.chips : worth(b) - worth(a)) || b.hits - a.hits)

/** Zeit abgelaufen oder „Weiter“ gedrückt. */
export function advance(s: State, now: number, rng: Rng) {
  switch (s.phase) {
    case 'runde': return showTitle(s, now)
    case 'wahl': return go(s, s.r!.doubling ? 'answer' : s.r!.mod === 'blind' ? 'quote' : 'stake', now)
    case 'halbzeit': return nextRound(s, now, rng)
    // Wer trödelt, schickt ihn automatisch zum Führenden
    case 'tresen': {
      const at = ranking(s).find((p) => barTargets(s).includes(p.id))
      if (at) return serve(s, now, at.id)
      // Alle anderen sind gerade weg: Er geht unverrichteter Dinge
      s.bar = undefined
      return nextRound(s, now, rng)
    }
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
    case 'title': return cardDue(s) ? showCard(s, now) : afterTitle(s, now, rng)
    case 'karte': return afterCard(s, now, rng)
    case 'stake':
      s.r!.selfStake ??= defaultStake(s, s.r!.who[0])
      return go(s, 'quote', now)
    case 'quote': return openBets(s, now, rng)
    case 'bet': return go(s, 'lift', now)
    case 'lift': return afterBet(s, now, rng)
    case 'answer': return afterAnswer(s, now, rng)
    case 'reveal': {
      const r = s.r!, id = r.who[0]
      if (r.kind !== 'kopfgeld' || r.ok[id]) return afterReveal(s, now, rng)
      // Erst knallt es, dann wird abgerechnet
      s.gun = { by: SHERIFF, at: id, amt: r.price }
      return go(s, 'shot', now, 9)
    }
    case 'dreck': return open(s, now, 'stoss')
    case 'stoss': return pounce(s, now)
    case 'schnapp': return dusted(s, now)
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
    // Wer trödelt, trifft irgendwen
    case 'wurf': {
      const at = shuffle(fuel(s), rng)[0]
      if (at) return ignite(s, now, at)
      s.molo = undefined
      return nextRound(s, now, rng)
    }
    case 'brand':
      s.molo = undefined
      return nextRound(s, now, rng)
    case 'loeschen':
      s.flame = undefined
      return nextRound(s, now, rng)
    case 'granate':
      return go(s, 'heiss', now, s.nade!.secs)
    case 'heiss': {
      // Wer hochgeht, zahlt, und die anderen teilen sich das Geld
      const g = s.nade!, rest = here(s).filter((i) => i !== g.at)
      g.amt = bad(s, g.at, 'nade')
      P(s, g.at).chips -= g.amt
      for (const i of rest) P(s, i).chips += r5(g.amt / rest.length)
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
    case 'say':
      s.r!.ok[dummTurn(s)] = solves(s.r!.typed[dummTurn(s)] ?? '', asked(s.r!))
      return go(s, 'judge', now)
    case 'weiter': return afterWeiter(s, now)
    case 'kampf': return go(s, 'hiebe', now)
    case 'hiebe': return knockout(s, now, rng)
    case 'elster': return go(s, 'raten', now)
    case 'raten': return caught(s, now)
    case 'uhu':
      s.uhu!.open = false
      return nextRound(s, now, rng)
    case 'razzia': return go(s, 'verhoer', now)
    case 'verhoer': return arrest(s, now, rng)
    // Wer sich nicht traut, lehnt ab
    case 'koffer': return unlock(s, now, false)
    case 'hochzeit':
      s.ehe!.open = false
      return nextRound(s, now, rng)
    case 'ko': case 'ertappt': case 'orakel': case 'kaefig': case 'auf': case 'scheidung':
      if (s.phase === 'orakel') s.uhu = undefined
      if (s.phase === 'scheidung') s.ehe = undefined
      s.kampf = s.elster = s.razzia = s.koffer = undefined
      return nextRound(s, now, rng)
    case 'testament': return go(s, 'erbe', now)
    case 'erbe': return go(s, 'siegel', now)
    case 'siegel': return ++s.testament!.no < s.testament!.qs.length ? go(s, 'erbe', now) : inherit(s, now)
    case 'erbt':
      s.testament = undefined
      return nextRound(s, now, rng)
    case 'judge': return afterJudge(s, now, rng)
    case 'vote': return afterVote(s, now, rng)
    case 'voted': return afterVoted(s, now, rng)
    case 'debts': return finish(s, now)
    case 'lie': return afterLie(s, now, rng)
    case 'bid': return afterBid(s, now, rng)
    case 'sold': return openBets(s, now, rng)
    case 'poll': return openBets(s, now, rng)
    case 'blitz': return go(s, 'reveal', now, 6)
    case 'liste': return go(s, 'reveal', now, 12)
    case 'emoji': return go(s, 'geloest', now, 6)
    case 'geloest': return afterEmoji(s, now, rng)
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
  const color = FIGS.find((c) => !table.some((p) => p.color === c))!
  ;(s.phase === 'lobby' ? s.players : (s.waiting ??= [])).push({ id, name, photo, color, online: true, chips: START_CHIPS, loans: [], lives: 0, bets: 0, hits: 0, answered: 0, right: 0 })
  return id
}

/** Eingabe eines Handys. Gibt true zurück, wenn sich etwas geändert hat. */
export function act(s: State, pid: string, m: Msg, now: number, rng: Rng): boolean {
  const r = s.r
  const me = s.players.find((p) => p.id === pid)
  if (me && m.t === 'look' && s.phase === 'lobby') {
    // direkt aus der Übersicht gewählt
    if (m.fig !== undefined) {
      if (!FIGS.includes(m.fig) || s.players.some((p) => p.color === m.fig)) return false
      me.color = m.fig
      return true
    }
    // nächste freie Figur
    for (let i = 1; i < FIGS.length; i++) {
      const c = FIGS[(FIGS.indexOf(me.color) + (m.dir === -1 ? -i : i) + FIGS.length) % FIGS.length]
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
      if (here(s).every((i) => s.read!.includes(i))) afterCard(s, now, rng)
      else hurry(s, now, here(s), (i) => s.read!.includes(i), 4)
      return true
    }
    if (m.t === 'bar') {
      if (s.phase !== 'tresen' || s.bar!.by !== pid || !barTargets(s).includes(m.pid)) return false
      serve(s, now, m.pid)
      return true
    }
    if (m.t === 'kampf') {
      const k = s.kampf, amt = Math.floor(Number(m.amt))
      if (s.phase !== 'kampf' || !k || k.bets[pid] || (m.on !== 0 && m.on !== 1)) return false
      if (k.free.includes(pid)) k.bets[pid] = { on: m.on, amt: TABLE_MIN }
      else if (amt >= TABLE_MIN && amt <= tableMax(s, pid)) k.bets[pid] = { on: m.on, amt }
      else return false
      // Der Auftritt durchs Fenster soll auch dann zu sehen sein, wenn alle sofort setzen
      if (here(s).every((i) => k.bets[i])) s.until = Math.min(s.until ?? now, Math.max(now + 2000, (s.until ?? now) - s.total + 7000))
      return true
    }
    if (m.t === 'dieb') {
      const e = s.elster
      if (s.phase !== 'raten' || !e || e.picks[pid] || !here(s).includes(m.pid)) return false
      e.picks[pid] = m.pid
      if (here(s).every((i) => e.picks[i])) advance(s, now, rng)
      return true
    }
    if (m.t === 'omen') {
      const u = s.uhu
      if (s.phase !== 'uhu' || !u || u.picks[pid] !== undefined || !u.see[m.n] || u.block[pid]?.includes(m.n)) return false
      u.picks[pid] = m.n
      if (here(s).every((i) => u.picks[i] !== undefined)) s.until = Math.min(s.until ?? now, now + 2500)
      return true
    }
    if (m.t === 'verhoer') {
      const z = s.razzia
      if (s.phase !== 'verhoer' || !z || z.picks[pid]) return false
      // Das Handy misst selbst, damit eine langsame Verbindung niemanden verhaftet
      z.picks[pid] = { text: String(m.text).slice(0, 80), ms: clamp(Math.round(Number(m.ms) || 0), 200, 30000) }
      if (here(s).every((i) => z.picks[i])) s.until = Math.min(s.until ?? now, now + 900)
      return true
    }
    if (m.t === 'erbe') {
      const t = s.testament
      if (s.phase !== 'erbe' || !t || m.n !== t.no || t.picks[pid]?.[t.no] || !options(t.qs[t.no])!.includes(m.text)) return false
      ;(t.picks[pid] ??= {})[t.no] = { text: m.text, ms: clamp(Math.round(Number(m.ms) || 0), 200, 30000) }
      if (here(s).every((i) => t.picks[i]?.[t.no])) s.until = Math.min(s.until ?? now, now + 700)
      return true
    }
    if (m.t === 'staub') {
      const z = s.spatz
      if (s.phase !== 'stoss' || !z || z.press[pid] !== undefined || !rivals(s).includes(pid)) return false
      z.press[pid] = clamp(Math.round(Number(m.ms) || 0), 80, 30000)
      // Kurz warten, ob jemand mit langsamerer Verbindung doch früher gedrückt hat
      s.until = Math.min(s.until ?? now, now + 500)
      return true
    }
    if (m.t === 'answer' && s.phase === 'schnapp') {
      const z = s.spatz!, text = String(m.text).trim().slice(0, 60)
      if (z.at !== pid || !text) return false
      z.text = text
      dusted(s, now)
      return true
    }
    if (m.t === 'koffer') {
      if (s.phase !== 'koffer' || s.koffer?.at !== pid) return false
      unlock(s, now, !!m.yes)
      return true
    }
    if (m.t === 'table' || m.t === 'hit' || m.t === 'stand') return play(s, pid, m, now, rng)
  }
  if (!me || !r || s.pausedLeft !== null) return false
  const q = asked(r)
  const doneBets = () => online(s, bettors(s)).every((i) => r.bets[i])
  const selfOpen = r.kind === 'normal' && r.selfStake === null && (s.phase === 'stake' || (s.phase === 'bet' && r.mod === 'blind'))
  switch (m.t) {
    case 'loan':
      if (me.chips >= loanLimit(s) || r.bets[pid] || r.bids[pid] !== undefined || !['lie', 'bid', 'poll', 'title', 'stake', 'quote', 'bet', 'answer', 'double'].includes(s.phase)) return false
      {
        const x = loanOffer(s, me, !!m.big)
        me.loans.push(x.back)
        me.chips += x.amt
      }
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
    case 'wurf':
      if (s.phase !== 'wurf' || s.molo?.by !== pid || !fuel(s).includes(m.pid)) return false
      ignite(s, now, m.pid)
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
      if (!r.doubling) r.quotes[pid] = quotesFor(s, pid, asked(r), r.mod)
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
      if (s.phase !== 'bid' || r.bids[pid] !== undefined || !(amt >= 0) || amt > Math.max(0, me.chips) || (r.kind === 'finale' && amt < finaleMin(me.chips))) return false
      r.bids[pid] = amt < 10 && r.kind !== 'finale' ? 0 : amt
      if (online(s, s.players.map((p) => p.id)).every((i) => r.bids[i] !== undefined)) advance(s, now, rng)
      else hurry(s, now, here(s), (i) => r.bids[i] !== undefined, 8)
      return true
    }
    case 'poll':
      if (s.phase !== 'poll' || r.polls[pid] || !s.players.some((p) => p.id === m.pid)) return false
      r.polls[pid] = m.pid
      if (online(s, s.players.map((p) => p.id)).every((i) => r.polls[i])) advance(s, now, rng)
      else hurry(s, now, here(s), (i) => !!r.polls[i], 8)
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
      if (s.phase === 'emoji') {
        // Beliebig viele Versuche: Falsch kostet nur Zeit
        const e = r.emo!, text = String(m.text).trim().slice(0, 60)
        if (!here(s).includes(pid) || e.hit.includes(pid) || !norm(text)) return false
        if (!solves(text, q)) { e.miss[pid] = text; return true }
        e.sum[pid] = (e.sum[pid] ?? 0) + up(s, emojiPay(e.hit.length))
        e.n[pid] = (e.n[pid] ?? 0) + 1
        e.hit.push(pid)
        delete e.miss[pid]
        if (here(s).every((i) => e.hit.includes(i))) advance(s, now, rng)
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
      if (s.phase === 'say') {
        const text = String(m.text).trim().slice(0, 60)
        if (dummTurn(s) !== pid || !text) return false
        r.typed[pid] = text
        advance(s, now, rng)
        return true
      }
      if (s.phase !== 'answer' || r.typed[pid] !== undefined) return false
      if (!answering(s).includes(pid)) return false
      r.typed[pid] = String(m.text).trim().slice(0, 60)
      if (online(s, answering(s)).every((i) => r.typed[i] !== undefined)) advance(s, now, rng)
      else hurry(s, now, online(s, answering(s)), (i) => r.typed[i] !== undefined, 10)
      return true
    }
    case 'buzz': {
      if (s.phase !== 'buzz' || r.locked.includes(pid)) return false
      if (!(r.kind === 'team' ? teamOf(r, pid) : r.who.includes(pid))) return false
      r.buzzed = pid
      go(s, 'answer', now, 15)
      return true
    }
    case 'weiter':
      if (s.phase !== 'weiter' || !climbing(r).includes(pid) || r.go![pid] !== undefined) return false
      r.go![pid] = !!m.yes
      if (online(s, climbing(r)).every((i) => r.go![i] !== undefined)) advance(s, now, rng)
      return true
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
      r.q = pick(s, rng, [Math.min(5, q.d + 1)], plain)
      Object.assign(r, { typed: {}, ok: {}, overrides: [], bets: {}, pays: [] })
      go(s, offer(s, rng) ? 'wahl' : 'answer', now)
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
      if (s.phase === 'judge') {
        // Beim Dümmsten kann man nur helfen: Das kostet die anderen ihre Wette, also mogelt hier keiner
        const id = dummTurn(s)
        if (pid === id || r.ok[id] || r.typed[id] === undefined || r.overrides.includes(pid)) return false
        r.overrides.push(pid)
        if (r.overrides.length * 2 > here(s).filter((i) => i !== id).length) flip(s, id, now)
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
  else if (s.phase === 'bet') {
    squawk(s, now, rng)
    hurry(s, now, online(s, bettors(s)), (i) => !!r.bets[i], 10)
  }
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
  if (s.phase === 'judge' && r?.kind === 'dumm' && id === dummTurn(s)) {
    r.ok[id] = !r.ok[id]
    r.overrides = []
    s.until = now + 3500
    return
  }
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
  gun: State['gun'] | null
  jail: string | null
  molo: { by: string; at: string | null; targets: string[] } | null
  flame: State['flame'] | null
  /** Alle Kontostände sind verdeckt */
  dark: boolean
  card: { id: CardId; read: boolean; n: number } | null
  nade: { at: string; next: string; amt: number; what: string; n: number; last: { by: string; text: string; ok: boolean; dup?: boolean } | null; voted: boolean } | null
  streak: number
  armed: boolean
  /** Siehe `up`: So viel mal größer sind die festen Beträge gerade */
  lvl: number
  /** Zwei Kreditangebote, sobald man zu wenig Chips hat */
  loan: { small: { amt: number; back: number }; big: { amt: number; back: number } } | null
  /** Kategorien, unter denen der Letzte wählen darf */
  choices: string[] | null
  bar: { by: string; at: string | null; amt: number; targets: string[] } | null
  casino: { game: Game; mine: Record<string, number> | null; ready: string[]; free: boolean; min: number; max: number; one: number; hand: number[] | null; bank: number[]; n: number; out: number | null } | null
  kampf: { mine: { on: 0 | 1; amt: number } | null; win: 0 | 1 | null; out: number | null; min: number; max: number; free: boolean } | null
  elster: { mine: string | null; at: string | null; amt: number; out: number | null; gain: number; picks: string[] } | null
  uhu: { see: { text: string; gain: number; no: boolean; ok: boolean | null }[]; mine: number | null; out: number | null; cost: number } | null
  razzia: { q: string | null; opts: string[]; mine: string | null; right: string | null; loser: string | null; amt: number } | null
  koffer: { at: string; win: number; lose: number; take: boolean | null; money: boolean | null } | null
  /** `q` erst, wenn der Lebenslauf weg ist, `right` erst nach der Antwort */
  testament: { no: number; q: string | null; opts: string[]; mine: string | null; right: string | null; heir: string | null; amt: number; hits: number } | null
  spatz: { amt: number; cost: number; at: string | null; can: boolean; pressed: boolean; opts: string[] | null; said: { pid: string; text: string }[]; win: string | null } | null
  /** Verheiratet: gilt die ganze Runde, `plus` und `amt` gibt es erst bei der Scheidung */
  ehe: { who: [string, string]; plus: [number, number]; amt: number } | null
  full: boolean
  phase: Phase
  left: number | null
  paused: boolean
  players: { id: string; name: string; color: number; photo: string; online: boolean; chips: number; lives: number; debt: number; loans: number }[]
  round: number
  rounds: number
  step: number
  r: null | {
    kind: Kind; mod: Mod; who: string[]; teams: Round['teams']; cat: string; d: number
    pic: string | null; steps: string[] | null; emo: null | { no: number; rank: number; miss: string | null; gain: number; q: string; a: string | null }
    q: string | null; solution: string | null; opts: string[] | null; tol: number | null
    quotes: Round['quotes']; targets: string[]; bettor: boolean
    myBet: Bet | null; mySelf: number | null; myTyped: string | null
    insider: null | { pid: string; bet: Bet | null }[]
    buzzed: string | null; locked: string[]; score: Round['score']
    ok: boolean | null; overrides: number; overrode: boolean
    turn: string | null; said: { text: string; ok: boolean } | null; wrong: Wrong[]; myVote: string | null; loser: string | null
    pays: Pay[]; don: { at: number; ok: boolean } | null; doubleWin: number; seq: number
    count: number; list: { id: string; text: string; mine: boolean }[]; lied: string | null; nope: boolean
    found: string[]; miss: string[]
    selfMin: number; up: string[]; stage: number; went: boolean | null; fell: boolean; left: number | null
    myBid: number | null; price: number; prize: number; points: number; last: Round['last']; polled: string | null
  }
}
export function viewFor(s: State, pid: string | null, now: number): View {
  const guest = s.phase === 'bank' ? s.guest! : null
  const self = s.players.find((p) => p.id === pid)
  // Während des Besuchs bleibt das Handy auf seiner Seite stehen, damit nichts Angetipptes verloren geht
  if (s.phase === 'bank' && s.hold) s = { ...s, phase: s.hold.phase }
  const r = s.r
  const q = r ? asked(r) : null
  const c = s.casino, dark = hidden(s)
  const open = s.phase === 'reveal' || s.phase === 'payout' || s.phase === 'judge'
  return {
    you: s.players.some((p) => p.id === pid) ? pid : null, waits: !!s.waiting?.some((p) => p.id === pid), guest, gun: s.gun ?? null, nade: s.nade ? { at: s.nade.at, next: nextHand(s), amt: s.nade.amt, what: bombOf(s).q, n: s.nade.used.length, last: s.nade.last, voted: !!pid && s.nade.votes.includes(pid) } : null, card: s.phase === 'karte' ? { id: cardOf(s), read: !!pid && !!s.read?.includes(pid), n: s.read?.length ?? 0 } : null, streak: self?.streak ?? 0, armed: self?.armed !== undefined, lvl: s.lvl ?? 1,
    loan: self && !dark && self.chips < loanLimit(s) ? { small: loanOffer(s, self, false), big: loanOffer(s, self, true) } : null,
    choices: s.phase === 'wahl' ? r!.choice!.map((i) => CATS[QUESTIONS[i].c]) : null,
    bar: s.bar && ['tresen', 'zeche'].includes(s.phase) ? { ...s.bar, targets: barTargets(s) } : null,
    casino: c && self ? {
      game: c.game, mine: c.bets[self.id] ?? null, ready: c.ready, free: c.free.includes(self.id), min: tableMin(s, self.id), max: tableMax(s, self.id), one: numberMax(s, self.id), hand: c.hands[self.id] ?? null,
      // Bis die Bank dran ist, liegt nur ihre erste Karte offen. Zahl und Ergebnis verrät zuerst der Fernseher.
      bank: s.phase === 'karten' ? c.bank.slice(0, 1) : s.phase === 'kasse' ? c.bank : [], n: s.phase === 'kasse' ? c.n : -1, out: s.phase === 'kasse' ? (c.out[self.id] ?? null) : null,
    } : null,
    jail: s.jail?.pid ?? null, molo: s.molo && s.phase !== 'karte' ? { ...s.molo, targets: fuel(s) } : null, flame: s.flame ?? null, dark,
    kampf: s.kampf && s.phase !== 'karte' ? { mine: pid ? (s.kampf.bets[pid] ?? null) : null, win: s.phase === 'ko' ? s.kampf.win : null, out: s.phase === 'ko' && pid ? (s.kampf.out[pid] ?? null) : null, min: TABLE_MIN, max: self ? tableMax(s, self.id) : 0, free: !!pid && s.kampf.free.includes(pid) } : null,
    elster: s.elster && s.phase !== 'karte' ? { mine: pid ? (s.elster.picks[pid] ?? null) : null, at: s.phase === 'ertappt' ? s.elster.at : null, amt: s.phase === 'ertappt' ? s.elster.amt : 0, out: s.phase === 'ertappt' && pid ? (s.elster.out[pid] ?? null) : null, gain: tipPay(s), picks: here(s) } : null,
    uhu: s.uhu?.open && s.phase !== 'karte' ? { see: s.uhu.see.map((o, i) => ({ text: omenText(s, o), gain: o.gain, no: !!pid && !!s.uhu!.block[pid]?.includes(i), ok: s.phase === 'orakel' ? s.uhu!.ok[i] : null })), mine: pid ? (s.uhu.picks[pid] ?? null) : null, out: s.phase === 'orakel' && pid ? (s.uhu.out[pid] ?? null) : null, cost: self ? bad(s, self.id, 'uhu') : 0 } : null,
    razzia: s.razzia && s.phase !== 'karte' ? { q: s.phase === 'razzia' ? null : full(QUESTIONS[s.razzia.q]).q, opts: s.phase === 'razzia' ? [] : options(full(QUESTIONS[s.razzia.q]))!, mine: pid ? (s.razzia.picks[pid]?.text ?? null) : null, right: s.phase === 'kaefig' ? solution(full(QUESTIONS[s.razzia.q])) : null, loser: s.razzia.loser, amt: s.razzia.amt } : null,
    koffer: s.koffer && s.phase !== 'karte' ? { ...s.koffer, money: s.phase === 'auf' ? s.koffer.money : null } : null,
    testament: s.testament && s.phase !== 'karte' ? { no: s.testament.no, ...(s.phase === 'erbe' || s.phase === 'siegel' ? { q: s.testament.qs[s.testament.no].q, opts: options(s.testament.qs[s.testament.no])! } : { q: null, opts: [] }), mine: pid ? (s.testament.picks[pid]?.[s.testament.no]?.text ?? null) : null, right: s.phase === 'siegel' ? s.testament.qs[s.testament.no].a[0] : null, heir: s.testament.heir, amt: s.testament.amt, hits: pid && s.phase === 'erbt' ? knows(s, pid).n : 0 } : null,
    spatz: s.spatz && r && s.phase !== 'karte' ? { amt: s.spatz.amt, cost: self ? bad(s, self.id, 'spatz') : 0, at: s.spatz.at, can: !!pid && rivals(s).includes(pid), pressed: !!pid && s.spatz.press[pid] !== undefined, opts: leftOver(s), said: s.spatz.said, win: s.phase === 'reveal' ? s.spatz.win : null } : null,
    ehe: s.ehe && !(s.phase === 'karte' && s.ehe.open) ? { who: s.ehe.who, plus: s.ehe.plus, amt: s.ehe.amt } : null,
    full: s.players.length >= MAX_PLAYERS, phase: s.phase,
    left: s.pausedLeft ?? (s.until === null ? null : Math.max(0, s.until - now)),
    paused: s.pausedLeft !== null,
    players: s.players.map((p) => ({ id: p.id, name: p.name, color: p.color, photo: '', online: p.online, chips: dark ? 0 : p.chips, lives: p.lives, debt: debt(p), loans: p.loans.length })),
    round: turnOf(s).n, rounds: s.settings.length, step: s.idx,
    r: !r || !q ? null : {
      kind: r.kind, mod: r.mod, who: r.who, teams: r.teams,
      cat: r.li >= 0 ? CATS[LISTS[r.li].c] : r.ask ? 'Wer von uns?' : CATS[q.c], d: r.li >= 0 ? LISTS[r.li].d : q.d,
      pic: questionVisible(s) ? (q.pic ?? null) : null, steps: questionVisible(s) ? (q.steps ?? null) : null,
      emo: r.emo && (s.phase === 'emoji' || s.phase === 'geloest') ? { no: r.count, rank: pid ? r.emo.hit.indexOf(pid) : -1, miss: pid ? (r.emo.miss[pid] ?? null) : null, gain: pid && r.emo.hit.includes(pid) ? up(s, emojiPay(r.emo.hit.indexOf(pid))) : 0, q: q.q, a: s.phase === 'geloest' ? q.a[0] : null } : null,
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
      said: r.kind === 'dumm' && s.phase === 'judge' ? { text: r.typed[dummTurn(s)] ?? '', ok: r.ok[dummTurn(s)] } : null,
      selfMin: pid && r.who[0] === pid && self ? defaultStake(s, pid) : 0, up: r.kind === 'finale' ? climbing(r) : [], stage: r.count,
      went: pid ? (r.go?.[pid] ?? null) : null, fell: !!pid && !!r.fallen?.includes(pid), left: pid ? (r.out?.[pid] ?? null) : null,
      wrong: s.phase === 'vote' ? r.wrong : [], myVote: pid ? (r.votes[pid] ?? null) : null, loser: r.loser,
      pays: s.phase === 'payout' ? r.pays : [],
      don: s.phase === 'reveal' && r.kind === 'don' && pid && r.who.includes(pid) ? { at: donAt(r.who.indexOf(pid)), ok: r.ok[pid] } : null,
      doubleWin: r.pays.find((p) => p.text === 'auf sich selbst')?.delta ?? 0, seq: s.seq,
      count: r.count, list: r.list.map((x) => ({ id: x.id, text: x.text, mine: !!pid && x.by.includes(pid) })),
      lied: pid ? (r.lies[pid] ?? null) : null, nope: !!pid && r.nope.includes(pid),
      found: r.found, miss: r.miss,
      myBid: pid ? (r.bids[pid] ?? null) : null, price: s.phase === 'bid' ? 0 : r.price, prize: up(s, PRIZE[q.d]),
      points: r.points, last: r.last, polled: pid ? (r.polls[pid] ?? null) : null,
    },
  }
}
