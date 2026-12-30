/** Fragenkatalog prüfen: npx vitest run --config tools/fragen.config.ts */
import { writeFileSync } from 'fs'
import { it } from 'vitest'
import { norm, solves } from '../src/engine'
import { options, QUESTIONS, quick, CATS } from '../src/questions'
it('Katalog', () => {
  const bad: string[] = [], seen = new Map<string, number>()
  const stop = new Set('welche welcher welches welchem wie heisst heissen ist sind war der die das dem den des ein eine einen von in im am an auf aus und wer was wofuer steht die fuer mit zu hat haben wird man es land stadt kommt'.split(' '))
  const words = QUESTIONS.map((q) => new Set(q.q.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !stop.has(w))))
  QUESTIONS.forEach((q, i) => {
    const e = (m: string) => bad.push(`${m}: [${q.c}] ${q.q} → ${q.a[0]}`)
    const k = (q.pic && q.pic + q.c) ?? (norm(q.q) + (q.steps ?? '') + (q.c === 'emoji' ? q.q : '')) + ''; if (seen.has(k)) e('DOPPELT'); seen.set(k, i)
    if (!CATS[q.c] || ![1, 2, 3, 4, 5].includes(q.d) || !q.a[0]) e('KAPUTT')
    if (!q.opts && !q.alt && q.tol === undefined && !q.pic && !q.steps && q.c !== 'emoji' && q.d > 3) e('OHNE AUSWAHL')
    for (const a of q.opts ? [q.a[0]] : q.a) if (!solves(a, q)) e('ANTWORT UNGÜLTIG ' + a)
    for (const o of q.opts ?? q.alt ?? []) if (solves(o, q)) e('FALSCHE GILT ' + o)
    const z = options(quick(q)); if (z && q.c !== 'stimmts' && new Set(z).size !== 4) e('AUSWAHL ' + z)
    const w = [...words[i]].find((x) => x.length > 4 && norm(q.a[0]) === x); if (w && !q.opts) e('VERRÄT SICH')
  })
  const by = new Map<string, number[]>()
  QUESTIONS.forEach((q, i) => { if (q.pic || q.steps) return; const k = norm(q.a[0]); by.set(k, [...(by.get(k) ?? []), i]) })
  for (const [k, l] of by) if (!/^\d{1,2}$/.test(k)) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
    const A = words[l[a]], B = words[l[b]], n = [...A].filter((w) => B.has(w)).length, m = Math.min(A.size, B.size)
    if (m && n / m >= 0.6 && QUESTIONS[l[a]].tol === undefined) bad.push(`ÄHNLICH: ${l[a]} „${QUESTIONS[l[a]].q}“ ~ ${l[b]} „${QUESTIONS[l[b]].q}“ → ${QUESTIONS[l[a]].a[0]}`)
  }
  const n: any = {}; QUESTIONS.forEach((q) => (n[q.c] ??= [0, 0, 0, 0, 0, 0], n[q.c][0]++, n[q.c][q.d]++))
  console.log('Stufen', [1, 2, 3, 4, 5].map((d) => QUESTIONS.filter((q) => q.d === d && q.c !== 'falle').length).join(' '))
  writeFileSync('/tmp/fragen.txt', bad.join('\n') + `\n${QUESTIONS.length} ${JSON.stringify(n)}\n`)
})
