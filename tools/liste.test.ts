/** Schreibt alle Fragen nach /tmp/liste.txt (Kategorie|Schwierigkeit, x = mit Auswahl|Frage|Antwort) zum Durchlesen */
import { writeFileSync } from 'fs'
import { expect, it } from 'vitest'
import { HARD } from '../src/fragen/schwer'
import { QUESTIONS } from '../src/questions'
it('Liste', () => { writeFileSync('/tmp/liste.txt', QUESTIONS.map((q) => `${q.c}|${q.d}${q.opts ? 'x' : q.tol !== undefined ? '~' : ''}|${q.q}|${q.a[0]}`).sort().join('\n')) })
it('schwer.ts trifft echte Fragen', () => {
  expect(Object.keys(HARD).filter((t) => !QUESTIONS.some((q) => q.q === t && (q.opts || q.alt)))).toEqual([])
})
