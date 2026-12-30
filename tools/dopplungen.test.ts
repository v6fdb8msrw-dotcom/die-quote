/** Findet Fragen, die dasselbe fragen wie eine frühere, und schreibt die Zeilen nach /tmp/dopplungen.json */
import { readFileSync, writeFileSync } from 'fs'
import { it } from 'vitest'
import { check, norm } from '../src/text'
import { QUESTIONS } from '../src/questions'
const files = 'autos erde essen falle film leben mix musik neu neu2 netz sport sprache wissen'.split(' ')
const stop = new Set('welche welcher welches welchem welchen wie heisst heissen heissen nennt man ist sind war wurde der die das dem den des ein eine einen einem einer von vom im ins am an auf aus und oder wer was wofuer steht fuer mit zum zur hat haben wird man sich beim bei als nach viele gibt sagt ungefaehr normalerweise normales normaler song band deutschen deutsche deutschland land stadt kommt kam liegt film serie wo durch ueber'.split(' '))
const W = (t: string) => [...new Set(t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !stop.has(w)))]
it('dopplungen', () => {
  const src: { f: string; l: string; k?: string; t?: string }[] = []
  for (const f of files) {
    let t = '', tab = false
    for (const l of readFileSync('src/fragen/' + f + '.ts', 'utf8').match(/export default `([\s\S]*)`/)![1].trim().split('\n')) {
      if (l[0] === '@') { t = l; tab = true } else if (l[0] === '#') tab = false
      else src.push(tab ? { f, l, k: l.split('=')[0], t } : { f, l })
    }
  }
  const off = QUESTIONS.length - src.length
  const ws = QUESTIONS.map((q) => W(q.q)), out: any[] = [], gone = new Set<number>()
  const nq = QUESTIONS.map((q) => (q.c === 'emoji' ? q.q : norm(q.q)))
  const over = (i: number, j: number) => { const n = ws[j].filter((w) => ws[i].includes(w)).length, m = Math.min(ws[j].length, ws[i].length); return m > 0 && n / m >= 0.75 && n >= Math.min(2, m) }
  for (let j = 0; j < QUESTIONS.length; j++) {
    const s = src[j - off], b = QUESTIONS[j]
    if (b.c === 'falle' || b.c === 'stimmts') continue
    const k = s?.k ? W(s.k) : null
    for (let i = 0; i < j; i++) {
      const a = QUESTIONS[i], z = src[i - off]
      if (gone.has(i) || (s?.t && z?.t === s.t) || a.c === 'falle' || a.c === 'stimmts') continue
      if (a.c === 'emoji' || b.c === 'emoji') { if (a.c !== b.c || norm(a.a[0]) !== norm(b.a[0])) continue }
      const hit = k ? k.length > 0 && k.every((w) => ws[i].includes(w)) : over(i, j)
      const same = a.c === 'emoji' || nq[i] === nq[j] || (hit && a.a.some((x) => check(x, b.a)))
      //a.a.some((x) => check(x, b.a)) && (k ? k.length > 0 && k.every((w) => ws[i].includes(w)) : (() => { const n = ws[j].filter((w) => ws[i].includes(w)).length, m = Math.min(ws[j].length, ws[i].length); return m > 0 && n / m >= 0.75 && n >= Math.min(2, m) })()))
      if (same) { out.push({ j, f: s?.f, l: s?.l, t: s?.t, alt: a.q, neu: b.q, a: b.a[0] }); gone.add(j); break }
    }
  }
  writeFileSync('/tmp/dopplungen.json', JSON.stringify(out))
}, 300000)
