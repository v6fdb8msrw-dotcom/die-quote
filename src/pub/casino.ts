import * as T from 'three'
import { colorOf, FIELDS, RANKS, SUITS, WHEEL } from '../casino'
import { ball, box, canvasTex, cyl, Kit, lathe, std, wood } from './kit'
import { TOP_Y } from './room'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const COL = { red: '#970a12', black: '#17161a', green: '#12703f' }
/** Sekunden, bis die Kugel liegt. Die Anzeige am Fernseher wartet genauso lange. */
export const ROLL = 6.4

// ---------- Tischplan ----------
const U = 0.094, COLS = 13, ROWS = 5, CZ = 0.55
const OUT = ['low', 'even', 'red', 'black', 'odd', 'high']
/** Rechteck eines Feldes in Kästchen: links, oben, breit, hoch */
function cellOf(f: string): [number, number, number, number] {
  if (f === 'n0') return [0, 0, 1, 3]
  if (f[0] === 'n') { const n = Number(f.slice(1)) - 1; return [1 + Math.floor(n / 3), 2 - (n % 3), 1, 1] }
  if (/^d\d/.test(f)) return [1 + (Number(f[1]) - 1) * 4, 3, 4, 1]
  return [1 + OUT.indexOf(f) * 2, 4, 2, 1]
}
/** Mitte eines Feldes auf dem Tisch */
export function fieldAt(f: string) {
  const [x, y, w, h] = cellOf(f)
  return v((x + w / 2 - COLS / 2) * U, TOP_Y + 0.012, CZ + (y + h / 2 - ROWS / 2) * U)
}

const CW = 0.12, CHH = 0.17
const faces = new Map<number, T.Material>()
const FONT = '"Bricolage Grotesque Variable", sans-serif'
function face(c: number) {
  let m = faces.get(c)
  if (m) return m
  const suit = Math.floor(c / 13) % 4, ink = suit === 1 || suit === 2 ? '#a8060f' : '#1b1a1d', rank = RANKS[c % 13]
  m = std({ roughness: 0.55, map: canvasTex(240, 340, (g, w, h) => {
    g.fillStyle = '#fdf9ee'; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#d6cdb6'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6)
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'
    // Wert links oben, damit man ihn auch liest, wenn die nächste Karte darüberliegt
    g.font = `800 ${rank === '10' ? 104 : 124}px ${FONT}`; g.fillText(rank, 66, 82)
    g.font = '92px serif'; g.fillText(SUITS[suit], 66, 182)
    g.font = '150px serif'; g.fillText(SUITS[suit], 164, 252)
  }) })
  faces.set(c, m)
  return m
}
let backM: T.Material | null = null
const backFace = () => (backM ??= std({ roughness: 0.55, map: canvasTex(240, 340, (g, w, h) => {
  g.fillStyle = '#fdf9ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a0c12'; g.fillRect(16, 16, w - 32, h - 32)
  g.strokeStyle = '#d9a441'; g.lineWidth = 3
  for (let i = -340; i < 340; i += 26) { g.beginPath(); g.moveTo(Math.max(16, i), Math.max(16, -i + 16)); g.save(); g.rect(16, 16, w - 32, h - 32); g.clip(); g.moveTo(i, 0); g.lineTo(i + 340, 340); g.moveTo(i + 340, 0); g.lineTo(i, 340); g.stroke(); g.restore() }
}) }))

interface Card { g: T.Group; from: T.Vector3; to: T.Vector3; size: number; t: number; wait: number; up: boolean; turn: number }

/** Roulettekessel und Blackjack-Tisch, die mitten auf dem Pub-Tisch aufploppen. */
export class Casino {
  group = new T.Group()
  private table = new T.Group()
  private rotor = new T.Group()
  private ball = new T.Mesh(ball(0.0165, 20), std({ color: '#fffef8', roughness: 0.12 }))
  private cloth: T.Mesh
  private mat: T.Mesh
  private shoe = new T.Group()
  private game: 'roulette' | 'blackjack' | null = null
  private pop = 0
  private rho = 0
  private run: { n: number; t: number } | null = null
  private cards = new Map<string, Card>()
  onTick = () => {}

  constructor(scene: T.Scene) {
    this.group.position.y = TOP_Y
    const w = std({ map: wood(16, 22, 9), roughness: 0.28 }), gold = std({ color: '#dca73f', metalness: 1, roughness: 0.2 }), steel = std({ color: '#c9ccd2', metalness: 1, roughness: 0.2 })
    const k = new Kit()
    k.add(lathe([[0, 0], [0.47, 0], [0.52, 0.03], [0.535, 0.085], [0.525, 0.128], [0.5, 0.135], [0.485, 0.122], [0.44, 0.088], [0.402, 0.068], [0.4, 0.04], [0, 0.04]], 72), w)
    k.add(new T.TorusGeometry(0.512, 0.0075, 10, 80), gold, [0, 0.134, 0], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.4, 0.004, 8, 80), gold, [0, 0.07, 0], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.add(ball(0.012, 10), steel, [Math.cos(a) * 0.445, 0.094, Math.sin(a) * 0.445], [0, -a, 0], i % 2 ? [2, 0.6, 0.7] : [0.7, 0.6, 2]) }
    k.build(this.table)
    // Zahlenkranz: Winkel wie in der Mathematik, damit die Kugel dasselbe Feld trifft
    const step = (Math.PI * 2) / 37
    const ring = canvasTex(1536, 1536, (g, W) => {
      const c = W / 2, sc = c / 0.4
      g.translate(c, c)
      WHEEL.forEach((n, i) => {
        const a = -i * step
        g.fillStyle = COL[colorOf(n)]
        g.beginPath(); g.arc(0, 0, 0.4 * sc, a - step / 2, a + step / 2); g.arc(0, 0, 0.2 * sc, a + step / 2, a - step / 2, true); g.fill()
        g.strokeStyle = '#d9a441'; g.lineWidth = 5
        g.beginPath(); g.moveTo(Math.cos(a - step / 2) * 0.2 * sc, Math.sin(a - step / 2) * 0.2 * sc); g.lineTo(Math.cos(a - step / 2) * 0.4 * sc, Math.sin(a - step / 2) * 0.4 * sc); g.stroke()
        g.save(); g.rotate(a); g.translate(0.351 * sc, 0); g.rotate(Math.PI / 2)
        g.fillStyle = '#fffaf0'; g.font = `800 92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 0, 4)
        g.restore()
      })
      g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 0.303 * sc, 0, 7); g.stroke()
    })
    const q = new Kit()
    q.add(new T.CircleGeometry(0.4, 111), std({ map: ring, roughness: 0.35 }), [0, 0.062, 0], [-Math.PI / 2, 0, 0])
    for (let i = 0; i < 37; i++) { const a = (i + 0.5) * step; q.add(box(0.095, 0.02, 0.004, 0.0015), gold, [Math.cos(a) * 0.252, 0.07, -Math.sin(a) * 0.252], [0, a, 0]) }
    q.add(lathe([[0.206, 0.062], [0.2, 0.078], [0.12, 0.1], [0.06, 0.112], [0, 0.114]], 56), w).add(cyl(0.018, 0.034, 0.1, 24), gold, [0, 0.15, 0]).add(ball(0.03, 22), gold, [0, 0.21, 0])
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; q.add(cyl(0.007, 0.007, 0.1, 10), gold, [Math.cos(a) * 0.05, 0.165, Math.sin(a) * 0.05], [0, -a, Math.PI / 2]).add(ball(0.014, 14), gold, [Math.cos(a) * 0.105, 0.165, Math.sin(a) * 0.105]) }
    q.build(this.rotor)
    this.ball.castShadow = true
    this.table.add(this.rotor, this.ball)
    this.table.position.z = -0.3
    const plan = canvasTex(COLS * 120, ROWS * 120, (g, W, H) => {
      g.fillStyle = '#0f5a34'; g.fillRect(0, 0, W, H)
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5
      for (const [f, o] of Object.entries(FIELDS)) {
        const [x, y, w, h] = cellOf(f).map((z) => z * 120)
        const num = f[0] === 'n', col = num ? colorOf(Number(f.slice(1))) : f === 'red' ? 'red' : f === 'black' ? 'black' : null
        if (col) { g.fillStyle = COL[col]; if (num) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, 48, h / 2 - 12, 0, 0, 7); g.fill() } else { g.beginPath(); g.moveTo(x + w / 2, y + 12); g.lineTo(x + w - 26, y + h / 2); g.lineTo(x + w / 2, y + h - 12); g.lineTo(x + 26, y + h / 2); g.fill() } }
        g.strokeStyle = '#e9d9ae'; g.strokeRect(x + 2, y + 2, w - 4, h - 4)
        g.fillStyle = '#fffaf0'; g.font = `700 ${num ? 58 : 46}px ${FONT}`
        if (num || !col) g.fillText(o.text, x + w / 2, y + h / 2 + 3)
      }
    })
    this.cloth = new T.Mesh(new T.PlaneGeometry(COLS * U, ROWS * U), std({ map: plan, roughness: 0.95 }))
    this.cloth.rotation.x = -Math.PI / 2
    this.cloth.position.set(0, 0.004, CZ)
    const bj = canvasTex(1024, 512, (g, W) => {
      g.clearRect(0, 0, W, 512)
      g.strokeStyle = '#e9d9ae'; g.lineWidth = 7
      g.beginPath(); g.arc(W / 2, -260, 600, 0.5, Math.PI - 0.5); g.stroke(); g.beginPath(); g.arc(W / 2, -260, 700, 0.58, Math.PI - 0.58); g.stroke()
      g.fillStyle = '#e9d9ae'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 50px ${FONT}`
      const t = 'BLACKJACK ZAHLT 3 ZU 2'
      ;[...t].forEach((c, i) => { const a = Math.PI / 2 - (i - (t.length - 1) / 2) * 0.058; g.save(); g.translate(W / 2 + Math.cos(a) * 650, -260 + Math.sin(a) * 650); g.rotate(a - Math.PI / 2); g.fillText(c, 0, 0); g.restore() })
    })
    this.mat = new T.Mesh(new T.PlaneGeometry(1.15, 0.575), std({ map: bj, roughness: 1, transparent: true }))
    this.mat.rotation.x = -Math.PI / 2
    this.mat.position.set(0, 0.004, 0.2)
    const sh = new Kit()
    sh.add(box(0.15, 0.09, 0.24, 0.015), w, [0, 0.045, 0]).add(box(0.12, 0.05, 0.02, 0.005), std({ color: '#fdf9ee' }), [0, 0.04, 0.122], [0.35, 0, 0]).add(box(0.156, 0.01, 0.1, 0.004), gold, [0, 0.092, -0.05])
    sh.build(this.shoe)
    this.shoe.position.set(0.62, 0, -0.42)
    this.shoe.rotation.y = -0.5
    this.group.add(this.table, this.cloth, this.mat, this.shoe)
    this.cloth.receiveShadow = this.mat.receiveShadow = true
    this.group.visible = false
    scene.add(this.group)
  }
  show(game: 'roulette' | 'blackjack') {
    if (this.game === game) return false
    this.clear()
    this.game = game
    this.pop = 0.001
    this.run = null
    this.group.visible = true
    this.table.visible = this.cloth.visible = game === 'roulette'
    this.mat.visible = this.shoe.visible = game === 'blackjack'
    this.update(0)
    return true
  }
  hide() { if (!this.game) return false; this.game = null; this.clear(); this.group.visible = false; return true }
  private clear() { this.cards.forEach((c) => c.g.removeFromParent()); this.cards.clear() }
  get open() { return this.game }
  /** Kugel einwerfen: Sie liegt nach ROLL Sekunden in Feld `n`. */
  spin(n: number) { this.run = { n, t: 0 } }

  /** Karte auf den Tisch legen, falls sie noch nicht da ist; offen oder verdeckt. */
  card(key: string, c: number, at: T.Vector3, size: number, up: boolean, wait: number) {
    const old = this.cards.get(key)
    if (old) {
      if (up && !old.up) { old.up = true; old.turn = -wait }
      old.to.copy(at)
      return
    }
    const g = new T.Group(), geo = new T.PlaneGeometry(CW, CHH), a = new T.Mesh(geo, face(c)), b = new T.Mesh(geo, backFace())
    a.rotation.x = -Math.PI / 2; a.position.y = 0.0012
    b.rotation.set(Math.PI / 2, 0, 0)
    a.castShadow = a.receiveShadow = b.receiveShadow = true
    g.add(a, b)
    g.visible = false
    const from = this.shoe.position.clone().add(v(0, 0.06, 0.1))
    this.cards.set(key, { g, from, to: at.clone(), size, t: 0, wait, up, turn: up ? 9 : 0 })
    this.group.add(g)
  }
  update(dt: number) {
    if (!this.game) return
    if (this.pop) {
      // Ploppt auf: schießt über das Ziel hinaus und federt zurück
      this.pop += dt
      const t = this.pop, s = t > 1.1 ? 1 : Math.max(0.001, 1 - Math.exp(-t * 6.5) * Math.cos(t * 15))
      for (const x of [this.table, this.cloth, this.mat, this.shoe]) x.scale.setScalar(s)
      if (t > 1.1) this.pop = 0
    }
    if (this.game === 'roulette') {
      const r = this.run
      this.rho += dt * (r ? 0.5 + 0.9 * Math.max(0, 1 - r.t / (ROLL + 3)) : 0.35)
      this.rotor.rotation.y = this.rho
      if (r) {
        const was = r.t
        r.t += dt
        const u = clamp01(r.t / ROLL), rest = WHEEL.indexOf(r.n) * ((Math.PI * 2) / 37)
        const a = this.rho + rest - Math.pow(1 - u, 2) * Math.PI * 2 * 7
        // erst am Rand entlang, dann hüpft sie über die Stege in ihr Fach
        const d = clamp01((u - 0.66) / 0.34), hop = d > 0 && d < 1 ? Math.abs(Math.sin(d * Math.PI * 4)) * (1 - d) : 0
        const R = 0.474 + (0.253 - 0.474) * (1 - Math.pow(1 - d, 2.2)) + hop * 0.03, y = 0.142 + (0.08 - 0.142) * Math.min(1, d * 1.6) + hop * 0.055
        this.ball.position.set(Math.cos(a) * R, y, -Math.sin(a) * R)
        if (r.t < ROLL) { const f = 3 + (1 - u) * 11; if (Math.floor(was * f) !== Math.floor(r.t * f)) this.onTick() }
      } else this.ball.position.set(0.47, 0.142, 0.06)
      return
    }
    for (const c of this.cards.values()) {
      if ((c.wait -= dt) > 0) continue
      if (!c.g.visible) { c.g.visible = true; this.onTick() }
      c.t = Math.min(1, c.t + dt / 0.5)
      const k = 1 - Math.pow(1 - c.t, 3)
      c.g.position.lerpVectors(c.from, c.to, k)
      c.g.position.y += Math.sin(c.t * Math.PI) * 0.16
      c.g.scale.setScalar(c.size)
      c.g.rotation.y = (1 - k) * -2.2
      if (c.up && c.turn < 1) { if (c.turn < 0) c.turn = Math.min(0, c.turn + dt); else c.turn = Math.min(1, c.turn + dt / 0.45) }
      const open = !c.up ? 0 : c.turn > 1 ? clamp01((c.t - 0.3) / 0.6) : Math.max(0, c.turn)
      c.g.rotation.z = Math.PI * (1 - open)
      if (c.turn > 0 && c.turn < 1) c.g.position.y += Math.sin(c.turn * Math.PI) * 0.1
    }
  }
}
