import * as T from 'three'
import { canvasTex, rng } from './kit'

/**
 * Das Gefieder: Hunderte einzelne Federn je Figur, dachziegelartig über den Körper gelegt.
 * Alle Federn eines Körperteils sind ein einziger Zeichenaufruf (InstancedMesh). Sie heben sich über `lift`
 * (Aufplustern, Erschrecken, Jubeln) und zittern leicht im Luftzug, beides rechnet die Grafikkarte.
 */

/** Zeichnung einer Feder aus einzelnen Ästen: Kiel, dunkler Ansatz, heller Saum, ausgefranster Rand. Grau, die Farbe kommt je Feder dazu. */
const vane = (cut: boolean) => canvasTex(128, 256, (g, w, h) => {
  const r = rng(31)
  if (!cut) { const a = g.createLinearGradient(0, h, 0, 0); a.addColorStop(0, '#8d8d8d'); a.addColorStop(0.5, '#cfcfcf'); a.addColorStop(1, '#f2f2f2'); g.fillStyle = a; g.fillRect(0, 0, w, h) }
  g.lineCap = 'round'
  const N = 150
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const t = i / N, y = h - 4 - t * (h - 34), out = cut ? Math.pow(Math.sin(Math.min(1, t * 0.8 + 0.2) * Math.PI), 0.5) * 58 * (0.84 + r() * 0.16) + 3 : 70
    const l = Math.round(118 + Math.min(1, t * 1.5) * 112 + (r() - 0.5) * 42)
    g.strokeStyle = `rgb(${l},${l},${l})`
    g.lineWidth = cut ? 3.6 : 0.8 + r() * 1.1
    g.globalAlpha = cut ? 1 : 0.55
    g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * out * 0.55, y - 8, w / 2 + s * out, y - 14 - out * 0.32); g.stroke()
  }
  g.globalAlpha = 1
  if (cut) {
    // Saum abdunkeln, sonst zieht sich um jede Feder ein heller Strich
    g.globalCompositeOperation = 'source-atop'
    const e = g.createRadialGradient(w / 2, h * 0.62, 20, w / 2, h * 0.62, 150)
    e.addColorStop(0, 'rgba(60,50,42,0)'); e.addColorStop(0.45, 'rgba(60,50,42,.06)'); e.addColorStop(1, 'rgba(50,40,34,.62)')
    g.fillStyle = e; g.fillRect(0, 0, w, h)
  }
  g.fillStyle = 'rgba(255,250,240,.75)'; g.beginPath(); g.moveTo(w / 2 - 2.4, h); g.lineTo(w / 2, 26); g.lineTo(w / 2 + 2.4, h); g.fill()
})
/** Dieselbe Zeichnung für die dicken Schwungfedern (Kugelform: Vorder- und Rückseite je einmal) */
export const vaneWrap = (() => { const t = vane(false); t.repeat.set(2, 1); return t })()
const barbs = vane(true)
barbs.wrapS = barbs.wrapT = T.ClampToEdgeWrapping

/** Ansatz im Ursprung, Spitze nach +y, Außenseite nach +z, leicht gewölbt */
const quill = (() => {
  const g = new T.PlaneGeometry(1, 1, 2, 5).translate(0, 0.5, 0), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i)
    p.setZ(i, 0.05 * Math.sin(y * Math.PI) - x * x * 0.55 - y * y * 0.05)
    // Weiches Licht: Die Federn schattieren fast wie die Haut darunter, nur mit leichter Wölbung
    const l = Math.hypot(x * 0.7, 1, (y - 0.4) * 0.35)
    g.attributes.normal.setXYZ(i, (x * 0.7) / l, ((y - 0.4) * 0.35) / l, 1 / l)
  }
  return g
})()

export interface Lift { lift: T.IUniform<number>; time: T.IUniform<number> }
/** Eine Materialkopie je Figur, damit jede für sich aufplustern kann; das Schattierprogramm teilen sich alle. */
export function featherMat(u: Lift) {
  const m = new T.MeshStandardMaterial({ map: barbs, alphaTest: 0.42, alphaToCoverage: true, roughness: 0.72, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.uLift = u.lift; s.uniforms.uTime = u.time
    s.vertexShader = 'uniform float uLift; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float tipK = position.y * position.y;
      float seedK = instanceMatrix[3].x * 37.0 + instanceMatrix[3].y * 53.0 + instanceMatrix[3].z * 41.0;
      transformed.z += tipK * (uLift * (0.55 + 0.25 * sin(seedK)) + 0.035 * sin(uTime * 2.3 + seedK));
      transformed.x += tipK * uLift * 0.12 * sin(seedK * 1.7);`)
  }
  m.customProgramCacheKey = () => 'feder'
  return m
}

/** Merkt sich, wo schon etwas auf der Haut liegt (Kleidung, Schnabel, Augen): Dort wächst keine Feder heraus. */
export class Cover {
  private cells = new Set<number>()
  private key(x: number, y: number, z: number) { return (Math.round(x / 0.022) + 200) * 160000 + (Math.round(y / 0.022) + 200) * 400 + Math.round(z / 0.022) + 200 }
  add(parent: T.Object3D, from: T.Object3D, skin: (p: T.Vector3) => boolean) {
    parent.updateWorldMatrix(true, false); from.updateWorldMatrix(true, true)
    const inv = parent.matrixWorld.clone().invert(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), q = new T.Vector3(), mat = new T.Matrix4()
    from.traverse((o) => {
      const m = o as T.Mesh
      if (!m.isMesh || (m as unknown as T.InstancedMesh).isInstancedMesh) return
      mat.multiplyMatrices(inv, m.matrixWorld)
      const pos = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : pos.count
      for (let i = 0; i < n; i += 3) {
        const at = (k: number) => (ix ? ix.getX(i + k) : i + k)
        a.fromBufferAttribute(pos, at(0)).applyMatrix4(mat); b.fromBufferAttribute(pos, at(1)).applyMatrix4(mat); c.fromBufferAttribute(pos, at(2)).applyMatrix4(mat)
        const st = Math.min(40, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / 0.02)))
        for (let u = 0; u <= st; u++) for (let v = 0; v <= st - u; v++) {
          q.copy(a).multiplyScalar(1 - (u + v) / st).addScaledVector(b, u / st).addScaledVector(c, v / st)
          if (!skin(q)) this.cells.add(this.key(q.x, q.y, q.z))
        }
      }
    })
  }
  hides(p: T.Vector3, n: T.Vector3, far = 0.1) {
    for (let d = 0.006; d < far; d += 0.013) if (this.cells.has(this.key(p.x + n.x * d, p.y + n.y * d, p.z + n.z * d))) return true
    return false
  }
}

export interface Spot { p: T.Vector3; n: T.Vector3; dir: T.Vector3; w: number; l: number; color: T.Color; tilt?: number }
export function coat(parent: T.Object3D, spots: Spot[], mat: T.Material, seed = 5) {
  if (!spots.length) return
  const r = rng(seed * 97 + 11), m = new T.InstancedMesh(quill, mat, spots.length), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), b = new T.Matrix4(), q = new T.Quaternion(), tilt = new T.Quaternion()
  spots.forEach((s, i) => {
    z.copy(s.n).normalize()
    y.copy(s.dir).addScaledVector(z, -s.dir.dot(z)).normalize()
    x.crossVectors(y, z)
    q.setFromRotationMatrix(b.makeBasis(x, y, z))
    // Jede Feder liegt ein wenig anders, und die Spitze steht minimal ab
    q.multiply(tilt.setFromEuler(new T.Euler((s.tilt ?? 0.1) + r() * 0.08, (r() - 0.5) * 0.2, (r() - 0.5) * 0.3)))
    const k = 0.88 + r() * 0.26
    m.setMatrixAt(i, b.compose(x.copy(s.p).addScaledVector(z, 0.001), q, y.set(s.w * k, s.l * k, s.l * k)))
    m.setColorAt(i, s.color)
  })
  m.receiveShadow = true
  m.castShadow = false
  m.raycast = () => {}
  m.computeBoundingSphere()
  parent.add(m)
}
