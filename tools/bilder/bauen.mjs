/** Baut src/fragen/bilder.ts aus den Listen in diesem Ordner: *.txt mit `Kategorie|Stufe|Frage|Lösung;Varianten|Bild`, stationen.txt mit Stationen statt Bild */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const dir = new URL('.', import.meta.url).pathname
const read = (f) => existsSync(dir + f) ? readFileSync(dir + f, 'utf8').trim().split('\n').map((l) => l.split('|')) : []
const pics = ['karten.txt', 'verkehr.txt', 'fotos.txt'].flatMap(read), steps = read('stationen.txt')
for (const p of pics) if (!existsSync(`${dir}../../public/bild/${p[4]}.webp`)) throw new Error('Bild fehlt: ' + p.join('|'))
const js = (l, key) => `  [${JSON.stringify(l[0])}, ${l[1]}, ${JSON.stringify(l[2])}, ${JSON.stringify(l[3])}, ${JSON.stringify(l[4])}],`
writeFileSync(dir + '../../src/fragen/bilder.ts', `/** Erzeugt von tools/bilder/bauen.mjs, nicht von Hand ändern */
import type { Question } from '../questions'
type Row = [string, number, string, string, string]
const P: Row[] = [
${pics.map(js).join('\n')}
]
const S: Row[] = [
${steps.map(js).join('\n')}
]
const base = ([c, d, q, a]: Row): Question => ({ c, d, q, a: a.split(';') })
export const PICS: Question[] = P.map((r) => ({ ...base(r), pic: r[4] }))
export const STEPS_Q: Question[] = S.map((r) => ({ ...base(r), steps: r[4].split(';') }))
`)
console.log(pics.length, 'Bilder,', steps.length, 'Stationen')
