import { createRequire } from 'module'
// Hintergrundbild fürs Handy: der leere Pub im Hochformat. Aufruf bei laufendem Dev-Server.
const { chromium } = createRequire(process.env.HOME + '/sound-clash/')('@playwright/test')
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] })
const p = await b.newPage({ viewport: { width: 800, height: 1300 } })
await p.goto('http://localhost:5185/?net=local')
await p.waitForTimeout(2500)
await p.addStyleTag({ content: '.hello,.hud,.tv header,.vignette{display:none!important}.world{filter:blur(2.5px)}' })
await p.waitForTimeout(400)
await p.screenshot({ path: new URL('../src/birds/pub.jpg', import.meta.url).pathname, type: 'jpeg', quality: 72 })
await b.close()
