import * as T from 'three'
import { COLORS } from '../parts'
import { canvasTex, lathe, std } from './kit'

// ---------- Chips ----------
export const CR = 0.062, CH = 0.019
export const chipGeo = (() => {
  const b = 0.0035, h = CH / 2
  const g = lathe([[0, -h], [CR - b, -h], [CR, -h + b], [CR, h - b], [CR - b, h], [0, h]], 36).toNonIndexed()
  g.computeVertexNormals()
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv
  for (let i = 0; i < p.count; i += 3) {
    const flat = Math.abs(n.getY(i)) > 0.85
    for (let k = i; k < i + 3; k++) {
      if (flat) u.setXY(k, p.getX(k) / CR / 2 + 0.5, 0.2 + (p.getZ(k) / CR / 2 + 0.5) * 0.8)
      else u.setXY(k, Math.atan2(p.getZ(k), p.getX(k)) / (Math.PI * 2) + 0.5, 0.02 + ((p.getY(k) + h) / CH) * 0.14)
    }
    // Naht am Umfang schließen
    if (!flat) { const us = [0, 1, 2].map((j) => u.getX(i + j)); if (Math.max(...us) - Math.min(...us) > 0.5) us.forEach((x, j) => x < 0.5 && u.setX(i + j, x + 1)) }
  }
  return g
})()
const made: Record<number, T.Material> = {}
/** Erst zeichnen, wenn die Figur am Tisch sitzt: Jede Chipfarbe ist eine eigene Textur */
export const chipMat = (kind: number) => (made[kind] ??= draw(COLORS[kind]))
const draw = (color: string) => {
  const map = canvasTex(512, 640, (g) => {
    g.fillStyle = color
    g.fillRect(0, 0, 512, 640)
    // Rand
    g.fillStyle = '#fbf5e6'
    for (let i = 0; i < 8; i++) g.fillRect(i * 64 + 18, 512, 28, 128)
    g.translate(256, 256)
    for (let i = 0; i < 8; i++) { g.save(); g.rotate((i / 8) * Math.PI * 2 + 0.39); g.fillRect(180, -34, 80, 68); g.fillStyle = color; g.fillRect(206, -8, 24, 16); g.fillStyle = '#fbf5e6'; g.restore() }
    g.beginPath(); g.arc(0, 0, 170, 0, 7); g.fill()
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, 158, 0, 7); g.fill()
    g.strokeStyle = '#e8c878'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 138, 0, 7); g.stroke()
    g.fillStyle = '#f3dc9d'
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; g.beginPath(); g.arc(Math.cos(a) * 50, Math.sin(a) * 50 - 8, 43, 0, 7); g.fill() }
    g.beginPath(); g.moveTo(-9, 10); g.quadraticCurveTo(0, 70, 26, 104); g.lineTo(38, 94); g.quadraticCurveTo(14, 60, 10, 10); g.fill()
  })
  return std({ map, roughness: 0.38 })
}
