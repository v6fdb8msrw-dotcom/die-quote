import { createRequire } from 'module'
import { writeFileSync } from 'fs'
// Playwright wird aus dem Sound-Clash-Projekt mitbenutzt
const { chromium } = createRequire(process.env.HOME + '/sound-clash/')('@playwright/test')
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] })
const p = await b.newPage()
await p.goto('http://localhost:5185/?join=XXXX&net=local')
// Erst alle zeichnen, dann speichern: Neue Bilder lassen den Dev-Server die Seite neu laden
const done = []
const only = process.argv.slice(2).map(Number)
for (const i of only.length ? only : Array.from({ length: 42 }, (_, i) => i)) {
  const url = await p.evaluate(async (k) => (await import('/tools/portraits.ts')).portrait(k), i)
  done.push([i, Buffer.from(url.split(',')[1], 'base64')])
}
await b.close()
for (const [i, data] of done) writeFileSync(new URL(`../src/birds/${i}.webp`, import.meta.url), data)
