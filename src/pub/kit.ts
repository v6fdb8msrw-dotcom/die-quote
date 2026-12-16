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
export const planks = (hue: number, light: number, rows = 8, seed = 7) => canvasTex(1024, 1024, (g, w, h) => {
  const r = rng(seed)
  const rh = h / rows
  for (let i = 0; i < rows; i++) {
    let x = -r() * 500
    while (x < w) {
      const len = 420 + r() * 420
      const l = light * (0.78 + r() * 0.42)
      g.fillStyle = hsl(hue + r() * 6 - 3, 42 + r() * 10, l)
      g.fillRect(x, i * rh, len, rh)
      grain(g, x, i * rh, len, rh, r, hue, l * 1.1)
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
export const wood = (hue: number, light: number, seed = 3) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = hsl(hue, 46, light)
  g.fillRect(0, 0, w, h)
  grain(g, 0, 0, w, h, rng(seed), hue, light, 1.3)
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
export const bricks = () => canvasTex(512, 512, (g, w, h) => {
  const r = rng(11)
  g.fillStyle = '#3b3029'
  g.fillRect(0, 0, w, h)
  for (let y = 0; y < 12; y++) for (let x = -1; x < 6; x++) {
    g.fillStyle = hsl(10 + r() * 10, 35 + r() * 16, 22 + r() * 13)
    g.beginPath()
    g.roundRect(x * 93 + (y % 2) * 46 + 3, y * 42.7 + 3, 87, 36, 4)
    g.fill()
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
