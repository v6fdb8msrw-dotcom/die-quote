import * as T from 'three'
import { ball, box, canvasTex, cyl, Kit, lathe, rng, std, wood } from './kit'

/**
 * Die Pechvögel: acht kugelrunde Vögel mit Glubschaugen und Croupier-Fliege.
 * Alles ist prozedural gebaut und animiert: Flügel über zwei Gelenke, Federn mit Nachschwingen,
 * ruckartige Vogel-Kopfbewegungen, Stauchen und Strecken.
 */
export type Mood = 'idle' | 'think' | 'cheer' | 'sad' | 'ready' | 'wave' | 'nervous' | 'hot'
type V = T.Vector3
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

const woodM = () => std({ map: wood(21, 22, 6), roughness: 0.45 })
let chairKit: T.Group | null = null
export function chair(): T.Group {
  if (!chairKit) {
    const k = new Kit(), w = woodM(), l = std({ color: '#23472f', roughness: 0.5 }), br = std({ color: '#c9973f', metalness: 1, roughness: 0.3 })
    k.add(box(0.56, 0.07, 0.52, 0.03), w, [0, 0.46, 0]).add(box(0.5, 0.08, 0.46, 0.04), l, [0, 0.515, 0.01])
    for (const x of [-0.24, 0.24]) {
      k.add(cyl(0.026, 0.02, 0.46, 12), w, [x, 0.23, 0.2]).add(cyl(0.026, 0.02, 0.46, 12), w, [x, 0.23, -0.22], [0.1, 0, 0])
      k.add(cyl(0.024, 0.028, 0.72, 12), w, [x, 0.82, -0.27], [-0.12, 0, 0]).add(ball(0.034, 12), w, [x, 1.19, -0.315])
    }
    k.add(box(0.54, 0.12, 0.04, 0.02), w, [0, 1.1, -0.305], [-0.12, 0, 0]).add(box(0.42, 0.4, 0.05, 0.025), l, [0, 0.82, -0.265], [-0.12, 0, 0])
    for (const x of [-0.18, 0, 0.18]) for (const y of [0.66, 0.98]) k.add(ball(0.009, 8), br, [x, y, -0.236 - (y - 0.82) * 0.12])
    k.add(cyl(0.013, 0.013, 0.46, 8), w, [0, 0.2, 0.2], [0, 0, Math.PI / 2])
    chairKit = new T.Group()
    k.build(chairKit)
  }
  return chairKit.clone()
}


interface Bird { main: string; dark: string; belly: string; beak: string; tip: string; iris: string; lid: string; leg: string; fat: number; tall: number }
/** Reihenfolge = Farbe des Spielers (COLORS und LOOKS in parts.tsx) */
const BIRD: Bird[] = [
  { main: '#c8482f', dark: '#7d2418', belly: '#f0b25a', beak: '#f2b632', tip: '#d98f1c', iris: '#e8a020', lid: '#a83722', leg: '#e9a92f', fat: 1.04, tall: 1 },
  { main: '#2468b0', dark: '#143f78', belly: '#f6c22e', beak: '#34343c', tip: '#1d1d22', iris: '#f2c230', lid: '#1a5090', leg: '#4a4a52', fat: 0.96, tall: 1.03 },
  { main: '#f3b92c', dark: '#cf8a14', belly: '#ffe08a', beak: '#f07a22', tip: '#d8600f', iris: '#3a6fb0', lid: '#d99a1c', leg: '#f07a22', fat: 1.12, tall: 0.93 },
  { main: '#7650b0', dark: '#472c78', belly: '#d9c2ee', beak: '#f0a93a', tip: '#cf8420', iris: '#f7b21e', lid: '#5d3c92', leg: '#e2a03c', fat: 1.1, tall: 0.96 },
  { main: '#13988c', dark: '#0b5a66', belly: '#58d0b4', beak: '#e8d9a8', tip: '#b8a468', iris: '#7a4a1e', lid: '#0d7068', leg: '#8f8a78', fat: 0.94, tall: 1.04 },
  { main: '#f0669a', dark: '#c43a72', belly: '#ffb0cb', beak: '#ffe3d0', tip: '#26222a', iris: '#f5c542', lid: '#d44a80', leg: '#f0669a', fat: 0.86, tall: 1 },
  { main: '#4f8a35', dark: '#2c5420', belly: '#fff0b8', beak: '#f58a1f', tip: '#23201f', iris: '#2f9ac8', lid: '#3c6e28', leg: '#4c7fb0', fat: 1, tall: 1 },
  { main: '#2a2d38', dark: '#15171e', belly: '#fbf7ee', beak: '#f39a2a', tip: '#d2700f', iris: '#5aa0c8', lid: '#1d2029', leg: '#f39a2a', fat: 1.1, tall: 0.97 },
  { main: '#f4efe4', dark: '#d3cab8', belly: '#fffdf8', beak: '#4a4a54', tip: '#26262c', iris: '#e2783a', lid: '#e3d9c6', leg: '#6b6f78', fat: 0.98, tall: 1.02 },
  { main: '#6e4a30', dark: '#3d281a', belly: '#b8946c', beak: '#ecd09a', tip: '#3a2a20', iris: '#d8c23a', lid: '#c57f6c', leg: '#b9a58a', fat: 1.02, tall: 1.02 },
  // Sonderfiguren, nicht wählbar: Bankvogel (Pelikan), Don Krähone (Krähe), Schluckspecht (Barkeeper), Sheriff, Elster Estelle (Croupière)
  { main: '#e9e6df', dark: '#b9b5ab', belly: '#fffdf8', beak: '#f2a03a', tip: '#e0662a', iris: '#3f7fb5', lid: '#d8d2c4', leg: '#f0943a', fat: 1.12, tall: 1 },
  { main: '#25262f', dark: '#101116', belly: '#f3eee2', beak: '#3b3b45', tip: '#17171c', iris: '#d8342a', lid: '#33343f', leg: '#3a3a42', fat: 1.2, tall: 1 },
  { main: '#33323a', dark: '#17171c', belly: '#f5efe0', beak: '#b9a77a', tip: '#7d6c48', iris: '#7a4a1e', lid: '#4a4852', leg: '#8a8272', fat: 1, tall: 1 },
  { main: '#6b4022', dark: '#3c2212', belly: '#c99a62', beak: '#f6b62a', tip: '#e08f12', iris: '#e6a81c', lid: '#d9cfba', leg: '#f0b030', fat: 1.1, tall: 1 },
  { main: '#1c2440', dark: '#0e5a6b', belly: '#fffaf0', beak: '#2c2b33', tip: '#17161a', iris: '#f0b428', lid: '#3f6fa8', leg: '#33323a', fat: 0.98, tall: 1 },
]
export const [BANK, DON, WIRT, SHERIFF, CROUPIER] = [10, 11, 12, 13, 14]
const [GOCKEL, ARA, ENTE, EULE, PFAU, FLAMINGO, TUKAN, PINGUIN, KAKADU, GEIER] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/** Gefiederte Oberfläche: überlappende Schuppenfedern */
const plumage = (base: string, dark: string, seed: number) => canvasTex(512, 512, (g, w) => {
  const r = rng(seed), b = new T.Color(base), d = new T.Color(dark)
  g.fillStyle = base
  g.fillRect(0, 0, w, w)
  const n = 14, s = w / n
  for (let y = n + 1; y >= -1; y--) for (let x = -1; x <= n; x++) {
    const cx = (x + (y & 1 ? 0.5 : 0)) * s + s / 2, cy = w - y * s * 0.98
    const c = b.clone().lerp(d, 0.04 + r() * 0.13).offsetHSL(0, 0, r() * 0.035)
    const f = g.createRadialGradient(cx, cy - s * 0.3, 1, cx, cy, s * 0.95)
    f.addColorStop(0, '#' + c.getHexString(T.SRGBColorSpace)); f.addColorStop(0.8, '#' + c.getHexString(T.SRGBColorSpace)); f.addColorStop(1, '#' + b.clone().lerp(d, 0.62).getHexString(T.SRGBColorSpace))
    g.fillStyle = f
    g.beginPath(); g.ellipse(cx, cy, s * 0.6, s * 0.85, 0, 0, 7); g.fill()
  }
})
const soft = (p: T.MeshPhysicalMaterialParameters) => new T.MeshPhysicalMaterial({ roughness: 0.78, sheen: 0.32, sheenRoughness: 0.5, ...p })

/** Schnabelhälfte: läuft entlang +z, oben gewölbt bzw. unten gewölbt, mit Krümmung nach unten */
function beakGeo(o: { w: number; h: number; len: number; bend?: number; blunt?: boolean; upper: boolean; from?: number; to?: number; flare?: number }) {
  const R = 22, A = 24, pos: number[] = [], idx: number[] = [], uvs: number[] = []
  const t0 = o.from ?? 0, t1 = o.to ?? 1
  for (let i = 0; i <= R; i++) {
    const t = t0 + ((t1 - t0) * i) / R
    const r = (o.blunt ? Math.pow(Math.max(0, 1 - Math.pow(t, 5)), 0.5) : Math.pow(1 - t, 0.62)) * (1 + (o.flare ?? 0) * Math.sin(Math.min(1, t * 1.1) * Math.PI))
    for (let j = 0; j <= A; j++) {
      const a = (j / A) * Math.PI * 2
      let y = Math.sin(a) * o.h * r
      y = o.upper ? Math.max(y, -o.h * 0.1 * r) : Math.min(y, o.h * 0.1 * r)
      pos.push(Math.cos(a) * o.w * r, y - (o.bend ?? 0) * t * t, t * o.len)
      uvs.push(j / A, t)
    }
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) {
    const p = i * (A + 1) + j, q = p + A + 1
    idx.push(p, p + 1, q, p + 1, q + 1, q)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** Einzelne Feder, Kiel im Ursprung, zeigt nach +y */
const plume = (w: number, l: number) => new T.SphereGeometry(1, 16, 14).scale(w, l / 2, w * 0.28).translate(0, l / 2, 0)

/** Gedämpfte Feder für Nachschwingen */
class Spring {
  x = 0
  private v = 0
  constructor(private k: number, private c: number) {}
  step(goal: number, dt: number) {
    const n = Math.ceil(dt / 0.012)
    for (let i = 0; i < n; i++) { this.v += ((goal - this.x) * this.k - this.v * this.c) * (dt / n); this.x += this.v * (dt / n) }
    return this.x
  }
  kick(a: number) { this.v += a }
}

const UP = 0.3, LOW = 0.3
const COAL = std({ color: '#1b1817', roughness: 0.98, side: T.DoubleSide })
/** Flügel: Oberarm, Unterarm mit Schwungfedern und eine „Hand“ aus vier Fingerfedern */
class Wing {
  private upper = new T.Group()
  private lower = new T.Group()
  hand = new T.Group()
  pos: V
  goal: V
  private fingers: T.Mesh[] = []
  spread = 0.3
  constructor(parent: T.Object3D, private side: number, private shoulder: V, main: T.Material, dark: T.Material, tip: T.Material) {
    const a = new Kit()
    a.add(new T.CapsuleGeometry(0.078, UP - 0.06, 8, 20), main, [0, 0, 0], [0, 0, 0], [1, 1, 0.85])
    a.build(this.upper)
    const b = new Kit()
    b.add(new T.CapsuleGeometry(0.064, LOW - 0.07, 8, 20), main, [0, 0, 0], [0, 0, 0], [1, 1, 0.8])
    for (let i = 0; i < 5; i++) b.add(plume(0.036, 0.15 + i * 0.014), i % 2 ? dark : tip, [side * 0.03, -0.1 + i * 0.048, -0.012], [0, 0, -side * (1.95 - i * 0.11)])
    b.build(this.lower)
    for (let i = 0; i < 4; i++) {
      const f = new T.Mesh(plume(0.034 - Math.abs(i - 1.5) * 0.002, 0.17 - Math.abs(i - 1.3) * 0.018), i % 2 ? dark : main)
      f.castShadow = true
      this.fingers.push(f)
      this.hand.add(f)
    }
    const palm = new T.Mesh(ball(0.056, 20).scale(1, 1, 0.7), main)
    palm.castShadow = true
    this.hand.add(palm)
    parent.add(this.upper, this.lower, this.hand)
    this.pos = v(side * 0.26, 0.86, 0.45)
    this.goal = this.pos.clone()
  }
  step(dt: number, speed: number, raise: number) {
    this.pos.lerp(this.goal, 1 - Math.exp(-dt * speed))
    const d = this.pos.clone().sub(this.shoulder)
    const len = Math.min(d.length(), UP + LOW - 0.005)
    d.normalize()
    const tip = this.shoulder.clone().addScaledVector(d, len)
    const a = (UP * UP - LOW * LOW + len * len) / (2 * len), h = Math.sqrt(Math.max(0, UP * UP - a * a))
    const pole = v(this.side * 0.9, -0.5, -0.2)
    pole.addScaledVector(d, -pole.dot(d)).normalize()
    const elbow = this.shoulder.clone().addScaledVector(d, a).addScaledVector(pole, h)
    const put = (m: T.Object3D, p: V, q: V) => {
      m.position.copy(p).add(q).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(v(0, 1, 0), q.clone().sub(p).normalize())
    }
    put(this.upper, this.shoulder, elbow)
    put(this.lower, elbow, tip)
    this.hand.position.copy(tip)
    const dir = tip.clone().sub(elbow).normalize()
    // Auf dem Tisch liegt die Handfläche flach, in der Luft fächert sie nach vorn
    const z = v(0, 1, 0).lerp(v(0, 0, 1), raise).addScaledVector(dir, -v(0, 1, 0).lerp(v(0, 0, 1), raise).dot(dir)).normalize()
    const x = new T.Vector3().crossVectors(dir, z)
    this.hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, dir, z))
    this.fingers.forEach((f, i) => { f.rotation.z += (-(i - 1.5) * this.spread - f.rotation.z) * (1 - Math.exp(-dt * 14)); f.position.set((i - 1.5) * 0.022, 0.015, 0) })
  }
}

export class Figure {
  root = new T.Group()
  body = new T.Group()
  private neck = new T.Group()
  private head = new T.Group()
  private jaw = new T.Group()
  private crest = new T.Group()
  private dangle = new T.Group()
  private fan: T.Group[] = []
  private legs: T.Group[] = []
  private eyes: { ball: T.Group; pupil: T.Group; up: T.Mesh; low: T.Mesh }[] = []
  private L: Wing
  private R: Wing
  mood: Mood = 'idle'
  flying = 0
  gone = false
  /** Zeitpunkt, an dem Federn fliegen sollen; die Bühne streut sie aus */
  shed = 0
  look = v(0, 1, 0)
  private since = 0
  private blink = 2
  private act: { kind: 'throw' | 'buzz'; t: number } | null = null
  private phase = Math.random() * 10
  private hop = new Spring(170, 11)
  private squash = new Spring(260, 13)
  private wobX = new Spring(95, 6)
  private wobZ = new Spring(95, 6)
  private yaw = 0
  private pitch = 0
  private tilt = 0
  private goal = { yaw: 0, pitch: 0, tilt: 0, next: 0 }
  private prev = { yaw: 0, pitch: 0 }
  private fanOpen = 0.12
  private spin = 0
  private hood = 0
  private quirk = { kind: 0, t: 99, next: 2 + Math.random() * 5 }

  constructor(public kind: number) {
    const c = BIRD[kind]
    const map = plumage(c.main, c.dark, 21 + kind)
    map.repeat.set(1.6, 1)
    const main = soft({ map, sheenColor: new T.Color(c.main).offsetHSL(0, 0, 0.2) }), wingM = soft({ color: c.main, sheenColor: new T.Color(c.main).offsetHSL(0, 0, 0.2) })
    const dark = soft({ color: c.dark, sheenColor: new T.Color(c.main) }), belly = soft({ color: c.belly, sheenColor: new T.Color('#ffffff') })
    const beakM = std({ color: c.beak, roughness: 0.32 }), tipM = std({ color: c.tip, roughness: 0.3 }), leg = std({ color: c.leg, roughness: 0.55 })
    const black = std({ color: '#141216', roughness: 0.45 }), white = std({ color: '#fffdf7', roughness: 0.16 }), red = soft({ color: '#e0281f', roughness: 0.5 }), gold = std({ color: '#e2ac3f', metalness: 1, roughness: 0.22 })
    const fl = kind === FLAMINGO, w = c.fat

    // Beine baumeln vom Stuhl
    for (const s of [-1, 1]) {
      const g = new T.Group(), k = new Kit()
      k.add(ball(0.085, 20), main, [0, 0, 0], [0, 0, 0], [1, 1, 1.15]).add(cyl(0.017, 0.015, 0.3, 12), leg, [0, -0.2, 0.02]).add(ball(0.022, 12), leg, [0, -0.19, 0.02])
      for (let i = -1; i <= 1; i++) k.add(new T.CapsuleGeometry(0.0155, 0.09, 5, 10), leg, [i * 0.036, -0.352, 0.07], [Math.PI / 2, 0, -i * 0.5])
      if (kind === ENTE || kind === PINGUIN || fl) k.add(new T.CircleGeometry(0.115, 18, Math.PI / 2 - 0.55, 1.1), std({ color: c.leg, roughness: 0.6, side: T.DoubleSide }), [0, -0.35, 0.008], [Math.PI / 2, 0, 0])
      k.build(g)
      g.position.set(s * 0.13, 0.62, 0.24)
      this.legs.push(g)
      this.body.add(g)
    }

    // Rumpf: ein dickes Ei
    const b = new Kit()
    const egg = fl
      ? lathe([[0, 0], [0.13, 0.01], [0.24, 0.07], [0.29, 0.18], [0.285, 0.29], [0.23, 0.4], [0.15, 0.47], [0.08, 0.51], [0, 0.53]], 44)
      : lathe([[0, 0], [0.15, 0.01], [0.26, 0.07], [0.31, 0.18], [0.312, 0.28], [0.28, 0.38], [0.235, 0.46], [0.2, 0.52], [0.1, 0.56], [0, 0.57]], 44)
    b.add(egg, main, [0, 0.54, 0], [0, 0, 0], [w, 1, 0.94 * w])
    b.add(ball(0.26, 48), belly, [0, 0.78, 0.082 * w], [0, 0, 0], [0.94 * w, 0.98, 0.92 * w])
    for (let i = 0; i < 3; i++) b.add(ball(0.0145, 14), gold, [0, 0.69 + i * 0.085, (0.318 - Math.abs(i - 1) * 0.012) * w + (i === 2 ? -0.02 : 0)], [0, 0, 0], [1, 1, 0.6])
    // Schwanzfedern
    if (kind !== PFAU) for (let i = -2; i <= 2; i++) b.add(plume(0.05, kind === GOCKEL ? 0.42 : kind === ARA || kind === CROUPIER ? 0.46 : 0.24), [dark, main, kind === ARA ? belly : dark][Math.abs(i)], [i * 0.035, 0.68, -0.24 * w], [kind === GOCKEL ? -0.7 + Math.abs(i) * 0.1 : -1.0, 0, -i * 0.22])
    const trunk = new T.Group()
    b.build(trunk)
    this.body.add(trunk)
    this.L = new Wing(this.body, 1, v(0.262 * w, 0.95, 0), wingM, dark, kind === ARA ? belly : wingM)
    this.R = new Wing(this.body, -1, v(-0.262 * w, 0.95, 0), wingM, dark, kind === ARA ? belly : wingM)

    // Kragen und Croupier-Fliege: das gemeinsame Erkennungszeichen
    const tie = new Kit(), ty = fl ? 1.02 : 1.035, tz = fl ? 0.1 : 0.205 * w
    tie.add(new T.TorusGeometry(fl ? 0.092 : 0.205 * w, 0.022, 12, 44), white, [0, ty, 0], [Math.PI / 2, 0, 0], [1, fl ? 1 : 0.94, 1.15])
    const tieM = std({ color: kind === GOCKEL ? '#1c6a45' : '#c22a2a', roughness: 0.4 })
    for (const s of [-1, 1]) tie.add(new T.ConeGeometry(0.052, 0.115, 20), tieM, [s * 0.058, ty - 0.012, tz + 0.03], [0, 0, s * Math.PI / 2], [1.15, 1, 0.5])
    tie.add(ball(0.024, 16), tieM, [0, ty - 0.012, tz + 0.036])
    if (kind === GEIER) for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; tie.add(ball(0.062, 14), soft({ color: i % 2 ? '#fff8ea' : '#efe3cc' }), [Math.sin(a) * 0.215, ty + 0.012, Math.cos(a) * 0.2 - 0.02], [0, a, 0], [1, 0.95, 0.8]) }
    const tieG = new T.Group()
    tie.build(tieG)
    this.body.add(tieG)

    // Hals und Kopf
    this.neck.position.set(0, fl ? 0.99 : 1.02, 0)
    this.body.add(this.neck)
    const HR = fl ? 0.165 : 0.245
    if (fl) {
      const curve = new T.CatmullRomCurve3([v(0, -0.06, -0.01), v(0, 0.1, -0.055), v(0, 0.26, -0.05), v(0, 0.4, 0.02), v(0, 0.47, 0.05)])
      const n = new T.Mesh(new T.TubeGeometry(curve, 40, 0.068, 20), main)
      n.castShadow = n.receiveShadow = true
      this.neck.add(n)
    }
    this.head.position.set(0, fl ? 0.5 : 0.2, fl ? 0.05 : 0)
    this.neck.add(this.head)
    const h = new Kit()
    h.add(ball(HR, 44), kind === GEIER ? soft({ color: '#eaa690', roughness: 0.6 }) : kind === SHERIFF ? soft({ color: '#f8f3e6' }) : main, [0, 0, 0], [0, 0, 0], kind === EULE ? [1.16, 0.98, 1] : [1.02, 1.03, 1])
    const E = fl ? 0.078 : kind === EULE ? 0.118 : 0.102
    const ex = E * 0.9, ey = fl ? 0.035 : 0.055, ez = HR * 0.74
    if (kind === EULE) for (const s of [-1, 1]) {
      h.add(ball(0.15, 32), belly, [s * 0.112, 0.045, 0.15], [0, s * 0.28, 0], [1.04, 1.06, 0.58])
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; h.add(plume(0.02, 0.06), dark, [s * 0.112 + Math.cos(a) * 0.118, 0.045 + Math.sin(a) * 0.12, 0.188 - Math.max(0, s * Math.cos(a)) * 0.05], [0, s * 0.3, a - Math.PI / 2]) }
    }
    if (kind === PINGUIN) for (const s of [-1, 1]) h.add(ball(0.135, 32), belly, [s * 0.088, -0.005, 0.138], [0, s * 0.35, 0], [1, 1.22, 0.72]).add(ball(0.052, 18), soft({ color: '#f7b733' }), [s * 0.205, -0.055, 0.105], [0, s * 0.9, 0], [0.8, 1.35, 0.5])
    if (kind === ARA) for (const s of [-1, 1]) {
      h.add(ball(0.125, 28), std({ color: '#fff8ea', roughness: 0.7 }), [s * 0.118, -0.025, 0.132], [0, s * 0.6, 0], [1, 1.1, 0.62])
      for (let i = 0; i < 3; i++) h.add(new T.CapsuleGeometry(0.0055, 0.06, 4, 8), black, [s * (0.186 + i * 0.005), -0.06 - i * 0.028, 0.164 - i * 0.012], [0, s * 0.9, 1.45])
      h.add(ball(0.12, 24), soft({ color: '#4faf4a' }), [0, 0.165, 0.085], [0, 0, 0], [1.3, 0.62, 0.95])
    }
    if (kind === TUKAN) h.add(ball(0.2, 32), belly, [0, -0.06, 0.084], [0, 0, 0], [0.98, 0.9, 0.86])
    if (kind === ENTE) for (const s of [-1, 1]) h.add(ball(0.045, 18), soft({ color: '#f59a4a' }), [s * 0.178, -0.055, 0.15], [0, s * 0.85, 0], [1, 0.75, 0.35])
    if (kind === GOCKEL) for (const s of [-1, 1]) h.add(ball(0.072, 22), red, [s * 0.185, -0.02, 0.105], [0, s * 0.9, 0], [0.9, 1.15, 0.35])
    if (kind === KAKADU) for (const s of [-1, 1]) h.add(ball(0.06, 20), soft({ color: '#ffb59a' }), [s * 0.19, -0.05, 0.12], [0, s * 0.9, 0], [1, 0.85, 0.35])
    if (kind === GEIER) for (const s of [-1, 1]) h.add(ball(0.06, 20), soft({ color: '#d98571' }), [s * 0.185, -0.06, 0.12], [0, s * 0.9, 0], [1, 1.2, 0.35])
    const skull = new T.Group()
    h.build(skull)
    this.head.add(skull)

    // Augen: groß, dicht beieinander, mit Ober- und Unterlid
    const iris = std({ color: c.iris, roughness: 0.25 })
    for (const s of [-1, 1]) {
      const e = new T.Group()
      e.position.set(s * ex, ey, ez)
      e.rotation.y = s * 0.14
      const eyeball = new T.Group()
      const wb = new T.Mesh(ball(E, 32), white)
      const pupil = new T.Group()
      const ir = new T.Mesh(ball(E * 0.6, 26).scale(1, 1, 0.34), iris), pu = new T.Mesh(ball(E * 0.4, 24).scale(1, 1, 0.34), black)
      const gl = new T.Mesh(ball(E * 0.13, 12), new T.MeshBasicMaterial({ color: '#ffffff' }))
      ir.position.z = E * 0.84; pu.position.z = E * 0.94; gl.position.set(E * 0.18, E * 0.22, E * 0.99)
      pupil.add(ir, pu, gl)
      eyeball.add(pupil)
      const lidM = soft({ color: c.lid, side: T.DoubleSide })
      // Die Lider müssen weiter außen liegen als Pupille und Lichtpunkt, sonst scheinen die beim Zwinkern durch
      const up = new T.Mesh(new T.SphereGeometry(E * 1.185, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM)
      const low = new T.Mesh(new T.SphereGeometry(E * 1.17, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM)
      up.castShadow = wb.castShadow = true
      e.add(wb, eyeball, up, low)
      this.head.add(e)
      this.eyes.push({ ball: eyeball, pupil, up, low })
    }

    // Schnabel
    const by = fl ? -0.04 : -0.055, bz = HR * 0.86
    const spec = [
      { w: 0.062, h: 0.056, len: 0.155, bend: 0.045 }, { w: 0.092, h: 0.115, len: 0.175, bend: 0.17 }, { w: 0.108, h: 0.046, len: 0.205, bend: -0.028, blunt: true, flare: 0.16 }, { w: 0.05, h: 0.05, len: 0.115, bend: 0.085 },
      { w: 0.05, h: 0.045, len: 0.15, bend: 0.03 }, { w: 0.058, h: 0.056, len: 0.215, bend: 0.14 }, { w: 0.088, h: 0.1, len: 0.43, bend: 0.1, flare: 0.1 }, { w: 0.062, h: 0.05, len: 0.18, bend: 0.03 },
      { w: 0.074, h: 0.095, len: 0.135, bend: 0.15 }, { w: 0.062, h: 0.07, len: 0.25, bend: 0.15 },
      { w: 0.085, h: 0.05, len: 0.36, bend: 0.05 }, { w: 0.07, h: 0.075, len: 0.24, bend: 0.06 }, { w: 0.045, h: 0.045, len: 0.3, bend: 0 }, { w: 0.075, h: 0.085, len: 0.24, bend: 0.13 }, { w: 0.05, h: 0.05, len: 0.21, bend: 0.035 },
    ][kind]
    const up = new Kit()
    const tipFrom = fl ? 0.62 : kind === TUKAN ? 0.74 : 0.8
    up.add(beakGeo({ ...spec, upper: true, to: tipFrom }), beakM).add(beakGeo({ ...spec, upper: true, from: tipFrom }), tipM)
    if (kind === TUKAN) up.add(beakGeo({ ...spec, w: spec.w * 1.015, h: spec.h * 1.015, upper: true, from: 0.42, to: 0.6 }), std({ color: '#f7d038', roughness: 0.3 })).add(beakGeo({ ...spec, w: spec.w * 1.03, h: spec.h * 1.03, upper: true, to: 0.07 }), black)
    for (const s of [-1, 1]) up.add(ball(0.0085, 10), black, [s * spec.w * 0.45, spec.h * 0.72, spec.len * 0.2], [0, 0, 0], [0.7, 0.5, 1.3])
    const upG = new T.Group()
    up.build(upG)
    upG.position.set(0, by, bz)
    this.head.add(upG)
    const lowK = new Kit()
    const ls = { ...spec, w: spec.w * 0.88, h: spec.h * 0.62, len: spec.len * (kind === ARA || kind === EULE ? 0.62 : 0.92), bend: spec.bend * (kind === ARA || kind === EULE ? 0.35 : 0.82) }
    if (kind === BANK) ls.h = 0.13 // Kehlsack
    lowK.add(beakGeo({ ...ls, upper: false, to: tipFrom }), beakM).add(beakGeo({ ...ls, upper: false, from: tipFrom }), tipM)
    lowK.add(ball(1, 18), std({ color: '#e0566a', roughness: 0.5 }), [0, ls.h * 0.12, ls.len * 0.36], [0, 0, 0], [ls.w * 0.6, 0.012, ls.len * 0.34])
    lowK.build(this.jaw)
    this.jaw.position.set(0, by - 0.004, bz)
    this.head.add(this.jaw)

    // Kopfschmuck, schwingt nach
    const k = new Kit()
    this.crest.position.set(0, HR * 0.86, 0)
    if (kind === GOCKEL) [[0.11, 0.062], [0.045, 0.082], [-0.035, 0.085], [-0.11, 0.066]].forEach(([z, r]) => k.add(ball(r, 22), red, [0, 0.035 + r * 0.35, z], [0, 0, 0], [0.36, 1.25, 0.82]))
    if (kind === ARA) for (let i = 0; i < 4; i++) k.add(plume(0.032, 0.2 - i * 0.018), [dark, belly, main, dark][i], [0, 0.0, 0.03 - i * 0.05], [-0.75 - i * 0.22, 0, 0])
    if (kind === ENTE) for (let i = -1; i <= 1; i++) k.add(new T.TorusGeometry(0.052, 0.0135, 10, 22, 3.6), main, [i * 0.014, 0.055, -0.012 - Math.abs(i) * 0.03], [0, Math.PI / 2 + i * 0.5, -0.4])
    if (kind === EULE) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(plume(0.04, 0.2 - i * 0.035), i % 2 ? belly : dark, [s * (0.165 + i * 0.012), -0.04, 0.03 + i * 0.022], [0.1, 0, -s * (0.42 + i * 0.16)])
    if (kind === PFAU) for (let i = -2; i <= 2; i++) {
      const a = i * 0.27
      k.add(cyl(0.0055, 0.0065, 0.2, 8), dark, [Math.sin(a) * 0.1, Math.cos(a) * 0.1, -0.02], [0, 0, -a]).add(ball(0.029, 16), std({ color: '#3158c9', roughness: 0.3 }), [Math.sin(a) * 0.21, Math.cos(a) * 0.21, -0.02]).add(ball(0.014, 10), gold, [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0.006])
    }
    if (fl) for (let i = 0; i < 3; i++) k.add(plume(0.025, 0.13 - i * 0.02), dark, [0, -0.005, -0.02 - i * 0.035], [-0.9 - i * 0.3, 0, 0])
    if (kind === TUKAN) for (let i = 0; i < 4; i++) k.add(plume(0.027, 0.15), i % 2 ? dark : main, [(i - 1.5) * 0.028, 0, -0.03], [-0.6, 0, -(i - 1.5) * 0.35])
    if (kind === PINGUIN) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(plume(0.016, 0.17 - i * 0.025), soft({ color: '#ffc93a' }), [s * 0.085, -0.02, 0.1 - i * 0.02], [-0.35 - i * 0.2, 0, -s * (1.0 + i * 0.2)])
    if (kind === KAKADU) for (let i = 0; i < 6; i++) k.add(plume(0.034, 0.27 - Math.abs(i - 2) * 0.024), soft({ color: i % 2 ? '#f5b81f' : '#ffd23e' }), [(i % 2 ? 1 : -1) * 0.012, -0.015, 0.1 - i * 0.04], [0.2 - i * 0.3, 0, (i % 2 ? -1 : 1) * 0.08])
    if (kind === GEIER) for (let i = 0; i < 5; i++) k.add(cyl(0.0028, 0.004, 0.11 + (i % 2) * 0.03, 6), dark, [(i - 2) * 0.03, 0.06, -0.02], [-0.2 + i * 0.06, 0, -(i - 2) * 0.3])
    k.build(this.crest)
    this.head.add(this.crest)
    if (kind === GOCKEL) {
      const d = new Kit()
      for (const s of [-1, 1]) d.add(ball(0.044, 18), red, [s * 0.032, -0.055, 0], [0, 0, s * 0.1], [0.75, 1.5, 0.5])
      d.build(this.dangle)
      this.dangle.position.set(0, by - 0.05, bz + 0.035)
      this.head.add(this.dangle)
    }
    // Pfauenrad
    if (kind === PFAU) {
      const eyeT = canvasTex(128, 256, (g) => {
        g.fillStyle = '#17806a'; g.fillRect(0, 0, 128, 256)
        for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? '#2fae86' : '#0d5a50'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 256 - i * 2.6); g.lineTo(i % 2 ? 0 : 128, 200 - i * 2.6); g.stroke() }
        for (const [r, col] of [[46, '#c9a13a'], [38, '#1f9a7c'], [28, '#e8b84a'], [21, '#2246b8'], [11, '#0f1c4a']] as const) { g.fillStyle = col; g.beginPath(); g.ellipse(64, 62, r, r * 1.1, 0, 0, 7); g.fill() }
      })
      const m = std({ map: eyeT, roughness: 0.5, side: T.DoubleSide })
      for (let i = 0; i < 13; i++) {
        const g = new T.Group(), s = new T.Shape()
        s.moveTo(0, 0); s.bezierCurveTo(0.04, 0.2, 0.125, 0.5, 0.1, 0.66); s.bezierCurveTo(0.075, 0.79, -0.075, 0.79, -0.1, 0.66); s.bezierCurveTo(-0.125, 0.5, -0.04, 0.2, 0, 0)
        const sg = new T.ShapeGeometry(s, 14)
        const p = sg.attributes.position, u = sg.attributes.uv
        for (let j = 0; j < p.count; j++) { u.setXY(j, p.getX(j) / 0.23 + 0.5, p.getY(j) / 0.78); p.setZ(j, -p.getY(j) * p.getY(j) * 0.16) }
        sg.computeVertexNormals()
        const mesh = new T.Mesh(sg, m)
        mesh.castShadow = true
        g.add(mesh)
        g.position.set(0, 0.8, -0.37 - (i % 2) * 0.016)
        this.fan.push(g)
        this.body.add(g)
      }
    }

    if (kind >= BANK) this.dress(kind, HR, by, bz, gold, black, red)

    const all = new T.Group()
    all.add(this.body)
    all.scale.setScalar(1.12 * c.tall)
    this.root.add(all)
  }

  /** Kleidung der Sonderfiguren */
  private dress(kind: number, HR: number, by: number, bz: number, gold: T.Material, black: T.Material, red: T.Material) {
    const hat = new Kit(), face = new Kit(), chest = new Kit(), hold = new Kit()
    const band = std({ color: '#a3271f', roughness: 0.6 }), felt = std({ color: '#17171c', roughness: 0.85 })
    if (kind === BANK) {
      hat.add(lathe([[0, 0], [0.21, 0], [0.222, 0.012], [0.205, 0.022], [0.128, 0.024], [0.122, 0.12], [0.14, 0.27], [0.136, 0.28], [0, 0.28]], 40), felt, [0, 0.005, -0.02], [-0.08, 0, 0.06])
      hat.add(cyl(0.129, 0.13, 0.045, 40), band, [0, 0.052, -0.02], [-0.08, 0, 0.06])
      face.add(new T.TorusGeometry(0.107, 0.009, 10, 40), gold, [-0.092, 0.055, HR * 0.74 + 0.075], [0, -0.14, 0]).add(cyl(0.004, 0.004, 0.3, 6), gold, [-0.21, -0.09, 0.2], [0.1, 0, -0.1])
      // Geldkoffer
      const bag = std({ color: '#6b3d1c', roughness: 0.45 })
      hold.add(box(0.34, 0.23, 0.1, 0.025), bag, [0, -0.17, 0.03]).add(new T.TorusGeometry(0.045, 0.011, 8, 18, Math.PI), black, [0, -0.06, 0.03])
      for (const x of [-0.1, 0.1]) hold.add(box(0.035, 0.05, 0.11, 0.008), gold, [x, -0.1, 0.03])
      hold.add(cyl(0.05, 0.05, 0.012, 28), gold, [0, -0.19, 0.085], [Math.PI / 2, 0, 0])
    }
    if (kind === DON) {
      hat.add(lathe([[0, 0.02], [0.2, 0.005], [0.265, 0.022], [0.268, 0.032], [0.2, 0.022], [0.15, 0.035], [0.142, 0.13], [0.118, 0.175], [0.05, 0.155], [0, 0.145]], 44), felt, [0, -0.01, -0.015], [0.1, 0, -0.07], [1, 1, 1.08])
      hat.add(cyl(0.149, 0.153, 0.042, 40), band, [0, 0.055, -0.012], [0.1, 0, -0.07], [1, 1, 1.08])
      // Zigarre im Schnabelwinkel, Goldkette, Revers mit Einstecktuch
      face.add(cyl(0.017, 0.019, 0.17, 14), std({ color: '#6a4022', roughness: 0.8 }), [-0.1, by - 0.04, bz + 0.16], [Math.PI / 2 - 0.15, 0, 0.35]).add(ball(0.0185, 12), std({ color: '#ff6a1f', emissive: '#ff4a10', emissiveIntensity: 2.4 }), [-0.129, by - 0.028, bz + 0.245])
      for (let i = 0; i < 15; i++) { const a = -1.15 + (i / 14) * 2.3; chest.add(ball(0.013, 10), gold, [Math.sin(a) * 0.2, 1.0 - Math.cos(a) * 0.13, 0.235 + Math.cos(a) * 0.1]) }
      for (const s of [-1, 1]) chest.add(box(0.1, 0.33, 0.02, 0.01), felt, [s * 0.165, 0.83, 0.3], [-0.06, s * 0.5, s * -0.32])
      chest.add(box(0.06, 0.045, 0.02, 0.006), red, [0.215, 0.86, 0.315], [0, 0.6, 0.3])
      // Mantel über den Schultern mit Pelzkragen, Narbe, Goldzahn, Siegelringe
      const coat = std({ color: '#1a1a20', roughness: 0.9, side: T.DoubleSide }), lining = std({ color: '#7d1620', roughness: 0.6, side: T.DoubleSide })
      const cape = (r: number) => new T.CylinderGeometry(0.25 + r, 0.47 + r, 0.78, 40, 1, true, Math.PI * 0.42, Math.PI * 1.16)
      chest.add(cape(0), lining, [0, 0.67, 0]).add(cape(0.014), coat, [0, 0.67, 0])
      const fur = [soft({ color: '#6d6258' }), soft({ color: '#4a423c' })]
      for (let i = 0; i < 22; i++) { const a = Math.PI * 0.3 + (i / 21) * Math.PI * 1.4; chest.add(ball(0.072, 12), fur[i % 2], [Math.sin(a) * 0.29, 1.05 - Math.max(0, Math.cos(a)) * 0.1, Math.cos(a) * 0.27], [a, i, 0], [1, 0.85, 1]) }
      face.add(new T.CapsuleGeometry(0.0065, 0.15, 4, 8), std({ color: '#c97f76', roughness: 0.6 }), [0.168, 0.085, HR * 0.72], [0.1, 0.7, 0.25])
      face.add(box(0.022, 0.03, 0.012, 0.004), gold, [0.035, by - 0.035, bz + 0.12])
    }
    if (kind === SHERIFF) {
      const suede = std({ color: '#a87640', roughness: 0.95 }), vest = std({ color: '#3d2a1c', roughness: 0.9, side: T.DoubleSide }), hair = soft({ color: '#8d867a' })
      // Cowboyhut mit hochgebogener Krempe
      const rim = new T.RingGeometry(0.1, 0.33, 48, 6), q = rim.attributes.position as T.BufferAttribute
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setXYZ(i, x * 0.95, Math.pow(Math.abs(x) / 0.33, 2.4) * 0.14, y * 1.08) }
      rim.computeVertexNormals()
      const two = std({ color: '#a87640', roughness: 0.95, side: T.DoubleSide })
      hat.add(rim, two, [0, 0.01, 0], [0.08, 0, 0.04])
      hat.add(lathe([[0.155, 0], [0.152, 0.1], [0.135, 0.17], [0.09, 0.195], [0.04, 0.175], [0, 0.17]], 40), suede, [0, 0.005, 0], [0.08, 0, 0.04], [0.92, 1, 1.12])
      hat.add(cyl(0.158, 0.16, 0.034, 40), band, [0, 0.028, 0], [0.08, 0, 0.04], [0.92, 1, 1.12])
      // Schnauzer, Halstuch, Weste, Stern
      for (const s of [-1, 1]) face.add(ball(0.05, 16), hair, [s * 0.06, by - 0.045, bz + 0.06], [0, 0, s * -0.55], [1.5, 0.55, 0.6]).add(ball(0.034, 14), hair, [s * 0.125, by - 0.095, bz + 0.035], [0, 0, s * -1.15], [1.5, 0.5, 0.6])
      for (const s of [-1, 1]) chest.add(plume(0.028, 0.13), hair, [s * 0.04, 1.36, 0.2], [0, 0, s * 4.4])
      chest.add(new T.CylinderGeometry(0.245, 0.365, 0.46, 40, 1, true, Math.PI * 0.16, Math.PI * 1.68), vest, [0, 0.82, 0])
      chest.add(new T.ConeGeometry(0.15, 0.2, 3), band, [0, 0.95, 0.25], [Math.PI - 0.35, 0, 0], [1.1, 1, 0.35])
      const sh = new T.Shape()
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.034 : 0.075; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
      const badge = new T.ExtrudeGeometry(sh, { depth: 0.012, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 })
      chest.add(badge, gold, [0.2, 0.84, 0.3], [-0.2, 0.55, 0])
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; chest.add(ball(0.012, 10), gold, [0.2 + Math.cos(a) * 0.076, 0.84 + Math.sin(a) * 0.076, 0.31 - Math.cos(a) * 0.04]) }
      // Patronengurt
      for (let i = 0; i < 13; i++) { const a = -1.2 + (i / 12) * 2.4; chest.add(cyl(0.012, 0.012, 0.055, 8), gold, [Math.sin(a) * 0.375, 0.64, Math.cos(a) * 0.36]) }
    }
    if (kind === WIRT) {
      // Tablett mit Schnapsgläsern auf der Hand
      const silver = std({ color: '#c9ccd2', metalness: 1, roughness: 0.2 }), booze = std({ color: '#e0901c', emissive: '#b05c08', emissiveIntensity: 0.7, roughness: 0.1 })
      hold.add(cyl(0.19, 0.17, 0.014, 40), silver, [0, 0.05, 0.075], [Math.PI / 2, 0, 0])
      for (const [x, y] of [[-0.08, 0.1], [0.08, 0.1], [0, -0.03]]) hold.add(cyl(0.03, 0.023, 0.08, 18), booze, [x, y, 0.125], [Math.PI / 2, 0, 0])
      // Ärmelhalter und Nickelbrille
      for (const s of [-1, 1]) face.add(new T.TorusGeometry(0.1, 0.006, 8, 36), gold, [s * 0.092, 0.05, HR * 0.74 + 0.082], [0, s * 0.14, 0])
      // Rote Spechthaube, Schnauzbart, Schürze, Geschirrtuch
      for (let i = 0; i < 6; i++) hat.add(plume(0.045, 0.24 - i * 0.02), red, [0, -0.02, 0.1 - i * 0.045], [0.35 - i * 0.36, 0, 0])
      const hair = soft({ color: '#b8551e' })
      for (const s of [-1, 1]) face.add(ball(0.05, 16), hair, [s * 0.052, by - 0.035, bz + 0.07], [0, 0, s * -0.3], [1.25, 0.55, 0.6]).add(new T.TorusGeometry(0.03, 0.013, 8, 18, 4), hair, [s * 0.128, by - 0.02, bz + 0.055], [0, 0, s > 0 ? -2.6 : 1.74])
      const cloth = std({ color: '#f2ead8', roughness: 0.95 }), green = std({ color: '#1f5a3c', roughness: 0.85 })
      chest.add(ball(0.275, 36), green, [0, 0.71, 0.095], [0, 0, 0], [0.98, 0.72, 0.95]).add(box(0.12, 0.4, 0.022, 0.01), cloth, [0.2, 0.95, 0.17], [-0.28, 0.35, -0.12])
    }
    if (kind === CROUPIER) {
      // Grüner Blendschirm, rote Weste mit Goldknöpfen, Perlenohrringe und ein Chipschieber
      const glass = std({ color: '#1fa05a', roughness: 0.12, transparent: true, opacity: 0.82, side: T.DoubleSide }), vest = std({ color: '#9c1f24', roughness: 0.7, side: T.DoubleSide }), pearl = std({ color: '#fffaf2', roughness: 0.15 }), w = woodM()
      face.add(new T.TorusGeometry(HR * 1.0, 0.02, 10, 48), black, [0, 0.168, -0.01], [Math.PI / 2 - 0.1, 0, 0], [0.84, 0.84, 1.5])
      const rim = new T.RingGeometry(HR * 0.8, HR * 1.62, 40, 4, Math.PI * 1.08, Math.PI * 0.84)
      face.add(rim, glass, [0, 0.18, 0.0], [-Math.PI / 2 - 0.06, 0, 0])
      for (const s of [-1, 1]) face.add(ball(0.021, 16), pearl, [s * (HR + 0.004), -0.085, 0.03]).add(ball(0.0065, 8), gold, [s * (HR + 0.002), -0.06, 0.03])
      chest.add(new T.CylinderGeometry(0.235, 0.345, 0.44, 40, 1, true, Math.PI * 0.14, Math.PI * 1.72), vest, [0, 0.81, 0])
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) chest.add(ball(0.014, 12), gold, [s * 0.135, 0.71 + i * 0.09, 0.305 - i * 0.022])
      hold.add(cyl(0.009, 0.009, 0.62, 12), w, [0, 0.1, 0.06], [0.5, 0, 0]).add(box(0.17, 0.045, 0.014, 0.005), w, [0, 0.37, 0.21], [0.5, 0, 0])
      for (let i = 0; i < 4; i++) hat.add(plume(0.026, 0.17 - i * 0.02), i % 2 ? std({ color: '#2f86c0', roughness: 0.35 }) : std({ color: '#171b2c', roughness: 0.6 }), [0, 0.0, -0.03 - i * 0.035], [-0.75 - i * 0.25, 0, 0])
    }
    hat.build(this.crest)
    const f = new T.Group(), c = new T.Group()
    face.build(f); chest.build(c); hold.build(this.prop)
    this.head.add(f); this.body.add(c)
    if (kind === BANK || kind === WIRT || kind === CROUPIER) this.L.hand.add(this.prop)
  }
  /** Was die Figur trägt (Koffer) */
  private prop = new T.Group()
  walking = false

  // ---------- Schrotflinte ----------
  private gun: T.Group | null = null
  private kickback = new Spring(120, 9)
  armed = false
  arm(on: boolean) {
    this.armed = on
    this.drawT = this.smokeT = 0
    if (on && !this.gun && this.kind === SHERIFF) this.revolver()
    if (on && !this.gun) {
      const k = new Kit(), w = woodM(), steel = std({ color: '#3a3d45', metalness: 0.85, roughness: 0.3 }), br = std({ color: '#d4a040', metalness: 1, roughness: 0.25 })
      for (const s of [-1, 1]) k.add(cyl(0.023, 0.023, 0.56, 20), steel, [s * 0.023, 0.02, 0.36], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.0225, 0.006, 8, 20), br, [s * 0.023, 0.02, 0.64]).add(cyl(0.017, 0.017, 0.01, 16), std({ color: '#050505' }), [s * 0.023, 0.02, 0.641], [Math.PI / 2, 0, 0])
      k.add(box(0.075, 0.085, 0.17, 0.02), br, [0, 0.008, 0.04]).add(box(0.072, 0.05, 0.22, 0.022), w, [0, -0.022, 0.25])
      k.add(box(0.05, 0.085, 0.24, 0.022), w, [0, -0.04, -0.13], [0.28, 0, 0]).add(new T.TorusGeometry(0.03, 0.006, 8, 18), br, [0, -0.055, 0.02], [0, Math.PI / 2, 0])
      for (const s of [-1, 1]) k.add(box(0.012, 0.035, 0.016, 0.004), steel, [s * 0.02, 0.06, -0.03], [-0.5, 0, 0])
      this.gun = new T.Group()
      k.build(this.gun)
      this.body.add(this.gun)
    }
    if (on) this.gun!.scale.setScalar(0.01)
    if (this.gun) this.gun.visible = on
  }
  /** Sechsschüssiger Revolver: Trommel dreht sich, Hahn spannt sich */
  private revolver() {
    const steel = std({ color: '#565b66', metalness: 0.95, roughness: 0.22 }), dark = std({ color: '#22242a', metalness: 0.8, roughness: 0.35 }), br = std({ color: '#d4a040', metalness: 1, roughness: 0.25 }), grip = woodM(), hole = std({ color: '#050505' })
    const k = new Kit(), d = new Kit(), h = new Kit()
    k.add(cyl(0.026, 0.03, 0.36, 24), steel, [0, 0.055, 0.29], [Math.PI / 2, 0, 0]).add(cyl(0.0175, 0.0175, 0.01, 18), hole, [0, 0.055, 0.467], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.0245, 0.0065, 10, 26), br, [0, 0.055, 0.465])
    k.add(cyl(0.012, 0.012, 0.28, 12), dark, [0, 0.016, 0.25], [Math.PI / 2, 0, 0]).add(box(0.01, 0.026, 0.035, 0.004), br, [0, 0.092, 0.44]).add(box(0.032, 0.022, 0.2, 0.008), steel, [0, 0.083, 0.06])
    k.add(box(0.044, 0.05, 0.07, 0.012), steel, [0, 0.0, -0.035]).add(box(0.044, 0.1, 0.035, 0.012), steel, [0, 0.04, -0.045]).add(box(0.036, 0.026, 0.2, 0.01), steel, [0, -0.022, 0.05])
    k.add(new T.TorusGeometry(0.036, 0.0065, 8, 22), br, [0, -0.05, 0.005], [0, Math.PI / 2, 0]).add(box(0.009, 0.036, 0.011, 0.003), dark, [0, -0.045, 0.004], [0.25, 0, 0])
    k.add(new T.CapsuleGeometry(0.031, 0.1, 8, 18), grip, [0, -0.07, -0.085], [0.5, 0, 0], [0.85, 1, 1.15]).add(ball(0.034, 18), br, [0, -0.135, -0.122], [0, 0, 0], [0.9, 0.5, 1.15])
    d.add(cyl(0.056, 0.056, 0.105, 30), steel, [0, 0, 0], [Math.PI / 2, 0, 0]).add(cyl(0.014, 0.014, 0.112, 14), dark, [0, 0, 0], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; d.add(cyl(0.0135, 0.0135, 0.112, 14), i ? br : hole, [Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0], [Math.PI / 2, 0, 0]).add(cyl(0.011, 0.011, 0.075, 12), dark, [Math.cos(a + 0.52) * 0.055, Math.sin(a + 0.52) * 0.055, 0.018], [Math.PI / 2, 0, 0]) }
    h.add(box(0.015, 0.055, 0.018, 0.005), dark, [0, 0.026, 0]).add(box(0.022, 0.013, 0.034, 0.005), dark, [0, 0.054, -0.012], [0.35, 0, 0])
    this.gun = new T.Group()
    k.build(this.gun); d.build(this.drum); h.build(this.hammer)
    this.drum.position.set(0, 0.04, 0.045); this.hammer.position.set(0, 0.07, -0.05)
    this.gun.add(this.drum, this.hammer)
    this.body.add(this.gun)
  }
  private drum = new T.Group()
  private hammer = new T.Group()
  private drawT = 0
  private smokeT = 0
  private cocked = 0
  private turnTo = 0
  /** Hahn spannen: Die Trommel dreht sich eine Kammer weiter */
  cock() { this.cocked = 1; this.turnTo += Math.PI / 3 }
  recoil() { this.kickback.kick(this.kind === SHERIFF ? 15 : 9); this.squash.kick(-3); this.cocked = 0; if (this.kind === SHERIFF) this.smokeT = 0.001 }
  muzzle() { return this.gun!.localToWorld(this.kind === SHERIFF ? v(0, 0.055, 0.49) : v(0, 0.02, 0.7)) }
  /** Wo etwas zwischen beiden Flügeln liegt */
  holdWorld() { return this.handWorld().lerp(this.L.hand.getWorldPosition(v(0, 0, 0)), 0.5) }

  // ---------- Getroffen ----------
  /** Sekunden seit dem Treffer, 0 = nichts */
  hit = 0
  blast() { this.hit = 0.001; this.shed = 34; this.soot(true) }
  /** Verkohlt: alles schwarz bis auf die Augen */
  soot(on: boolean) {
    const eyes = new Set<T.Object3D>()
    this.eyes.forEach((e) => [e.up.parent!].forEach((g) => g.traverse((o) => { if (o !== e.up && o !== e.low) eyes.add(o) })))
    this.body.traverse((o) => {
      const m = o as T.Mesh
      if (!m.isMesh || eyes.has(o) || o.parent === this.gun || o.parent === this.drum || o.parent === this.hammer) return
      m.userData.clean ??= m.material
      m.material = on ? COAL : m.userData.clean
    })
  }

  set(m: Mood) {
    if (m === this.mood) return
    this.mood = m
    this.since = 0
    if (m === 'cheer') { this.squash.kick(-3.2); this.shed = 5 }
    if (m === 'sad') { this.squash.kick(-2.4); this.shed = 9 }
    if (m === 'wave') this.hop.kick(2.2)
  }
  throwChips() { this.act = { kind: 'throw', t: 0 } }
  buzz() { this.act = { kind: 'buzz', t: 0 }; this.shed = 3 }
  fly() { if (!this.flying && !this.gone) { this.flying = 0.001; this.shed = 16 } }
  back() { this.hit = 0; this.arm(false); this.soot(false); this.flying = 0; this.gone = false; this.root.visible = true; this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this.body.rotation.set(0, 0, 0) }
  handWorld() { return this.R.hand.getWorldPosition(v(0, 0, 0)) }
  headWorld() { return this.head.getWorldPosition(v(0, 0, 0)) }

  update(dt: number, t: number) {
    if (this.gone) return
    this.since += dt
    const p = t + this.phase, s = this.since, m = this.mood
    let lean = 0.07, bob = 0, speed = 8, jaw = 0.02, lidUp = 0.26, lidLow = 0.08, angry = 0, roll = 0, big = 1, fan = 0.12, spread = 0.2, raiseL = 0, raiseR = 0
    let saccade = 1, nod = 0, kick = Math.sin(p * 1.5) * 0.12, shiver = 0
    const l = v(0.25, 0.8 + Math.sin(p * 1.8) * 0.004, 0.45), r = v(-0.25, 0.8 + Math.sin(p * 1.8) * 0.004, 0.45)
    switch (m) {
      case 'idle': {
        // kleine Marotten zwischendurch
        const q = this.quirk
        q.t += dt; q.next -= dt
        if (q.next < 0) { q.kind = Math.floor(Math.random() * 4); q.t = 0; q.next = 5 + Math.random() * 8 }
        if (q.kind === 0 && q.t < 0.8) { shiver = Math.sin(q.t / 0.8 * Math.PI); big = 1 + shiver * 0.07; lidUp = 0.9 } // aufplustern
        if (q.kind === 1 && q.t < 1.5) { r.set(-0.12, 1.16 + Math.sin(q.t * 22) * 0.03, 0.22); raiseR = 1; roll = 0.35; lidUp = 0.75 } // kratzen
        if (q.kind === 2 && q.t < 1.3) jaw = Math.sin((q.t / 1.3) * Math.PI) * 0.75, nod = -jaw * 0.35, lidUp = 0.3 + jaw // gähnen
        if (q.kind === 3 && q.t < 1.2) { l.y += Math.max(0, Math.sin(q.t * 16)) * 0.05; spread = 0.3 } // trommeln
        break
      }
      case 'think':
        r.set(-0.07 + Math.sin(p * 2) * 0.012, 1.05 + Math.abs(Math.sin(p * 5.5)) * 0.03, 0.4); raiseR = 1
        roll = 0.24; nod = -0.12; lidUp = 0.34; lidLow = 0.2; jaw = Math.max(0, Math.sin(p * 11)) * 0.07 * (Math.sin(p * 0.9) > 0 ? 1 : 0); kick = Math.sin(p * 5) * 0.3
        break
      case 'nervous':
        l.set(0.09 + Math.sin(p * 13) * 0.02, 0.83, 0.47); r.set(-0.09 + Math.cos(p * 12) * 0.02, 0.83, 0.47)
        shiver = 0.5; lidUp = 0.02; lidLow = 0; jaw = Math.abs(Math.sin(p * 17)) * 0.07; saccade = 3; big = 0.965; kick = Math.sin(p * 14) * 0.2
        break
      case 'cheer': {
        const j = Math.abs(Math.sin(s * 7.4)), f = Math.sin(s * 22)
        l.set(0.52, 1.32 + f * 0.2, 0.06); r.set(-0.52, 1.32 + f * 0.2, 0.06)
        raiseL = raiseR = 1; spread = 0.42; bob = j * 0.2; jaw = 0.35 + Math.abs(Math.sin(s * 11)) * 0.4; speed = 26; fan = 1; nod = -0.2; lidUp = 0.02; lidLow = 0.5; kick = Math.sin(s * 15) * 0.8; lean = -0.05
        break
      }
      case 'sad':
        lean = s < 0.5 ? -0.12 : 0.24; nod = s < 0.5 ? -0.2 : 0.42; big = s < 0.5 ? 1.05 : 0.93; jaw = s < 0.7 ? 0.5 : 0.05; lidUp = s < 0.5 ? 0 : 1.05; lidLow = 0.18; fan = 0; saccade = 0
        if (s < 1.9) { l.set(0.17, 1.28, 0.2); r.set(-0.17, 1.28, 0.2); raiseL = raiseR = 1; speed = 14 } else { l.set(0.2, 0.8, 0.46); r.set(-0.2, 0.8, 0.46) }
        angry = -0.5; kick = 0
        break
      case 'hot':
        // Heiße Kartoffel: von Flügel zu Flügel jonglieren, bloß weg damit
        l.set(0.11, 0.97 + Math.sin(p * 15) * 0.05, 0.5); r.set(-0.11, 0.97 - Math.sin(p * 15) * 0.05, 0.5); raiseL = raiseR = 0.35
        speed = 26; spread = 0.4; shiver = 1; lidUp = -0.1; lidLow = 0; jaw = 0.45 + Math.abs(Math.sin(p * 19)) * 0.45; saccade = 3; angry = -0.5; big = 1.04; kick = Math.sin(p * 21) * 0.7; bob = Math.abs(Math.sin(p * 10)) * 0.04; fan = 0.8
        break
      case 'ready': r.set(-0.02, 1.0 + Math.sin(p * 7) * 0.014, 0.5); raiseR = 0.2; lean = 0.2; angry = 0.65; lidUp = 0.62; lidLow = 0.34; saccade = 0; kick = Math.sin(p * 9) * 0.12; break
      case 'wave':
        r.set(-0.46 + Math.sin(s * 13) * 0.13, 1.34, 0.18); raiseR = 1; spread = 0.4; jaw = 0.25 + Math.abs(Math.sin(s * 9)) * 0.3; speed = 14; lidLow = 0.35; bob = Math.abs(Math.sin(s * 6)) * 0.05; fan = 0.7
        if (s > 2.3) this.mood = 'idle'
        break
    }
    if (this.act) {
      this.act.t += dt
      const a = this.act.t
      if (this.act.kind === 'throw') {
        if (a < 0.17) { r.set(-0.34, 1.08, 0.02); lean = -0.06 } else { r.set(-0.08, 1.04, 0.57); lean = 0.24 }
        raiseR = 0.5; speed = 22; lidLow = 0.4; spread = a < 0.17 ? 0 : 0.45
        if (a > 0.65) this.act = null
      } else {
        if (a < 0.09) r.set(-0.02, 1.3, 0.36)
        else r.set(-0.02, 0.83, 0.54)
        if (a > 0.09 && a - dt <= 0.09) this.squash.kick(-3)
        lean = 0.32; jaw = 0.8; speed = 32; lidUp = 0
        if (a > 0.8) this.act = null
      }
    }
    if (this.kind === DON || this.kind === SHERIFF) { angry = 0.8; lidUp = Math.max(lidUp, this.kind === DON ? 0.6 : 0.48); lidLow = Math.max(lidLow, 0.28) }
    if (this.walking) { kick = Math.sin(p * 13) * 0.75; bob = Math.abs(Math.sin(p * 13)) * 0.045; roll = Math.sin(p * 6.5) * 0.12; saccade = 0.6 }
    if (this.armed) { l.set(0.0, 0.95, 0.5); r.set(-0.15, 0.94, 0.27); raiseL = raiseR = 0.25; spread = 0.08; speed = 20; lean = 0.06; angry = 0.75; lidUp = 0.6; lidLow = 0.36; saccade = 0; nod = 0; jaw = 0.02; if (!this.walking) { roll = 0; kick = 0 } }
    if (this.armed && this.kind === SHERIFF) {
      // Ziehen und drehen, zielen, nach dem Schuss den Rauch wegpusten
      this.drawT += dt
      if (this.smokeT) this.smokeT += dt
      const blow = this.smokeT > 1.5 && this.smokeT < 7
      l.set(0.33, 0.74, 0.26); raiseL = 0.1; r.set(-0.15, this.drawT < 0.85 ? 0.86 : blow ? 0.95 : 1.0, 0.4); raiseR = 0.2
      if (blow) { jaw = this.smokeT > 2.6 && this.smokeT < 4 ? 0.3 : 0.05; nod = 0.12; lidUp = 0.75 }
    }
    if (this.hit) {
      const was = this.hit
      this.hit += dt
      if (this.hit < 1.5) { const f = Math.sin(this.hit * 34); l.set(0.5, 1.25 + f * 0.25, 0.1); r.set(-0.5, 1.25 - f * 0.25, 0.1); raiseL = raiseR = 1; speed = 36; spread = 0.45; jaw = 0.95; lidUp = -0.1; lidLow = 0; kick = Math.sin(this.hit * 28); saccade = 0; lean = 0 }
      else if (this.hit < 5) { l.set(0.24, 0.8, 0.44); r.set(-0.24, 0.8, 0.44); raiseL = raiseR = 0; lidUp = 0; lidLow = 0; jaw = this.hit > 2.7 && this.hit < 3.2 ? 0.8 : 0.04; saccade = 0; lean = 0.03; nod = 0; angry = -0.3; shiver = this.hit < 2.6 ? 1 : 0 }
      if (was < 2.1 && this.hit >= 2.1) { this.squash.kick(-5); this.shed = 6 }
      if (this.hit > 5) this.hit = 0
    }
    if (this.flying) {
      this.flying += dt
      const f = Math.sin(this.flying * 30)
      l.set(0.56, 1.08 + f * 0.36, 0.02); r.set(-0.56, 1.08 + f * 0.36, 0.02)
      raiseL = raiseR = 1; speed = 40; spread = 0.45; jaw = 0.6 + Math.sin(this.flying * 24) * 0.22; lidUp = -0.1; lidLow = 0; angry = -0.4; nod = -0.1; lean = 0.3; kick = Math.sin(this.flying * 26) * 1.1; saccade = 4; fan = 0.35
      if (Math.random() < dt * 9) this.shed = 1
    }
    const e = (k: number) => 1 - Math.exp(-dt * k)
    // Der Pleitegeier guckt immer etwas müde auf fremde Chips
    if (this.kind === GEIER && (m === 'idle' || m === 'think')) { lidUp += 0.22; nod += 0.08 }

    // Körper: Hüpfen, Stauchen, Atmen, Zittern
    const y = this.hop.step(bob, dt)
    const sq = this.squash.step(0, dt) * 0.09 + Math.sin(p * 1.8) * 0.007 + (y - bob) * 0.12
    const cb = this.body.scale
    const g = (cb.y + (big - cb.y) * e(9))
    cb.set(g * (1 - sq * 0.6), g * (1 + sq), g * (1 - sq * 0.6))
    this.body.position.set(Math.sin(p * 71) * 0.004 * shiver, Math.max(-0.03, y) + (1 - g) * 0.5, Math.cos(p * 63) * 0.003 * shiver)
    this.body.rotation.x += (lean - this.body.rotation.x) * e(8)
    this.body.rotation.z += (Math.sin(p * 0.7) * 0.02 - this.body.rotation.z) * e(5)
    this.L.goal.copy(l); this.R.goal.copy(r)
    this.L.spread = this.R.spread = spread
    this.lift.l += (raiseL - this.lift.l) * e(14); this.lift.r += (raiseR - this.lift.r) * e(14)
    this.L.step(dt, speed, this.lift.l); this.R.step(dt, speed, this.lift.r)
    this.legs.forEach((x, i) => { x.rotation.x += ((i ? kick : -kick) - 0.12 - x.rotation.x) * e(16) })

    if (this.gun?.visible) {
      const k = this.kickback.step(0, dt)
      if (this.kind === SHERIFF) {
        const blow = this.smokeT > 1.5 && this.smokeT < 7, spin = this.drawT < 0.85 ? (1 - Math.pow(1 - this.drawT / 0.85, 2)) * Math.PI * 6 : 0
        this.aimX += ((blow ? -1.35 : 0) - this.aimX) * e(10)
        this.gun.scale.setScalar(this.gun.scale.x + (0.72 - this.gun.scale.x) * e(14))
        const hand = this.body.worldToLocal(this.handWorld())
        this.gun.position.set(hand.x + 0.005, hand.y + 0.075 + k * 0.05, hand.z + 0.06 - k * 0.05)
        this.gun.rotation.x = this.aimX - spin - Math.max(-0.1, k) * 1.5
        this.hammer.rotation.x += (this.cocked * -0.85 - this.hammer.rotation.x) * e(this.cocked ? 14 : 60)
        this.drum.rotation.z += (this.turnTo - this.drum.rotation.z) * e(11)
      } else {
      this.gun.scale.setScalar(this.gun.scale.x + ((this.kind >= BANK ? 0.78 : 1) - this.gun.scale.x) * e(12))
      this.gun.position.set(-0.1, 0.96 + k * 0.1, 0.3 - k * 0.16)
      this.gun.rotation.x = -k * 0.7
      }
    }

    // Vogelkopf: ruckt von Blickpunkt zu Blickpunkt, hält still, ruckt weiter
    this.root.updateWorldMatrix(true, false)
    const local = this.body.worldToLocal(this.look.clone()).sub(this.neck.position)
    const yaw = T.MathUtils.clamp(Math.atan2(local.x, Math.max(0.05, local.z)), -1.25, 1.25), pitch = T.MathUtils.clamp(-Math.atan2(local.y - this.head.position.y, Math.hypot(local.x, local.z)), -0.45, 0.5)
    this.goal.next -= dt * Math.max(0.6, saccade)
    if (this.goal.next < 0 || Math.abs(yaw - this.goal.yaw) > 0.7) {
      const j = m === 'think' ? 0.4 : saccade > 1 ? 0.35 : 0.1
      this.goal = { yaw: yaw + (saccade ? (Math.random() - 0.5) * j * 2 : 0), pitch: pitch + (saccade ? (Math.random() - 0.5) * j * 0.6 : 0) - (m === 'think' ? 0.12 : 0), tilt: saccade ? (Math.random() - 0.5) * 0.42 : 0, next: 0.5 + Math.random() * 1.5 }
    }
    this.yaw += (this.goal.yaw - this.yaw) * e(15)
    this.pitch += (this.goal.pitch + nod - this.pitch) * e(11)
    this.tilt += (this.goal.tilt + roll - this.tilt) * e(12)
    // Eulen können das: voller Kreis beim Jubeln
    if (this.kind === EULE && m === 'cheer') this.spin += dt * 9
    else if (this.spin) { const full = Math.ceil(this.spin / 6.2832) * 6.2832; this.spin += (full - this.spin) * e(9); if (full - this.spin < 0.01) this.spin = 0 }
    const long = this.kind === FLAMINGO
    this.neck.rotation.set(long ? this.pitch * 0.35 + lean * 0.4 + (m === 'sad' ? 0.35 : 0) : 0, long ? this.yaw * 0.5 : 0, long ? this.tilt * 0.6 + Math.sin(p * 1.1) * 0.05 + (m === 'cheer' ? Math.sin(s * 11) * 0.3 : 0) : 0)
    this.head.rotation.set(this.pitch * (long ? 0.75 : 1) - lean * 0.6, this.yaw * (long ? 0.5 : 1) + this.spin, this.tilt * (long ? 0.5 : 1), 'YXZ')

    // Kopfschmuck und Kehllappen schwingen nach
    const vy = (this.yaw - this.prev.yaw) / dt, vp = (this.pitch - this.prev.pitch) / dt
    this.prev = { yaw: this.yaw, pitch: this.pitch }
    const wz = this.wobZ.step(T.MathUtils.clamp(vy * 0.08, -0.5, 0.5), dt), wx = this.wobX.step(T.MathUtils.clamp(-vp * 0.07 - (y - bob) * 2.5, -0.5, 0.5), dt)
    // Der Kakadu stellt die Haube auf, sobald es spannend wird
    this.hood += ((this.kind !== KAKADU ? 0 : m === 'idle' || m === 'sad' ? -0.75 : 0.12) - this.hood) * e(10)
    this.crest.rotation.set(this.hood + wx + (m === 'sad' && s > 0.5 ? -0.5 : 0) + (m === 'nervous' ? 0.15 : 0), 0, wz)
    this.crest.scale.y += ((m === 'cheer' || this.flying ? 1.25 : m === 'sad' ? 0.75 : 1) - this.crest.scale.y) * e(8)
    this.dangle.rotation.set(wx * 1.4 - this.pitch * 0.7, 0, wz * 1.5)
    this.jaw.rotation.x += (Math.max(0, jaw) * (this.kind === TUKAN ? 0.6 : 0.85) - this.jaw.rotation.x) * e(28)

    this.fanOpen += (fan - this.fanOpen) * e(m === 'cheer' ? 7 : 4)
    this.fan.forEach((f, i) => {
      const a = (i - 6) / 6
      f.rotation.set(-0.16 - (1 - this.fanOpen) * 0.42 + Math.sin(p * 18 + i) * 0.012 * this.fanOpen, 0, -a * (0.2 + this.fanOpen * 1.42))
      f.scale.setScalar(0.74 + this.fanOpen * 0.4)
    })

    // Augen
    this.blink -= dt
    if (this.blink < -0.12) this.blink = Math.random() < 0.2 ? 0.14 : 1.4 + Math.random() * 3.4
    const shut = this.blink < 0
    const px = T.MathUtils.clamp((yaw - this.yaw) * 0.9, -0.42, 0.42) + (m === 'think' ? Math.sin(p * 1.3) * 0.38 : 0), py = T.MathUtils.clamp((pitch - this.pitch) * 0.7, -0.32, 0.32) - (m === 'think' ? 0.34 : 0)
    const ps = m === 'nervous' || this.flying ? 0.62 : m === 'cheer' || m === 'wave' ? 1.14 : 1
    this.eyes.forEach((x, i) => {
      const sd = i ? 1 : -1
      x.ball.rotation.set(x.ball.rotation.x + (py - x.ball.rotation.x) * e(22), x.ball.rotation.y + (px - sd * 0.1 - x.ball.rotation.y) * e(22), 0)
      const pz = x.pupil.scale.x + (ps - x.pupil.scale.x) * e(12)
      x.pupil.scale.set(pz, pz, 1)
      // Lider sind Halbkugeln: 0 = offen (nach hinten gedreht), 1.57 = zu
      const a = -0.95 + (shut ? 1.5 : lidUp), b = Math.PI + 0.98 - (shut ? 0.85 : lidLow)
      x.up.rotation.x += (a - x.up.rotation.x) * e(34)
      x.up.rotation.z += (sd * angry * 0.55 - x.up.rotation.z) * e(14)
      if (x.low.rotation.x === 0) x.low.rotation.x = b
      x.low.rotation.x += (b - x.low.rotation.x) * e(30)
    })
  }
  private lift = { l: 0, r: 0 }
  private aimX = 0
}
