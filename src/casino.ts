/** Casino-Runden: reine Regeln für Roulette und Blackjack, gerechnet wird in engine.ts. */
export type Game = 'roulette' | 'blackjack'
/** Reihenfolge im Kessel (europäisch, eine Null) */
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])
export const colorOf = (n: number): 'red' | 'black' | 'green' => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black')
/** Auf eine einzelne Zahl höchstens so viel, sonst entscheidet eine Kugel den ganzen Abend */
export const NUMBER_MAX = 20
/** So viel muss jeder mindestens setzen. Wer weniger hat, spielt auf Kosten des Hauses. */
export const TABLE_MIN = 50
/** Felder auf dem Tischplan: n0 bis n36, dazu die Außenfelder. `pays` ist der Gewinn je gesetztem Chip. */
export const FIELDS: Record<string, { text: string; pays: number; hit: (n: number) => boolean }> = {
  ...Object.fromEntries(WHEEL.map((n) => ['n' + n, { text: String(n), pays: 35, hit: (x: number) => x === n }])),
  red: { text: 'Rot', pays: 1, hit: (n) => colorOf(n) === 'red' },
  black: { text: 'Schwarz', pays: 1, hit: (n) => colorOf(n) === 'black' },
  even: { text: 'Gerade', pays: 1, hit: (n) => n > 0 && n % 2 === 0 },
  odd: { text: 'Ungerade', pays: 1, hit: (n) => n % 2 === 1 },
  low: { text: '1 bis 18', pays: 1, hit: (n) => n > 0 && n < 19 },
  high: { text: '19 bis 36', pays: 1, hit: (n) => n > 18 },
  d1: { text: '1. Dutzend', pays: 2, hit: (n) => n > 0 && n < 13 },
  d2: { text: '2. Dutzend', pays: 2, hit: (n) => n > 12 && n < 25 },
  d3: { text: '3. Dutzend', pays: 2, hit: (n) => n > 24 },
}
/** Gewinn oder Verlust aller Einsätze zusammen */
export const spinResult = (bets: Record<string, number>, n: number) => Object.entries(bets).reduce((a, [f, amt]) => a + (FIELDS[f].hit(n) ? amt * FIELDS[f].pays : -amt), 0)

/** Karte als Zahl: Farbe = floor(c / 13), Wert = c % 13 (0 = Ass, 12 = König) */
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K']
export const SUITS = ['♠', '♥', '♦', '♣']
export const cardText = (c: number) => SUITS[Math.floor(c / 13) % 4] + RANKS[c % 13]
export function handValue(h: number[]): number {
  let v = 0, aces = 0
  for (const c of h) { const r = c % 13; v += r === 0 ? 11 : Math.min(10, r + 1); if (!r) aces++ }
  while (v > 21 && aces--) v -= 10
  return v
}
export const isBlackjack = (h: number[]) => h.length === 2 && handValue(h) === 21
/** Was eine Hand gegen die Bank einbringt, je gesetztem Chip */
export function beat(hand: number[], bank: number[]): number {
  const a = handValue(hand), b = handValue(bank)
  if (a > 21) return -1
  if (isBlackjack(hand)) return isBlackjack(bank) ? 0 : 1.5
  if (isBlackjack(bank)) return -1
  return b > 21 || a > b ? 1 : a === b ? 0 : -1
}
