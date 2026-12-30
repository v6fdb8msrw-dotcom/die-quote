/** Wandelt die ausgewählten Fotos in webp um und schreibt fotos.txt und public/bild/quellen.html. Aufruf: node fotos.mjs auswahl.json ordnerMitRohbildern */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import sharp from 'sharp'
const [, , sel, raw] = process.argv, dir = new URL('.', import.meta.url).pathname, out = dir + '../../public/bild/'
const items = JSON.parse(readFileSync(sel, 'utf8')), rows = [], src = [], esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;')
for (const x of items) {
  if (!existsSync(`${raw}/${x.roh}`)) continue
  try { await sharp(`${raw}/${x.roh}`).resize(720, 540, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).webp({ quality: 74 }).toFile(`${out}${x.id}.webp`) } catch (e) { console.log('kaputt', x.a[0], e.message); continue }
  rows.push([x.c, x.d, x.q, x.a.join(';'), x.id].join('|'))
  src.push(`<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(x.file)}">${esc(x.file.replace(/_/g, ' '))}</a>: ${esc(x.by || 'unbekannt')}, ${esc(x.lic || 'siehe Bildseite')}</li>`)
}
writeFileSync(dir + 'fotos.txt', rows.join('\n') + '\n')
writeFileSync(out + 'quellen.html', `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bildquellen – Die Quote</title><style>body{font:15px/1.5 system-ui;max-width:900px;margin:30px auto;padding:0 16px;background:#1a100a;color:#eadfc8}a{color:#f0c674}</style><h1>Bildquellen</h1><p>Alle Fotos stammen von Wikimedia Commons und wurden verkleinert. Länderkarten: Natural Earth. Flaggen: flag-icons (MIT).</p><p><b>Achtung, hier stehen Lösungen!</b></p><details><summary>Quellen anzeigen</summary><ul>${src.sort().join('')}</ul></details></html>`)
console.log(rows.length, 'Fotos')
