import * as T from 'three'
import { box, canvasTex, cyl, Kit, std } from './kit'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const TUBE = 90, SIDES = 8

/** Fünf Stangen Dynamit mit einer Lunte, die sichtbar abbrennt. `rest` = Anteil der Lunte, der noch da ist. */
export class Dynamite {
  group = new T.Group()
  private curve = new T.CatmullRomCurve3([v(0, 0.125, 0), v(0.005, 0.19, 0.01), v(0.05, 0.255, 0.02), v(0.12, 0.25, -0.01), v(0.165, 0.205, 0.02), v(0.215, 0.235, 0.05), v(0.225, 0.3, 0.03)])
  private fuse: T.Mesh
  private glow = new T.PointLight('#ff9a3a', 0, 2.4, 1.5)
  private star: T.Sprite
  private core: T.Sprite
  private bits: { m: T.Sprite; v: T.Vector3; t: number }[] = []
  private rest = 1
  lit = false

  constructor(private scene: T.Scene) {
    const red = std({ color: '#c4281d', roughness: 0.62 }), cap = std({ color: '#e0c9a0', roughness: 0.9 }), tape = std({ color: '#1b1a1c', roughness: 0.5 }), paper = std({ color: '#f1e4c4', roughness: 0.9, side: T.DoubleSide })
    const k = new Kit()
    ;[[0, 0], [0.061, 0.02], [-0.061, 0.02], [0.034, -0.052], [-0.034, -0.052]].forEach(([x, z], i) => {
      const y = [0, -0.008, 0.006, 0.01, -0.004][i]
      k.add(cyl(0.031, 0.031, 0.25, 22), red, [x, y, z]).add(cyl(0.0265, 0.0265, 0.256, 20), cap, [x, y, z])
    })
    for (const y of [-0.066, 0.066]) k.add(new T.TorusGeometry(0.084, 0.006, 8, 48), tape, [0, y, -0.012], [Math.PI / 2, 0, 0], [1.1, 0.86, 3.2])
    const tnt = canvasTex(256, 128, (g) => {
      g.fillStyle = '#f1e4c4'; g.fillRect(0, 0, 256, 128)
      g.strokeStyle = '#a81f16'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 112)
      g.fillStyle = '#a81f16'; g.font = '800 84px "Bricolage Grotesque Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TNT', 128, 70)
    })
    k.add(new T.CylinderGeometry(0.095, 0.095, 0.085, 24, 1, true, -0.75, 1.5), [paper, std({ map: tnt, roughness: 0.85, side: T.DoubleSide })][1], [0, 0, -0.03], [0, 0, 0], [1, 1, 0.93])
    k.add(box(0.02, 0.02, 0.02, 0.006), tape, [0, 0.128, 0])
    k.build(this.group)
    this.fuse = new T.Mesh(new T.TubeGeometry(this.curve, TUBE, 0.0075, SIDES), std({ color: '#d8c6a0', roughness: 0.95 }))
    this.fuse.castShadow = true
    const flare = canvasTex(128, 128, (g) => {
      const f = g.createRadialGradient(64, 64, 2, 64, 64, 62)
      f.addColorStop(0, 'rgba(255,250,225,1)'); f.addColorStop(0.2, 'rgba(255,200,90,.9)'); f.addColorStop(0.5, 'rgba(255,110,20,.32)'); f.addColorStop(1, 'rgba(255,80,0,0)')
      g.fillStyle = f; g.fillRect(0, 0, 128, 128)
    })
    const sp = () => new T.Sprite(new T.SpriteMaterial({ map: flare, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }))
    this.star = sp(); this.core = sp()
    this.group.add(this.fuse, this.glow, this.star, this.core)
    for (let i = 0; i < 18; i++) { const m = sp(); m.visible = false; scene.add(m); this.bits.push({ m, v: v(), t: 1 }) }
    this.group.scale.setScalar(1.6)
    this.group.visible = false
    scene.add(this.group)
  }
  burn(rest: number) {
    this.rest = Math.min(1, Math.max(0, rest))
    this.fuse.geometry.setDrawRange(0, Math.max(1, Math.ceil(TUBE * this.rest)) * SIDES * 6)
  }
  tip() { return this.group.localToWorld(this.curve.getPoint(this.rest)) }
  update(dt: number) {
    const on = this.lit && this.group.visible
    this.star.visible = this.core.visible = on
    this.glow.intensity = on ? 2.2 + Math.random() * 1.8 : 0
    if (on) {
      const p = this.curve.getPoint(this.rest)
      for (const x of [this.star, this.core, this.glow]) x.position.copy(p)
      this.star.scale.setScalar(0.17 + Math.random() * 0.09)
      this.star.material.rotation = Math.random() * 6
      this.core.scale.setScalar(0.07)
    }
    for (const b of this.bits) {
      if (b.t >= 1) {
        b.m.visible = false
        if (!on || Math.random() > dt * 14) continue
        b.t = 0
        b.m.visible = true
        b.m.position.copy(this.tip())
        b.v.set((Math.random() - 0.5) * 1.5, 0.3 + Math.random() * 1.2, (Math.random() - 0.5) * 1.5)
      }
      b.t += dt / 0.42
      b.v.y -= dt * 3.4
      b.m.position.addScaledVector(b.v, dt)
      b.m.scale.setScalar(0.045 * (1 - b.t) + 0.004)
    }
  }
}
