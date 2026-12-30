import * as T from 'three'
import { canvasTex, cyl, Kit, lathe, std } from './kit'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const HOT = [new T.Color('#ffd95a'), new T.Color('#ff9a2a'), new T.Color('#e0340c')]

/** Molotow: Flasche mit brennendem Lappen, Flammen am getroffenen Vogel, Wasserstrahl der Feuerwehr */
export class Blaze {
  /** Ursprung in der Mitte der Flasche, dort greift die Hand */
  flask = new T.Group()
  /** Wo es brennt (Weltkoordinaten, bei jedem Aufruf eine neue Stelle) */
  spot: (() => T.Vector3 | null) | null = null
  /** 0 = aus, 1 = lichterloh */
  power = 0
  private light = new T.PointLight('#ff8a30', 0, 3.6, 1.6)
  private bits: { m: T.Sprite; v: T.Vector3; t: number; life: number; s: number }[] = []
  private due = 0
  private wet: T.InstancedMesh
  private drops: { p: T.Vector3; v: T.Vector3; t: number; life: number }[] = []

  constructor(private scene: T.Scene) {
    const glass = new T.MeshPhysicalMaterial({ color: '#2f7d42', roughness: 0.08, transparent: true, opacity: 0.82, clearcoat: 1 }), rag = std({ color: '#e8dcc0', roughness: 1, side: T.DoubleSide }), paper = std({ color: '#f1e4c4', roughness: 0.9 })
    const k = new Kit()
    k.add(lathe([[0, -0.1], [0.038, -0.1], [0.042, -0.094], [0.042, 0.03], [0.034, 0.06], [0.016, 0.085], [0.015, 0.125], [0.019, 0.128], [0.019, 0.138], [0, 0.138]], 32), glass)
    k.add(cyl(0.0428, 0.0428, 0.06, 32), paper, [0, -0.045, 0])
    k.add(new T.ConeGeometry(0.022, 0.07, 9, 1, true), rag, [0, 0.162, 0], [Math.PI, 0, 0]).add(cyl(0.012, 0.006, 0.07, 8), rag, [0.026, 0.125, 0.004], [0, 0, 0.35])
    k.build(this.flask)
    this.flask.scale.setScalar(1.35)
    this.flask.visible = false
    const map = canvasTex(128, 128, (g) => {
      for (const [y, r, a] of [[80, 40, 0.9], [58, 30, 0.6], [36, 18, 0.4]]) { const f = g.createRadialGradient(64, y, 1, 64, y, r); f.addColorStop(0, `rgba(255,255,255,${a})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128) }
    })
    for (let i = 0; i < 110; i++) {
      const m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: i % 3 ? T.NormalBlending : T.AdditiveBlending }))
      m.visible = false
      scene.add(m)
      this.bits.push({ m, v: v(), t: 1, life: 1, s: 0 })
    }
    this.wet = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshPhysicalMaterial({ color: '#bfe4ff', roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#8fd0f5', emissiveIntensity: 0.6 }), 420)
    this.wet.frustumCulled = false
    this.wet.count = 0
    scene.add(this.flask, this.light, this.wet)
  }
  private flame(p: T.Vector3, vel: T.Vector3, s: number, life: number) {
    const b = this.bits.find((x) => x.t >= 1)
    if (!b) return
    b.m.position.copy(p); b.v.copy(vel); b.s = s; b.life = life; b.t = 0
    b.m.material.rotation = (Math.random() - 0.5) * 0.7
    b.m.visible = true
  }
  /** Flasche zerplatzt: Feuerball nach allen Seiten */
  burst(p: T.Vector3) {
    for (let i = 0; i < 44; i++) { const a = Math.random() * 6.283, q = 0.4 + Math.random() * 1.5; this.flame(p.clone(), v(Math.cos(a) * q, 0.4 + Math.random() * 1.5, Math.sin(a) * q), 0.3 + Math.random() * 0.3, 0.5 + Math.random() * 0.5) }
  }
  /** Wasser vom Schlauch zum Ziel */
  spray(from: T.Vector3, to: T.Vector3, dt: number) {
    for (let n = dt * 210 + Math.random(); n >= 1 && this.drops.length < 420; n--) {
      const life = Math.max(0.16, from.distanceTo(to) / 4.6), goal = to.clone().add(v((Math.random() - 0.5) * 0.24, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.24))
      const vel = goal.sub(from).divideScalar(life)
      vel.y += 3 * life
      this.drops.push({ p: from.clone().addScaledVector(vel, Math.random() * dt), v: vel, t: 0, life: life * 1.12 })
    }
  }
  update(dt: number) {
    if (this.flask.visible && Math.random() < dt * 40) this.flame(this.flask.localToWorld(v((Math.random() - 0.5) * 0.02, 0.19, 0)), v((Math.random() - 0.5) * 0.1, 0.35, (Math.random() - 0.5) * 0.1), 0.1 + Math.random() * 0.05, 0.3)
    const c = this.power > 0.02 ? this.spot?.() : null
    if (c) {
      this.light.position.copy(c).setY(1.5)
      for (this.due += dt * (30 + 60 * this.power); this.due >= 1; this.due--) { const p = this.spot!(); if (p) this.flame(p, v((Math.random() - 0.5) * 0.16, 0.4 + Math.random() * 0.45, (Math.random() - 0.5) * 0.16), (0.17 + Math.random() * 0.2) * (0.55 + this.power * 0.5), 0.4 + Math.random() * 0.45) }
    }
    const want = c ? (3.2 + Math.random() * 2) * this.power : this.flask.visible ? 0.8 : 0
    if (this.flask.visible && !c) this.flask.getWorldPosition(this.light.position)
    this.light.intensity += (want - this.light.intensity) * (1 - Math.exp(-dt * 14))
    for (const b of this.bits) {
      if (b.t >= 1) { b.m.visible = false; continue }
      b.t += dt / b.life
      b.v.multiplyScalar(Math.exp(-dt * 1.6)); b.v.y += dt * 1.1
      b.m.position.addScaledVector(b.v, dt)
      const k = Math.min(1, b.t), s = b.s * (0.55 + Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.75)
      b.m.scale.set(s * 0.8, s * 1.35, 1)
      if (k < 0.45) b.m.material.color.lerpColors(HOT[0], HOT[1], k / 0.45); else b.m.material.color.lerpColors(HOT[1], HOT[2], (k - 0.45) / 0.55)
      b.m.material.opacity = 0.85 * (1 - k * k)
    }
    const m = new T.Matrix4(), q = new T.Quaternion()
    this.drops = this.drops.filter((d) => { d.t += dt; d.v.y -= dt * 6; d.p.addScaledVector(d.v, dt); return d.t < d.life })
    this.drops.forEach((d, i) => this.wet.setMatrixAt(i, m.compose(d.p, q.setFromUnitVectors(v(0, 0, 1), d.v.clone().normalize()), v(0.021, 0.021, 0.085))))
    this.wet.count = this.drops.length
    this.wet.instanceMatrix.needsUpdate = true
  }
}
