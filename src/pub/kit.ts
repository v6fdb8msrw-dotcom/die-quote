import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** Werkzeugkasten: selbst gezeichnete Texturen und ein Baukasten, der Teile je Material zusammenfasst. */

export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, color = true): T.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  if (color) t.colorSpace = T.SRGBColorSpace
  return t
}
/** Graustufen-Partner einer Farbtextur: macht aus der Zeichnung Glanzunterschiede (dunkle Fugen matt, helle Flächen glatter) */
export function gloss(src: T.CanvasTexture, lo: number, hi: number, wear = 0, seed = 6): T.CanvasTexture {
  const c = src.image as HTMLCanvasElement
  const t = canvasTex(c.width, c.height, (g, w, h) => {
    g.drawImage(c, 0, 0)
    const d = g.getImageData(0, 0, w, h), a = d.data, r = rng(seed)
    let top = 1
    for (let i = 0; i < a.length; i += 4) top = Math.max(top, a[i] + a[i + 1] + a[i + 2])
    for (let i = 0; i < a.length; i += 4) { const k = 255 * (hi + (lo - hi) * Math.pow((a[i] + a[i + 1] + a[i + 2]) / top, 0.8)); a[i] = a[i + 1] = a[i + 2] = k }
    g.putImageData(d, 0, 0)
    // Abgewetzte und verschmierte Stellen
    for (let i = 0; i < wear; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 120, m = g.createRadialGradient(x, y, 0, x, y, q); const v = r() > 0.5 ? 255 : 40; m.addColorStop(0, `rgba(${v},${v},${v},${0.05 + r() * 0.13})`); m.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = m; g.fillRect(x - q, y - q, q * 2, q * 2) }
  }, false)
  return t
}
/** Material mit Relief und Glanzverteilung aus der eigenen Zeichnung */
export const rich = (map: T.CanvasTexture, bump: number, lo: number, hi: number, more: T.MeshPhysicalMaterialParameters = {}, wear = 14) => {
  const p = { map, bumpMap: map, bumpScale: bump, roughnessMap: gloss(map, lo, hi, wear), roughness: 1, ...more }
  return 'clearcoat' in more || 'sheen' in more ? new T.MeshPhysicalMaterial(p) : new T.MeshStandardMaterial(p)
}
/** Leder: feine Narbung aus unregelmäßigen Zellen */
export const leather = (base: string, seed = 12) => canvasTex(512, 512, (g, w, h) => {
  const r = rng(seed)
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 5200; i++) {
    const x = r() * w, y = r() * h, q = 3 + r() * 6
    g.strokeStyle = `rgba(0,0,0,${0.1 + r() * 0.22})`; g.lineWidth = 0.8 + r(); g.beginPath(); g.ellipse(x, y, q, q * (0.6 + r() * 0.4), r() * 3, 0, 7); g.stroke()
    g.fillStyle = `rgba(255,220,190,${r() * 0.05})`; g.fill()
  }
  for (let i = 0; i < 40; i++) { let x = r() * w, y = r() * h; g.strokeStyle = `rgba(255,210,170,${r() * 0.12})`; g.lineWidth = 0.7 + r(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += (r() - 0.5) * 50, y += (r() - 0.5) * 50); g.stroke() }
})
/** Strukturputz bzw. Damasttapete */
export const plaster = (base: string, seed = 8) => canvasTex(1024, 1024, (g, w, h) => {
  const r = rng(seed)
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, q = 60 + r() * 190, m = g.createRadialGradient(x, y, 0, x, y, q), v = r() > 0.5; m.addColorStop(0, v ? `rgba(255,240,210,${r() * 0.1})` : `rgba(70,40,15,${r() * 0.13})`); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(x - q, y - q, q * 2, q * 2) }
  g.lineCap = 'round'
  for (let i = 0; i < 5200; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 8 + r() * 26; g.strokeStyle = r() > 0.5 ? `rgba(255,250,235,${r() * 0.16})` : `rgba(60,40,20,${r() * 0.12})`; g.lineWidth = 1.5 + r() * 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.5) * l * 1.6, y + Math.sin(a + 0.5) * l * 1.6); g.stroke() }
})
export const damask = (base: string, ink: string) => canvasTex(512, 512, (g, w, h) => {
  const r = rng(23)
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  const motif = (x: number, y: number) => {
    g.save(); g.translate(x, y); g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 3
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(0, -92); g.bezierCurveTo(s * 34, -62, s * 40, -24, 0, 4); g.bezierCurveTo(s * 12, -24, s * 10, -58, 0, -92); g.fill()
      g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(s * 66, 6, s * 74, -46, s * 40, -58); g.bezierCurveTo(s * 58, -30, s * 34, -8, 0, 14); g.fill()
      g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(s * 46, 30, s * 62, 62, s * 34, 80); g.bezierCurveTo(s * 40, 56, s * 22, 42, 0, 22); g.fill()
      g.beginPath(); g.arc(s * 58, 22, 7, 0, 7); g.fill()
    }
    g.beginPath(); g.moveTo(0, 26); g.lineTo(9, 62); g.lineTo(0, 98); g.lineTo(-9, 62); g.fill()
    g.restore()
  }
  for (const [x, y] of [[128, 128], [384, 384]]) for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) motif(x + ox, y + oy)
  // Gewebe
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.045})` : `rgba(0,0,0,${r() * 0.1})`; const v = r() > 0.5; g.fillRect(r() * w, r() * h, v ? 1 : 7, v ? 7 : 1) }
})
const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`

function grain(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, hue: number, light: number, dens = 1) {
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  for (let i = 0; i < h * 0.55 * dens; i++) {
    const yy = y + r() * h
    const amp = 1 + r() * 4
    g.strokeStyle = hsl(hue - 4 + r() * 8, 45, light * (0.55 + r() * 0.75), 0.1 + r() * 0.22)
    g.lineWidth = 0.5 + r() * 1.6
    g.beginPath()
    const ph = r() * 9
    for (let xx = x; xx <= x + w; xx += 24) g.lineTo(xx, yy + Math.sin(xx * 0.011 + ph) * amp)
    g.stroke()
  }
  if (r() < 0.55) {
    const kx = x + r() * w, ky = y + h * (0.3 + r() * 0.4)
    for (let k = 7; k > 0; k--) {
      g.strokeStyle = hsl(hue - 4, 50, light * 0.4, 0.28)
      g.beginPath()
      g.ellipse(kx, ky, k * 4.2, k * 1.7, 0, 0, 7)
      g.stroke()
    }
  }
  g.restore()
}
/** Dielenboden: breite Eichenbretter mit versetzten Stößen */
export const planks = (hue: number, light: number, rows = 8, seed = 7) => canvasTex(2048, 1024, (g, w, h) => {
  const r = rng(seed)
  const rh = h / rows
  for (let i = 0; i < rows; i++) {
    let x = -r() * 700
    while (x < w) {
      const len = 640 + r() * 620
      const l = light * (0.78 + r() * 0.42)
      g.fillStyle = hsl(hue + r() * 6 - 3, 42 + r() * 10, l)
      g.fillRect(x, i * rh, len, rh)
      grain(g, x, i * rh, len, rh, r, hue, l * 1.1, 1.4)
      for (let k = 0; k < len * 0.5; k++) { g.fillStyle = hsl(hue - 4, 50, l * 0.3, 0.1 + r() * 0.26); g.fillRect(x + r() * len, i * rh + r() * rh, 4 + r() * 20, 0.8) }
      g.fillStyle = 'rgba(12,6,2,.75)'
      g.fillRect(x, i * rh, 2.5, rh)
      g.fillStyle = 'rgba(20,10,4,.8)'
      for (const yy of [0.2, 0.8]) { g.beginPath(); g.arc(x + 12, (i + yy) * rh, 2.4, 0, 7); g.fill() }
      x += len
    }
    g.fillStyle = 'rgba(10,5,2,.8)'
    g.fillRect(0, i * rh, w, 3)
  }
})
export const wood = (hue: number, light: number, seed = 3) => canvasTex(1024, 512, (g, w, h) => {
  const r = rng(seed)
  g.fillStyle = hsl(hue, 46, light)
  g.fillRect(0, 0, w, h)
  // breite Farbbänder, Maserung, dann kurze Poren
  for (let i = 0; i < 26; i++) { const y = r() * h, q = 14 + r() * 50, a = g.createLinearGradient(0, y - q, 0, y + q), c = r() > 0.5 ? hsl(hue + 5, 55, light * 1.6, 0.2) : hsl(hue - 4, 50, light * 0.35, 0.3); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(0.5, c); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(0, y - q, w, q * 2) }
  grain(g, 0, 0, w, h, r, hue, light, 1.5)
  for (let i = 0; i < 2600; i++) { g.fillStyle = hsl(hue - 4, 50, light * 0.3, 0.12 + r() * 0.3); g.fillRect(r() * w, r() * h, 5 + r() * 26, 0.7 + r() * 0.9) }
})
export const speckle = (base: string, amount: number, seed = 5, size = 512) => canvasTex(size, size, (g, w, h) => {
  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  const r = rng(seed)
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * amount})` : `rgba(0,0,0,${r() * amount})`
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
})
export const bricks = () => canvasTex(1024, 1024, (g, w, h) => {
  const r = rng(11)
  g.fillStyle = '#4a3f36'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,240,220,${r() * 0.12})` : `rgba(0,0,0,${r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2) }
  for (let y = 0; y < 12; y++) for (let x = -1; x < 6; x++) {
    const X = x * 186 + (y % 2) * 92 + 8, Y = y * 85.4 + 8, W = 170, H = 69, l = 25 + r() * 15, hue = 8 + r() * 13, sat = 34 + r() * 20
    g.save(); g.beginPath(); g.roundRect(X + r() * 5, Y + r() * 5, W - r() * 6, H - r() * 6, [6 + r() * 12, 6 + r() * 12, 6 + r() * 12, 6 + r() * 12]); g.clip()
    g.fillStyle = hsl(hue, sat, l); g.fillRect(X, Y, W + 9, H + 9)
    for (let i = 0; i < 150; i++) { const q = 1 + r() * 7; g.fillStyle = r() > 0.55 ? hsl(hue + 6, sat, l + 13, r() * 0.35) : hsl(hue, sat, l * 0.4, r() * 0.45); g.beginPath(); g.ellipse(X + r() * W, Y + r() * H, q * 1.6, q, r() * 3, 0, 7); g.fill() }
    // Kanten: oben Licht, unten Ruß
    const a = g.createLinearGradient(0, Y, 0, Y + H); a.addColorStop(0, 'rgba(255,225,190,.2)'); a.addColorStop(0.16, 'rgba(255,225,190,0)'); a.addColorStop(0.78, 'rgba(0,0,0,0)'); a.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = a; g.fillRect(X, Y, W + 9, H + 9)
    g.restore()
  }
})

export const std = (p: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ roughness: 0.7, ...p })
export const box = (w: number, h: number, d: number, r = 0.015) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
export const cyl = (a: number, b: number, h: number, s = 24) => new T.CylinderGeometry(a, b, h, s)
export const ball = (r: number, s = 28) => new T.SphereGeometry(r, s, Math.ceil(s * 0.7))
export const lathe = (pts: [number, number][], s = 32) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), s)
/** Textur auf einer Geometrie wiederholen */
export function uv(g: T.BufferGeometry, u: number, v: number) {
  const a = g.attributes.uv
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v)
  return g
}

type V3 = [number, number, number]
/** Sammelt Teile und verschmilzt sie je Material zu einem Mesh (wenig Zeichenaufrufe). */
export class Kit {
  private parts = new Map<T.Material, T.BufferGeometry[]>()
  add(geo: T.BufferGeometry, mat: T.Material, p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], s: V3 | number = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    const sc = typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s)
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...rot)), sc))
    const l = this.parts.get(mat)
    if (l) l.push(g)
    else this.parts.set(mat, [g])
    return this
  }
  build(into: T.Object3D, cast = true, receive = true) {
    for (const [m, gs] of this.parts) {
      const mesh = new T.Mesh(mergeGeometries(gs)!, m)
      mesh.castShadow = cast
      mesh.receiveShadow = receive
      into.add(mesh)
    }
    this.parts.clear()
    return into
  }
}
