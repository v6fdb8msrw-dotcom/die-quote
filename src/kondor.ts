import type { Question } from './questions'

/** Was der alte Kondor hinterlässt: ein erfundener Lebenslauf, jedes Mal neu gewürfelt. „{x}“ ist die Stelle, nach der gefragt wird. */
const LIFE: { s: string; q: string; x: string[] }[] = [
  { s: 'Geboren wurde er in {x}.', q: 'Wo wurde der Baron geboren?', x: ['Wanne-Eickel', 'Castrop-Rauxel', 'Buxtehude', 'Bad Salzuflen', 'Pinneberg', 'Delmenhorst', 'Itzehoe'] },
  { s: 'Reich wurde er mit {x}.', q: 'Womit wurde der Baron reich?', x: ['Klopapier', 'Gartenzwergen', 'Gebisskleber', 'Dosenravioli', 'Kaugummiautomaten', 'Fußpilzcreme', 'Bierdeckeln'] },
  { s: 'Verheiratet war er {x}.', q: 'Wie oft war der Baron verheiratet?', x: ['zweimal', 'dreimal', 'viermal', 'fünfmal', 'sechsmal', 'siebenmal'] },
  { s: 'Seine Katze hieß {x}.', q: 'Wie hieß die Katze des Barons?', x: ['Herr Müller', 'Schnitzel', 'Waltraud', 'Gulasch', 'Detlef', 'Brathering', 'Kanzler'] },
  { s: 'Am liebsten aß er {x}.', q: 'Was aß der Baron am liebsten?', x: ['Leberwurst mit Honig', 'kalte Pizza', 'Rollmops', 'Schnitzel ohne Panade', 'Pommes mit Senf', 'Wackelpudding', 'Toast Hawaii'] },
  { s: 'Zur Arbeit fuhr er mit {x}.', q: 'Womit fuhr der Baron zur Arbeit?', x: ['dem Trecker', 'dem Aufsitzmäher', 'der Rikscha', 'dem Tretboot', 'dem Einrad', 'dem Leichenwagen', 'dem Gabelstapler'] },
  { s: 'Angst hatte er nur vor {x}.', q: 'Wovor hatte der Baron Angst?', x: ['Zahnärzten', 'Clowns', 'Rolltreppen', 'seiner Schwiegermutter', 'Luftballons', 'dem Finanzamt', 'Gartenschläuchen'] },
  { s: 'Alt wurde er {x} Jahre.', q: 'Wie viele Jahre alt wurde der Baron?', x: ['87', '89', '91', '93', '96', '98', '101'] },
  { s: 'Sein ganzer Stolz war {x}.', q: 'Was war der ganze Stolz des Barons?', x: ['sein Toupet', 'sein Goldzahn', 'seine Zahnbürstensammlung', 'sein Minigolfpokal', 'sein Whirlpool', 'seine Modelleisenbahn', 'sein Bierbauch'] },
  { s: 'Jeden Sonntag ging er {x}.', q: 'Wohin ging der Baron jeden Sonntag?', x: ['zum Angeln', 'ins Casino', 'zum Wrestling', 'auf den Flohmarkt', 'zum Tanztee', 'ins Solarium', 'zum Pferderennen'] },
  { s: 'Erwischt hat es ihn {x}.', q: 'Wo hat es den Baron erwischt?', x: ['beim Minigolf', 'in der Sauna', 'beim Kegeln', 'auf der Rolltreppe', 'beim Bingo', 'im Stau auf der A7', 'in der Umkleide'] },
  { s: 'Seine letzten Worte waren: „{x}“', q: 'Was waren die letzten Worte des Barons?', x: ['Halt mal kurz', 'Was macht der Knopf hier?', 'Ich kann das', 'Noch ein Bier', 'All-in!', 'Wo ist mein Gebiss?', 'Das hält schon'] },
]
export const LINES = 6
export const ASKED = 3
/** Sechs Sätze zum Merken, drei Fragen dazu. `mix` mischt eine Liste. */
export function will(mix: <T>(a: T[]) => T[]): { lines: string[]; qs: Question[] } {
  const life = mix(LIFE.map((_, i) => i)).slice(0, LINES).sort((a, b) => a - b).map((i) => ({ ...LIFE[i], x: mix(LIFE[i].x) }))
  return {
    lines: life.map((l) => l.s.replace('{x}', l.x[0])),
    qs: mix(life).slice(0, ASKED).map((l) => ({ q: l.q, a: [l.x[0]], opts: l.x.slice(1, 4), c: 'geschichte', d: 1 }) as Question),
  }
}
