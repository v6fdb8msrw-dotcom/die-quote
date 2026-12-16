import { check } from '../text'
import type { Question } from '../questions'

/**
 * Fragenblöcke im Kurzformat:
 *   @kategorie|Schwierigkeit|Frage mit {}     danach je Zeile  Stichwort=Antwort;Variante
 *   #kategorie                                danach normale Zeilen wie in `questions.ts`
 * Tabellen: Die falschen Auswahlantworten sind Antworten aus den Nachbarzeilen. Ähnliches also nebeneinander schreiben.
 * „2!“ heißt: Schwierigkeit 2, aber immer mit sichtbarer Auswahl (wenn man die Antwort kaum wortgleich tippen kann).
 * Schwierigkeit 1 und 2 werden frei beantwortet (Auswahl nur in „60 Sekunden“), 3 immer mit A bis D.
 */
export function read(block: string, line: (c: string, x: string) => Question): Question[] {
  const out: Question[] = []
  for (const part of block.split(/\n(?=[@#])/)) {
    const [head, ...rows] = part.trim().split('\n')
    if (!head) continue
    if (head[0] === '#') { out.push(...rows.map((x) => line(head.slice(1), x))); continue }
    const [c, d, text] = head.slice(1).split('|')
    const all = rows.map((x) => { const i = x.indexOf('='); return { k: x.slice(0, i), a: x.slice(i + 1).split(';') } })
    all.forEach((x, i) => {
      const alt: string[] = []
      for (let n = 1; n < all.length * 2 && alt.length < 3; n++) {
        const y = all[i + (n % 2 ? (n + 1) / 2 : -n / 2)]?.a[0]
        if (y && !check(y, x.a) && !check(x.a[0], [y]) && !alt.some((z) => check(y, [z]))) alt.push(y)
      }
      const q: Question = { c, d: Number(d[0]), q: text.replace('{}', x.k), a: x.a }
      if (alt.length === 3) q[d === '3' || d[1] === '!' ? 'opts' : 'alt'] = alt
      out.push(q)
    })
  }
  return out
}
