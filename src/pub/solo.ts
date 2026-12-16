import * as T from 'three'
import { chipGeo, chipMats, CR } from './chips'
import { Figure } from './figures'

/** Ein einzelner Pechvogel auf einem Chipstapel, für die Figurenwahl am Handy. */
export class Solo {
  private gl: T.WebGLRenderer
  private scene = new T.Scene()
  private cam = new T.PerspectiveCamera(27, 1, 0.1, 20)
  private fig: Figure
  private chips: T.Mesh[] = []
  private raf = 0
  private last = performance.now()
  private t = 0
  private drop = 0
  private calm = 0
  private ro: ResizeObserver
  constructor(private canvas: HTMLCanvasElement, kind: number) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.gl.toneMapping = T.ACESFilmicToneMapping
    this.gl.toneMappingExposure = 1.1
    this.gl.shadowMap.enabled = true
    this.gl.shadowMap.type = T.PCFShadowMap
    const key = new T.SpotLight('#ffe0b0', 60, 12, 0.5, 0.6, 1.6), rim = new T.DirectionalLight('#ff9a4a', 2.4), cool = new T.DirectionalLight('#8fb8ff', 1.2)
    key.position.set(1.4, 4.2, 3.4); rim.position.set(-2.6, 2, -2); cool.position.set(3, 1.5, -2)
    key.target.position.set(0, 1, 0)
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.03; key.shadow.bias = -0.0006
    this.scene.add(key, key.target, rim, cool, new T.HemisphereLight('#fff0d8', '#7a4a2c', 1.5))
    for (let i = 0; i < 4; i++) {
      const c = new T.Mesh(chipGeo, chipMats[kind])
      c.scale.setScalar((0.46 + (i % 2) * 0.012) / CR)
      c.castShadow = c.receiveShadow = true
      this.chips.push(c)
      this.scene.add(c)
    }
    this.fig = new Figure(kind)
    this.scene.add(this.fig.root)
    this.fig.set('wave')
    this.cam.position.set(0.5, 1.5, 4.6)
    this.cam.lookAt(0, 1.02, 0)
    this.ro = new ResizeObserver(() => this.size())
    this.ro.observe(canvas)
    this.size()
    this.raf = requestAnimationFrame(this.frame)
  }
  private size() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight
    if (!w || !h) return
    this.gl.setSize(w, h, false)
    this.cam.aspect = w / h
    this.cam.updateProjectionMatrix()
  }
  show(kind: number) {
    if (kind === this.fig.kind) return
    this.scene.remove(this.fig.root)
    this.fig = new Figure(kind)
    this.scene.add(this.fig.root)
    this.chips.forEach((c) => (c.material = chipMats[kind]))
    this.drop = 0
    this.calm = 0
    this.fig.set('wave')
  }
  poke() { this.fig.set(Math.random() < 0.75 ? 'cheer' : 'nervous'); this.calm = 1.7 }
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    this.t += dt
    this.drop += dt
    if (this.calm > 0 && (this.calm -= dt) <= 0) this.fig.set('idle')
    // Neuer Vogel plumpst von oben auf den Stapel, die Chips geben nach
    const k = Math.min(1, this.drop / 0.32), land = Math.max(0, this.drop - 0.32)
    const bump = k < 1 ? 0 : Math.exp(-land * 9) * Math.cos(land * 26) * 0.05
    this.fig.root.position.y = (1 - k * k) * 1.6 - bump - 0.02
    this.chips.forEach((c, i) => { c.position.y = 0.07 + i * 0.141 - bump * (i / 4); c.rotation.y = i * 1.3 + this.t * 0.12 })
    this.fig.root.position.z = 0.2
    this.fig.root.rotation.y = Math.sin(this.t * 0.5) * 0.22
    this.fig.look.set(Math.sin(this.t * 0.4) * 1.2, 1.5, 4.6)
    this.fig.shed = 0
    this.fig.update(dt, this.t)
    this.gl.render(this.scene, this.cam)
  }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.gl.dispose() }
}
