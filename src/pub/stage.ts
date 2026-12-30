import * as T from 'three'
import { Glow } from './glow'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { answering, rivals, donAt, VISITS, elected, isSingle, isSolo, dummTurn, climbing, extraOf, hidden, questionVisible, ranking, rough, HALF, halfOrder, type State } from '../engine'
import { now } from '../host'
import { CH, chipGeo, chipMat, CR } from './chips'
import { Casino, fieldAt } from './casino'
import { Blaze } from './fire'
import { Dynamite } from './dynamite'
import { BANK, chair, CROUPIER, DON, ELSTER, FEUER, BOESE, HELD, Figure, KONDOR, KUCKUCK, PAPAGEI, POLIZEI, RICHTER, SHERIFF, SPATZ, STORCH, UHU, WIRT, type Bit, type Mood } from './figures'
import { bench, briefcase, cage } from './furniture'
import { handValue } from '../casino'
import { ball, canvasTex, cyl, Kit, lathe, std, wood } from './kit'
import { buildRoom, FELT_R, TOP_Y } from './room'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

const featherGeo = new T.SphereGeometry(1, 12, 10).scale(0.017, 0.062, 0.0035)
const featherMats = ['#d8553a', '#2f78c4', '#f6c544', '#8a62c6', '#20ac9d', '#f67fab', '#62a045', '#3a3e4c', '#fffaf0', '#7a5638', '#e9e6df', '#25262f', '#b5301f', '#6b4022', '#1c2440', '#3a2f3c', '#f3efe6', '#8a6038', '#d02f35', '#eef1f4', '#8f9a72', '#2b2740', '#8d9bb0', '#1d2230', '#8a5a30', '#3d4654', '#75879c', '#fbf8f0', '#2b2a33', '#35a845', '#8f5a30', '#fbfaf5', '#e8a262', '#17a866', '#25262f', '#8291a6', '#1490cc', '#ee7422', '#b09f8a', '#262530', '#5a4336', '#8b8f9c'].map((color) => std({ color, roughness: 0.9 }))

const MUG = [-0.38, TOP_Y, 0.94] as const
/** Was Wartende treiben, je nach Lage */
const MOODY: Record<'party' | 'placed' | 'bored' | 'polite', Bit[]> = {
  party: ['groove', 'groove', 'groove', 'sip', 'sip', 'toast', 'coin', 'coin', 'stretch', 'preen', 'puff', 'giggle', 'scratch', 'sneeze', 'around'],
  placed: ['smug', 'smug', 'coin', 'coin', 'sip', 'sip', 'wring', 'preen', 'nod', 'groove', 'puff', 'around'],
  bored: ['tap', 'tap', 'drum', 'drum', 'doze', 'yawn', 'around', 'sip', 'sip', 'scratch', 'preen', 'peek', 'stretch', 'sneeze'],
  polite: ['around', 'preen', 'sip', 'scratch', 'nod', 'puff', 'coin'],
}
/** Reaktion der Runde, wenn eine Phase beginnt (zufällig eine je Vogel, leicht versetzt) */
const REACT: Partial<Record<State['phase'], Bit[]>> = {
  boom: ['duck', 'hide', 'gasp'], shot: ['hide', 'duck', 'gasp'], bank: ['around', 'duck', 'gasp'], razzia: ['gasp', 'duck'], elster: ['gasp', 'around'], testament: ['gasp', 'duck'],
  hochzeit: ['clap', 'clap', 'sob'], zeche: ['toast', 'clap', 'groove'], lift: ['around', 'gasp', 'wring'], uhu: ['gasp', 'around'], koffer: ['around', 'peek'], halbzeit: ['clap', 'clap', 'toast'], stoss: ['wring'],
}
/** Besetzung des Titelbilds */
const CAST = [8, 15, 5, 0, 16, 2, 4, 7, 18, 19]

interface Fly { mesh: T.Mesh; from: T.Vector3; to: T.Vector3; t: number; dur: number; arc: number; spin: T.Vector3; done: () => void }
interface Seat { id: string; fig: Figure; group: T.Group; dir: T.Vector3; angle: number; stack: T.InstancedMesh; chips: number; buzzer: T.Group; lamp: T.MeshStandardMaterial; mug: T.Object3D }
type Shot = 'intro' | 'chase' | 'lobby' | 'wide' | 'close' | 'duo' | 'top' | 'pot' | 'pay' | 'final' | 'lift' | 'gun' | 'visit' | 'boss' | 'iron' | 'bullet' | 'ring' | 'enter' | 'dealer' | 'wheel' | 'bank21' | 'brawl' | 'crash' | 'duel' | 'court' | 'seer' | 'jail' | 'entry' | 'sky'

const seatAngle = (i: number, n: number) => {
  // Alle gleich weit auseinander, und nie sitzt jemand genau vor der Kamera (Winkel π)
  return (i - (n - 1) / 2) * ((Math.PI * 2) / n)
}

export class Stage {
  /** Namensschilder (HTML), werden jedes Bild an die Figuren geheftet */
  plates = new Map<string, HTMLElement>()
  onLifted = () => {}
  onClink = () => {}
  onSound: (name: 'step' | 'pump' | 'chirp' | 'bang' | 'cash' | 'don' | 'sheriff' | 'click' | 'pour' | 'twirl' | 'cock' | 'revolver' | 'whizz' | 'thud' | 'pin' | 'toss' | 'beep' | 'boom' | 'pop' | 'rattle' | 'card' | 'punch' | 'siren' | 'gavel' | 'gong' | 'clang' | 'magic' | 'sneak' | 'ding' | 'bells' | 'ticking' | 'squawk' | 'ignite' | 'hiss' | 'smash') => void = () => {}
  private gl: T.WebGLRenderer
  private scene = new T.Scene()
  private cam = new T.PerspectiveCamera(45, 16 / 9, 0.05, 40)
  private room: ReturnType<typeof buildRoom>
  private seats: Seat[] = []
  private flies: Fly[] = []
  private raf = 0
  private last = performance.now()
  private t = 0
  private shot: { kind: Shot; ids: string[] } = { kind: 'lobby', ids: [] }
  private from = { p: v(0, 1.7, 3.5), q: new T.Quaternion(), fov: 45 }
  private cut = 1
  private cutDur = 1.6
  private pot = new T.Group()
  private heap = new T.Group()
  private hook = new T.Group()
  private potState: 'away' | 'down' | 'here' | 'up' = 'away'
  private potT = 0
  private later: { at: number; f: () => void }[] = []
  private s: State | null = null
  private roundKey = ''
  private phaseKey = ''
  private thrown = new Set<string>()
  private waiting: { id: string; level: number }[] = []
  private slow = 0
  private ro: ResizeObserver

  constructor(private canvas: HTMLCanvasElement) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.gl.toneMapping = T.ACESFilmicToneMapping
    this.gl.toneMappingExposure = 1.05
    this.gl.shadowMap.enabled = true
    this.gl.shadowMap.type = T.PCFShadowMap
    const pm = new T.PMREMGenerator(this.gl)
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.32
    pm.dispose()
    this.scene.background = new T.Color('#120b07')
    this.bomb = new Dynamite(this.scene)
    this.blaze = new Blaze(this.scene)
    this.casino = new Casino(this.scene)
    this.room = buildRoom(this.scene)
    this.glow = new Glow(this.gl, this.scene, this.cam)
    this.buildPot()
    this.scene.add(this.flash, this.glare, this.rim)
    this.star.visible = false
    this.scene.add(this.star)
    this.casino.onTick = () => this.onSound(this.casino.open === 'roulette' ? 'rattle' : 'card')
    // weiches Licht aus Kamerarichtung, damit Gesichter unter Hutkrempen lesbar bleiben
    const fill = new T.PointLight('#ffe0ba', 2.1, 8, 1.3)
    fill.position.set(0, 0.25, 0.2)
    this.cam.add(fill)
    this.scene.add(this.cam)
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(canvas.parentElement!)
    this.resize()
    this.frame = this.frame.bind(this)
    this.raf = requestAnimationFrame(this.frame)
  }
  private glow: Glow
  dispose() {
    this.glow.dispose()
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.gl.dispose()
  }
  private resize() {
    const p = this.canvas.parentElement!
    const w = p.clientWidth || 1, h = p.clientHeight || 1
    // höchstens so viele Bildpunkte wie Full HD, bei schwacher Grafik weniger
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(2.1e6 / (w * h))) * this.detail)
    this.gl.setSize(w, h, false)
    this.glow.size(w, h)
    this.cam.aspect = w / h
    this.cam.updateProjectionMatrix()
  }
  private buildPot() {
    const iron = std({ color: '#22242a', roughness: 0.42, metalness: 0.65, side: T.DoubleSide }), gold = std({ color: '#dca73f', metalness: 1, roughness: 0.22 })
    const k = new Kit()
    k.add(lathe([[0, 0.05], [0.14, 0.055], [0.245, 0.11], [0.295, 0.2], [0.285, 0.29], [0.24, 0.345], [0.262, 0.375], [0.272, 0.375], [0.268, 0.36], [0.225, 0.335], [0.262, 0.28], [0.27, 0.2], [0.225, 0.125], [0.13, 0.075], [0, 0.07]], 56), iron)
    k.add(new T.TorusGeometry(0.268, 0.014, 12, 64), gold, [0, 0.372, 0], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.297, 0.009, 10, 64), gold, [0, 0.215, 0], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.add(new T.CapsuleGeometry(0.026, 0.05, 6, 12), iron, [Math.cos(a) * 0.17, 0.04, Math.sin(a) * 0.17]) }
    for (const s of [-1, 1]) k.add(new T.TorusGeometry(0.03, 0.01, 8, 20), gold, [s * 0.287, 0.33, 0], [0, 0, 0])
    k.add(new T.TorusGeometry(0.287, 0.0115, 10, 50, Math.PI), iron, [0, 0.335, 0], [0, 0, 0], [1, 1.12, 1])
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2.094; k.add(ball(0.028, 14), gold, [Math.cos(a) * 0.029, 0.283 + Math.sin(a) * 0.027, 0.283], [0, 0, 0], [1, 1, 0.35]) }
    k.build(this.pot)
    this.pot.add(this.heap)
    const h = new Kit()
    h.add(cyl(0.019, 0.023, 4, 14), std({ map: wood(27, 32, 12), roughness: 0.5 }), [0, 2.12, 0]).add(cyl(0.03, 0.03, 0.1, 18), gold, [0, 0.15, 0])
    h.add(new T.TorusGeometry(0.045, 0.0115, 10, 30, 4.4), gold, [0, 0.045, 0], [0, Math.PI / 2, -1.2])
    h.build(this.hook)
    this.hook.position.y = 0.635
    const rig = new T.Group()
    rig.add(this.pot, this.hook)
    rig.visible = false
    this.scene.add(rig)
    this.rig = rig
  }
  private rig!: T.Group

  // ---------- Sitzplätze ----------
  private seat(id: string) { return this.seats.find((x) => x.id === id) }
  private layout(s: State) {
    const n = s.players.length
    for (const old of [...this.seats]) if (!s.players.some((p) => p.id === old.id)) { this.scene.remove(old.group); this.seats = this.seats.filter((x) => x !== old) }
    s.players.forEach((p, i) => {
      let x = this.seat(p.id)
      if (!x) {
        const group = new T.Group()
        const fig = new Figure(p.color)
        const lamp = std({ color: '#b5301f', emissive: '#ff3a1a', emissiveIntensity: 0.15, roughness: 0.25 })
        const buzzer = new T.Group()
        new Kit().add(cyl(0.085, 0.095, 0.035, 36), std({ color: '#1d1a18', roughness: 0.4 }), [0, 0.0175, 0]).add(ball(0.068, 30), lamp, [0, 0.035, 0], [0, 0, 0], [1, 0.62, 1]).build(buzzer)
        buzzer.visible = false
        const stack = new T.InstancedMesh(chipGeo, chipMat(p.color), 60)
        stack.castShadow = stack.receiveShadow = true
        stack.count = 0
        stack.frustumCulled = false
        const mug = this.pint(i)
        fig.serve(mug)
        group.add(chair(), fig.root, buzzer, stack, mug)
        this.scene.add(group)
        x = { id: p.id, fig, group, dir: v(), angle: NaN, stack, chips: -1, buzzer, lamp, mug }
        this.seats.push(x)
        fig.set('wave')
      } else if (x.fig.kind !== p.color) {
        x.group.remove(x.fig.root)
        x.fig = new Figure(p.color)
        x.fig.set('wave')
        x.mug.position.set(...MUG)
        x.fig.serve(x.mug)
        x.group.add(x.fig.root)
        x.stack.material = chipMat(p.color)
      }
      const a = this.demo ? (i - (n - 1) / 2) * 0.425 : seatAngle(i, n)
      if (a !== x.angle) {
        x.angle = a
        x.dir.set(Math.sin(a), 0, -Math.cos(a))
        x.group.position.copy(x.dir).multiplyScalar(1.93)
        x.group.rotation.y = -a
        // lokal: +z zeigt zur Tischmitte
        x.buzzer.position.set(0, TOP_Y, 0.82)
      }
      if (x.chips < 0) this.setStack(x, p.chips)
    })
  }
  private pint(i: number) {
    const k = new Kit()
    const stout = i % 3 !== 1
    k.add(lathe([[0, 0.006], [0.036, 0.006], [0.044, 0.13], [0, 0.13]], 24), std({ color: stout ? '#1b0c07' : '#c9791b', roughness: 0.16, emissive: stout ? '#000' : '#7a3c00', emissiveIntensity: 0.5 }))
    k.add(lathe([[0, 0.13], [0.044, 0.13], [0.0465, 0.152], [0.03, 0.159], [0, 0.16]], 24), std({ color: '#f5e7c8', roughness: 0.9 }))
    k.add(lathe([[0, 0], [0.039, 0], [0.051, 0.168], [0.049, 0.168], [0.038, 0.006], [0, 0.006]], 28), std({ color: '#e9f2ee', roughness: 0.05, transparent: true, opacity: 0.09, depthWrite: false }))
    const g = new T.Group()
    k.build(g, true, false)
    g.position.set(...MUG)
    return g
  }
  /** Offener Kontostand als Türmchen vor dem Spieler */
  private setStack(x: Seat, chips: number) {
    x.chips = chips
    const n = Math.min(48, Math.max(0, Math.round(chips / 80 / (this.s?.lvl ?? 1))))
    const m = new T.Matrix4()
    for (let i = 0; i < n; i++) {
      const col = Math.floor(i / 8)
      const cx = 0.3 + (col % 3) * 0.135, cz = 0.74 + Math.floor(col / 3) * 0.13 + (col % 3) * 0.02
      const j = Math.sin(i * 12.9 + x.angle) * 0.004
      m.makeRotationY(i * 1.7).setPosition(cx + j, TOP_Y + CH / 2 + (i % 8) * CH, cz - j)
      x.stack.setMatrixAt(i, m)
    }
    x.stack.count = n
    x.stack.instanceMatrix.needsUpdate = true
  }

  // ---------- Lostopf ----------
  private potDown() {
    if (this.potState === 'here' || this.potState === 'down') return
    this.potState = 'down'
    this.potT = 0
    this.rig.visible = true
  }
  private potUp() {
    if (this.potState === 'away' || this.potState === 'up') return
    this.potState = 'up'
    this.potT = 0
  }
  private clearHeap() {
    this.heap.clear()
    this.flies.forEach((f) => f.mesh.removeFromParent())
    this.flies = []
  }
  private after(sec: number, f: () => void) { this.later.push({ at: this.t + sec, f }) }
  private throwFrom(x: Seat, level: number) {
    const count = [0, 3, 7, 13][level]
    x.fig.throwChips()
    for (let i = 0; i < count; i++)
      this.after(0.2 + i * 0.055, () => {
        const n = this.heap.children.length + this.flies.length
        const a = n * 2.4, r = 0.175 * Math.sqrt(((n * 7) % 13) / 13)
        const y = 0.12 + Math.min(0.3, n * 0.0042) - r * 0.12
        this.fly(x.fig.kind, x.fig.handWorld(), v(Math.cos(a) * r, TOP_Y + y, Math.sin(a) * r), 0.72 + Math.random() * 0.16, 0.62 + Math.random() * 0.22, (m) => {
          this.heap.attach(m)
          this.onClink()
        })
      })
  }
  private fly(color: number, from: T.Vector3, to: T.Vector3, dur: number, arc: number, done: (m: T.Mesh) => void) {
    const mesh = new T.Mesh(chipGeo, chipMat(color))
    mesh.castShadow = true
    mesh.position.copy(from)
    this.scene.add(mesh)
    const turn = () => (Math.random() < 0.5 ? -1 : 1) * Math.PI * 2 * (1 + Math.floor(Math.random() * 3))
    this.flies.push({ mesh, from: from.clone(), to, t: 0, dur, arc, spin: v(turn() + (Math.random() - 0.5) * 0.5, Math.random() * 9, turn() * 0.5 + (Math.random() - 0.5) * 0.5), done: () => done(mesh) })
  }

  // ---------- Spielstand übernehmen ----------
  sync(s: State) {
    this.s = s
    this.layout(s)
    const r = s.r
    const rk = s.phase === 'lobby' ? 'lobby' : String(s.idx)
    if (rk !== this.roundKey) {
      this.roundKey = rk
      this.thrown.clear()
      this.waiting = []
      if (this.potState !== 'away') this.potUp()
      this.after(this.potState === 'away' ? 0 : 1.8, () => this.clearHeap())
      this.seats.forEach((x) => {
        if (x.fig.gone || x.fig.flying) { x.fig.back(); this.marked.delete(x.id); x.fig.set('wave') }
        else if (x.fig.armed) x.fig.arm(false)
      })
    }
    // Ruß hält genau eine Runde: Sobald die nächste ausgezahlt ist, klopft sich der Vogel ab
    for (const [id, at] of [...this.marked]) if (s.phase === 'lobby' || s.phase === 'final' || s.idx > at + 1 || (s.idx === at + 1 && (['payout', 'double'].includes(s.phase) || (extraOf(s) || !!s.gun)))) {
      const x = this.seat(id)
      if (x?.fig.hit) continue
      this.marked.delete(id)
      if (!x) continue
      x.fig.soot(false)
      this.smoke(x.fig.headWorld().setY(1.1), 8, 0.12)
    }
    const pk = rk + s.phase + s.seq
    const fresh = pk !== this.phaseKey
    this.phaseKey = pk

    // Einsätze: sobald jemand setzt, fliegt sein Wurf in den Topf (nur grobe Menge)
    if (r) {
      const want: [string, number][] = Object.entries(r.bets).map(([id, b]) => [id, rough(b.amt, s.lvl)])
      if (r.kind === 'normal' && r.selfStake !== null && !['stake', 'quote'].includes(s.phase)) want.push([r.who[0], rough(r.selfStake, s.lvl)])
      if (['bet', 'lift'].includes(s.phase)) for (const [id, level] of want) if (!this.thrown.has(id)) {
        this.thrown.add(id)
        // Nach dem Setzen: zufrieden, siegessicher oder schon wieder unsicher
        if (Math.random() < 0.6) this.after(1.7, () => this.bit(id, ['smug', 'nod', 'wring', 'sip', 'coin']))
        if (level) this.waiting.push({ id, level })
      }
    }
    if (fresh) { this.enter(s); this.react(s) }
    if (s.phase === 'bet' && s.papagei?.at && this.told !== s.idx) this.squawk(s)
    this.hands(s, fresh)
    this.pass(s)
    this.moods(s)
    for (const p of s.players) {
      const x = this.seat(p.id)!
      if (x.chips !== p.chips) {
        if (s.phase === 'kasse') { x.chips = p.chips; this.after(1.6, () => this.setStack(x, p.chips)) } else if (s.phase === 'bank') { x.chips = p.chips; this.after(3.4, () => this.setStack(x, p.chips)) } else if (s.phase === 'payout') { x.chips = p.chips; this.after(2.1, () => this.setStack(x, p.chips)) } else this.setStack(x, p.chips)
      }
      x.stack.visible = !hidden(s)
      const pair = s.phase === 'karte' && s.ehe?.open ? -1 : s.ehe?.who.indexOf(p.id) ?? -1
      if (x.fig.wed(pair < 0 ? null : pair ? 'veil' : 'hat')) this.smoke(x.fig.headWorld().add(v(0, 0.2, 0)), 6, 0.1)
      const on = !!r && ((r.kind === 'duel' && r.who.includes(p.id)) || (r.kind === 'team' && [...r.teams.A, ...r.teams.B].includes(p.id)))
      x.buzzer.visible = on
      x.lamp.emissiveIntensity = r?.buzzed === p.id ? 3.2 : 0.15
    }
  }

  private enter(s: State) {
    const r = s.r
    const at = (kind: Shot, ids: string[] = [], dur = 1.6) => this.goto(kind, ids, dur)
    const who = r?.who[0] ?? ''
    const single = !!r && isSolo(r.kind) && !!who
    const extra = extraOf(s) || ['runde', 'halbzeit'].includes(s.phase)
    const call = !extra && !!r && VISITS.includes(r.kind) && s.phase !== 'bank'
    if (s.phase !== 'bank' && !s.casino && !s.bar && !s.elster && !s.uhu?.open && !s.koffer && !s.ehe?.open && !s.testament && !(s.spatz && s.phase !== 'payout') && !(call && ['title', 'karte', 'quote', 'bet', 'lift', 'answer', 'reveal', 'shot'].includes(s.phase))) this.sendHome()
    if (!s.casino && this.casino.hide()) { this.smoke(v(0, 1, 0), 14, 0.2); this.onSound('pop'); this.sweep() }
    if (!s.kampf) this.clearRing()
    this.prison(s)
    if (!s.koffer && this.suitcase) { this.suitcase.g.removeFromParent(); this.suitcase = null }
    if (call && this.call(s)) return
    switch (s.phase) {
      case 'lobby': this.told = -1; return at('lobby', [], 2.2)
      case 'title':
        if (single) { this.seat(who)?.fig.set('wave'); return at('close', [who]) }
        return at('wide', [], 1.8)
      case 'karte': return extra ? at('wide') : undefined
      case 'runde': return this.flyIn(s)
      case 'wahl': return at('close', [who])
      case 'halbzeit': {
        // Vom Letzten zum Ersten, einer nach dem anderen
        const go = this.timer(s), ids = halfOrder(s), step = HALF(ids.length)
        at('wide', [], 0.8)
        ids.forEach((id, i) => go(0.8 + i * step, () => { this.goto('close', [id], Math.min(0.9, step * 0.75)); this.passing = id; this.moods(s); if (i === ids.length - 1) this.onSound('cash') }))
        return
      }
      case 'tresen': case 'zeche': return this.tab(s)
      case 'roulette': case 'einsatz': case 'kugel': case 'karten': case 'haus': case 'kasse': return this.deal(s)
      case 'stake': case 'double': return at('close', [who])
      case 'quote': return single ? at('close', [who], 1.1) : at('duo', r!.who)
      case 'weiter': return at('pay')
      case 'kampf': case 'hiebe': case 'ko': return this.brawl(s)
      case 'elster': case 'raten': case 'ertappt': return this.thief(s)
      case 'uhu': case 'orakel': return this.seer(s)
      case 'razzia': case 'verhoer': case 'kaefig': return this.raid(s)
      case 'koffer': case 'auf': return this.smuggle(s)
      case 'hochzeit': case 'scheidung': return this.wedding(s)
      case 'testament': case 'erbe': case 'siegel': case 'erbt': return this.ghost(s)
      case 'lie': case 'poll': case 'emoji': case 'geloest': return at('top')
      case 'bid': return at('wide')
      case 'sold': return at('close', [who])
      case 'blitz': case 'liste': return at('close', [who], 1.2)
      case 'bet': {
        const q = questionVisible(s) && r!.kind !== 'bluff'
        const seq = s.seq
        if (r!.kind === 'bluff') at('pay')
        else if (q) { at('top'); this.after(6, () => this.s?.seq === seq && this.s.phase === 'bet' && this.told !== s.idx ? at('pot') : undefined) } else at('pot')
        this.after(q ? 5.6 : 0.7, () => { if (this.s?.seq === seq && this.s.phase === 'bet') this.potDown() })
        return
      }
      case 'lift': this.potDown(); return at('pot', [], 1)
      case 'answer':
        if (answering(s).length > 1) return at('top')
        return at('close', [r!.buzzed ?? who], r!.buzzed ? 0.8 : 1.5)
      case 'buzz': return at('top', [], 1.3)
      case 'reveal':
        if (s.spatz && !r!.ok[who]) return this.dust(s)
        if (['all', 'near', 'geier', 'bluff', 'wer', 'finale'].includes(r!.kind)) return at('pay')
        if (single) return at('close', [who])
        return r!.winner ? at('close', [r!.winner]) : at('wide')
      case 'payout': {
        at('pay')
        const full = this.heap.children.length > 0
        if (full) this.potDown()
        const t0 = full ? 1.15 : 0.5
        const from = () => v((Math.random() - 0.5) * 0.2, full ? TOP_Y + 0.34 : 2.6, (Math.random() - 0.5) * 0.2)
        const sums = new Map<string, number>()
        r!.pays.forEach((p) => sums.set(p.pid, (sums.get(p.pid) ?? 0) + p.delta))
        for (const [id, sum] of sums) if (sum > 0) {
          const x = this.seat(id)!
          const n = Math.min(16, 3 + Math.round(sum / 60))
          for (let i = 0; i < n; i++) this.after(t0 + i * 0.07, () => {
            const to = x.group.localToWorld(v(0.3 + (i % 3) * 0.13, TOP_Y + 0.05 + i * 0.006, 0.76))
            this.heap.children[this.heap.children.length - 1]?.removeFromParent()
            this.fly(x.fig.kind, from(), to, 0.8, 0.75, (m) => { this.onClink(); this.after(0.5, () => m.removeFromParent()) })
          })
        }
        if (full) this.after(3.6, () => this.potUp())
        return
      }
      case 'dreck': case 'stoss': case 'schnapp': return this.dust(s)
      case 'say': return at('close', [dummTurn(s)], 1.1)
      case 'judge': return
      case 'vote': return at('wide')
      case 'voted': {
        at('close', [r!.loser!])
        const p = s.players.find((x) => x.id === r!.loser)
        if (p && p.lives <= 0) this.after(1.6, () => { this.seat(p.id)?.fig.fly(); this.goto('chase', [p.id], 0.9) })
        return
      }
      case 'debts': return at('pay')
      case 'aim': {
        const x = this.seat(s.gun!.by)
        x?.fig.arm(true)
        this.after(0.5, () => this.onSound('pump'))
        return at('close', [s.gun!.by], 1.1)
      }
      case 'wurf': case 'brand': case 'loeschen': return this.molotov(s)
      case 'shot': return this.shoot(s.gun!.by, s.gun!.at!, s.gun!.amt)
      case 'bank': return this.visit(s)
      case 'granate': return this.dropNade(s)
      case 'heiss': return at('ring', [], 0.9)
      case 'boom': return this.explode(s)
      case 'final': return at('final', [ranking(s)[0].id], 2.2)
    }
  }

  private moods(s: State) {
    const r = s.r
    const set = (id: string, m: Mood) => { const f = this.seat(id)?.fig; if (f && !(f.mood === 'wave' && m === 'idle')) f.set(m) }
    for (const p of s.players) {
      let m: Mood = 'idle'
      if (r) {
        const mine = isSolo(r.kind) && r.who[0] === p.id
        switch (s.phase) {
          case 'stake': if (mine) m = 'think'; break
          case 'quote': if (mine) m = 'nervous'; break
          case 'bet': m = mine ? 'nervous' : r.bets[p.id] || (r.kind === 'duel' && r.who.includes(p.id)) ? 'idle' : 'think'; break
          case 'answer': m = (answering(s).length > 1 ? r.typed[p.id] === undefined : answering(s)[0] === p.id) ? 'think' : 'idle'; break
          case 'lie': m = r.lies[p.id] === undefined ? 'think' : 'idle'; break
          case 'weiter': m = r.fallen!.includes(p.id) ? 'sad' : climbing(r).includes(p.id) ? (r.go![p.id] === undefined ? 'think' : 'nervous') : 'idle'; break
          case 'bid': m = r.bids[p.id] === undefined ? 'think' : 'nervous'; break
          case 'poll': m = r.polls[p.id] ? 'idle' : 'think'; break
          case 'wahl': if (mine) m = 'think'; break
          case 'sold': if (mine) m = 'cheer'; break
          case 'emoji': m = r.emo!.hit.includes(p.id) ? 'cheer' : 'think'; break
          case 'geloest': m = r.emo!.hit.includes(p.id) ? 'cheer' : 'sad'; break
          case 'blitz': case 'liste': if (mine) m = 'ready'; break
          case 'buzz': m = (r.kind === 'team' ? r.teams.A.includes(p.id) || r.teams.B.includes(p.id) : r.who.includes(p.id)) && !r.locked.includes(p.id) ? 'ready' : 'idle'; break
          case 'say': if (dummTurn(s) === p.id) m = 'think'; break
          case 'judge': if (dummTurn(s) === p.id) m = 'nervous'; break
          case 'double': if (mine) m = 'think'; break
          case 'voted': if (r.loser === p.id) m = 'sad'; break
          case 'reveal': if (r.kind === 'wer') m = elected(s).includes(p.id) ? 'nervous' : 'idle'; else if (r.kind === 'blitz' || r.kind === 'liste') m = mine && (r.points > 2 || r.found.length > 2) ? 'cheer' : mine ? 'sad' : 'idle'; else if (mine) m = 'nervous'; else if (r.winner === p.id) m = 'cheer'; break
          case 'payout': {
            const sum = r.pays.filter((x) => x.pid === p.id).reduce((a, b) => a + b.delta, 0)
            m = sum > 0 ? 'cheer' : sum < 0 ? 'sad' : 'idle'
            break
          }
        }
        if (s.phase === 'reveal' && mine && isSingle(r.kind)) {
          const ok = r.ok[p.id], seq = s.seq
          if (this.revealed === seq) m = ok ? 'cheer' : 'sad'
          else if (this.revealing !== seq) { this.revealing = seq; this.after(1.6, () => { this.revealed = seq; if (this.s?.seq === seq) { this.moods(this.s); this.verdict(this.s, p.id, !!ok) } }) }
        }
        if (s.phase === 'answer' && r.buzzed === p.id && this.buzzedSeq !== s.seq) { this.buzzedSeq = s.seq; this.seat(p.id)?.fig.buzz() }
      }
      const c = s.casino
      if (c && s.phase !== 'karte') {
        const over = !!c.hands[p.id] && handValue(c.hands[p.id]) > 21
        m = s.phase === 'kugel' ? 'nervous' : s.phase === 'haus' ? (over ? 'sad' : 'nervous') : s.phase === 'kasse' ? ((c.out[p.id] ?? 0) > 0 ? 'cheer' : c.out[p.id] ? 'sad' : 'idle') : over ? 'sad' : c.ready.includes(p.id) ? 'idle' : 'think'
      }
      if (s.kampf && s.phase !== 'karte') { const o = s.kampf.out[p.id] ?? 0; m = s.phase === 'kampf' ? (s.kampf.bets[p.id] ? 'idle' : 'think') : s.phase === 'hiebe' ? (s.kampf.bets[p.id] ? 'nervous' : 'idle') : o > 0 ? 'cheer' : o < 0 ? 'sad' : 'idle' }
      if (s.phase === 'elster') m = 'nervous'
      if (s.phase === 'raten') m = s.elster!.picks[p.id] ? 'idle' : 'think'
      if (s.phase === 'ertappt') m = this.billed !== s.seq ? 'nervous' : p.id === s.elster!.at ? 'sad' : (s.elster!.out[p.id] ?? 0) > 0 ? 'cheer' : 'idle'
      if (s.phase === 'uhu') m = s.uhu!.picks[p.id] === undefined ? 'think' : 'idle'
      if (s.phase === 'orakel') m = this.billed !== s.seq ? 'nervous' : (s.uhu!.out[p.id] ?? 0) > 0 ? 'cheer' : 'sad'
      if (s.phase === 'razzia') m = 'nervous'
      if (s.phase === 'verhoer') m = s.razzia!.picks[p.id] ? 'nervous' : 'think'
      if (s.phase === 'kaefig') m = this.billed !== s.seq ? 'nervous' : p.id === s.razzia!.loser ? 'sad' : 'cheer'
      if (s.phase === 'koffer') m = p.id === s.koffer!.at ? 'think' : 'idle'
      if (s.phase === 'auf') m = this.billed !== s.seq ? 'nervous' : p.id !== s.koffer!.at ? 'idle' : s.koffer!.money === s.koffer!.take ? 'cheer' : s.koffer!.take ? 'idle' : 'sad'
      if (s.ehe?.open && s.phase !== 'karte') m = s.phase === 'hochzeit' ? 'cheer' : !s.ehe.who.includes(p.id) ? 'idle' : (s.ehe.amt > 0) === (p.id === s.ehe.who[1]) && s.ehe.amt ? 'cheer' : s.ehe.amt ? 'sad' : 'idle'
      if (s.phase === 'testament') m = 'nervous'
      if (s.phase === 'erbe') m = s.testament!.picks[p.id]?.[s.testament!.no] ? 'idle' : 'think'
      if (s.phase === 'siegel') m = s.testament!.picks[p.id]?.[s.testament!.no]?.text === s.testament!.qs[s.testament!.no].a[0] ? 'cheer' : 'sad'
      if (s.phase === 'erbt') m = this.billed !== s.seq ? 'nervous' : s.testament!.heir === p.id ? 'cheer' : 'sad'
      if (s.phase === 'dreck' && r) m = r.who[0] === p.id ? 'sad' : 'idle'
      if (s.phase === 'stoss') m = rivals(s).includes(p.id) ? 'ready' : 'sad'
      if (s.phase === 'schnapp') m = s.spatz!.at === p.id ? 'think' : r!.who[0] === p.id ? 'sad' : 'nervous'
      if (s.phase === 'reveal' && s.spatz && r && !r.ok[r.who[0]]) m = s.spatz.win === p.id && this.billed === s.seq ? 'cheer' : r.who[0] === p.id || s.spatz.said.some((x) => x.pid === p.id) ? 'sad' : 'idle'
      if (s.phase === 'halbzeit') m = this.passing !== p.id ? 'idle' : halfOrder(s).at(-1) === p.id ? 'cheer' : halfOrder(s)[0] === p.id ? 'sad' : 'wave'
      if (s.phase === 'tresen') m = s.bar!.by === p.id ? 'think' : 'nervous'
      if (s.phase === 'zeche') m = this.billed !== s.seq ? (s.bar!.at === p.id ? 'nervous' : 'idle') : s.bar!.at === p.id ? 'sad' : s.bar!.by === p.id ? 'cheer' : 'idle'
      if (s.phase === 'debts' && p.loans.length) m = 'sad'
      if (s.phase === 'aim' && s.gun?.by !== p.id) m = 'nervous'
      if (s.phase === 'shot') m = s.gun?.at === p.id ? (this.bang ? 'idle' : 'nervous') : 'idle'
      if (r?.kind === 'don' && ['title', 'reveal'].includes(s.phase)) m = this.marked.get(p.id) === s.idx ? 'idle' : 'nervous'
      if (s.phase === 'wurf') m = s.molo!.by === p.id ? 'idle' : 'nervous'
      if (s.phase === 'brand') m = this.billed !== s.seq ? 'nervous' : p.id === s.molo!.by ? 'cheer' : p.id === s.molo!.at ? 'nervous' : 'idle'
      if (s.phase === 'loeschen') m = p.id !== s.flame!.pid ? 'idle' : this.billed !== s.seq ? 'nervous' : s.flame!.saved ? 'cheer' : 'sad'
      if (s.phase === 'granate') m = 'nervous'
      if (s.phase === 'heiss') m = s.nade!.at === p.id ? 'hot' : 'nervous'
      if (s.phase === 'boom') m = s.nade!.at === p.id ? 'idle' : this.laugh === s.seq ? 'cheer' : 'nervous'
      if (s.phase === 'final') m = ranking(s)[0].id === p.id ? 'cheer' : ranking(s).at(-1)!.id === p.id ? 'sad' : 'idle'
      set(p.id, m)
    }
  }
  private passing = ''
  private billed = -1
  private revealed = -1
  private revealing = -1
  private buzzedSeq = -1

  // ---------- Kamera ----------
  private goto(kind: Shot, ids: string[], dur: number) {
    if (this.shot.kind === kind && this.shot.ids.join() === ids.join()) return
    this.from = { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), fov: this.cam.fov }
    this.shot = { kind, ids }
    this.cut = 0
    this.cutDur = dur
    this.since = 0
  }
  private target(): { p: T.Vector3; look: T.Vector3; fov: number } {
    const t = this.t
    const x = this.seat(this.shot.ids[0] ?? '')
    const right = x ? v(-x.dir.z, 0, x.dir.x) : v(1, 0, 0)
    // Sitzt jemand mit dem Rücken zur Kamera, schaut sie von weiter oben über alle hinweg
    if (this.seats.some((s) => Math.abs(s.angle) > 1.7)) switch (this.shot.kind) {
      case 'lobby': return { p: v(0.2 + Math.sin(t * 0.13) * 0.5, 2.78, 4.3), look: v(-0.95, 0.72, 0.1), fov: 56 }
      case 'wide': return { p: v(Math.sin(t * 0.25) * 0.35, 2.78, 4.1), look: v(0, 0.72, 0.1), fov: 52 }
      case 'pot': return { p: v(Math.sin(t * 0.22) * 0.35, 2.78, 3.7), look: v(0, 0.85, 0), fov: 52 }
      case 'pay': return { p: v(-0.15 + Math.sin(t * 0.22) * 0.2, 2.8, 4.1), look: v(0.95, 0.72, 0.1), fov: 55 }
    }
    switch (this.shot.kind) {
      case 'chase': {
        const at = x ? x.fig.headWorld() : v(0, 1.4, -2)
        return { p: v(0, 1.45, 0).addScaledVector(v(at.x, 0, at.z).normalize(), -0.5), look: at.setY(at.y - 0.42), fov: 56 }
      }
      case 'intro': return { p: v(Math.sin(t * 0.16) * 0.9, 1.72 + Math.sin(t * 0.23) * 0.1, 3.1 + Math.sin(t * 0.11) * 0.25), look: v(0, 1.52, -0.5), fov: 56 }
      case 'lobby': return { p: v(0.2 + Math.sin(t * 0.13) * 1.1, 1.75 + Math.sin(t * 0.19) * 0.12, 3.95), look: v(-1.02, 1.12, -0.6), fov: 50 }
      case 'wide': return { p: v(Math.sin(t * 0.25) * 0.5, 1.72, 2.95), look: v(0, 1.02, -0.5), fov: 54 }
      case 'duo': {
        const y = this.seat(this.shot.ids[1] ?? '')
        const mid = x && y ? x.dir.clone().add(y.dir).multiplyScalar(0.5) : v()
        const d = mid.lengthSq() > 0.08 ? mid.clone().normalize() : right
        return { p: d.clone().multiplyScalar(-2).setY(1.85), look: mid.multiplyScalar(1.5).setY(1.0), fov: 56 }
      }
      case 'top': {
        // Tisch samt Figuren soll immer ganz ins Bild passen
        const half = 2.18 * Math.max(1, 1.45 / this.cam.aspect)
        return { p: v(0, TOP_Y + half / Math.tan(T.MathUtils.degToRad(19)), 0.012), look: v(0, TOP_Y, 0), fov: 38 }
      }
      case 'gun': {
        // über die Schulter des Schützen auf das Opfer
        const y = this.seat(this.shot.ids[1] ?? '')
        const a = x?.group.position
        if (!a || !y) return { p: v(0, 1.7, 3), look: v(0, 1, 0), fov: 50 }
        const to = y.group.position.clone().sub(a).setY(0)
        const far = to.length()
        to.normalize()
        // die Seite zur Tischmitte hin, sonst stehen Nachbarn im Weg
        const side = v(-to.z, 0, to.x)
        if (side.dot(a) > 0) side.negate()
        return { p: a.clone().addScaledVector(to, -0.35).addScaledVector(side, far < 1.6 ? 1.15 : 0.62).setY(1.92), look: y.group.position.clone().addScaledVector(to, -far * 0.22).setY(1.12), fov: far < 1.6 ? 60 : 46 }
      }
      case 'visit': {
        if (!x) return { p: v(0, 1.7, 3), look: v(0, 1, 0), fov: 50 }
        const g = this.spot(x)
        const mid = x.group.position.clone().lerp(g, 0.5).setY(0)
        return { p: mid.clone().normalize().multiplyScalar(-0.62 + Math.sin(t * 0.3) * 0.04).setY(1.55), look: mid.setY(1.16), fov: 50 }
      }
      // Auftritt durch die Tür: von unten, der Besucher kommt auf die Kamera zu
      case 'boss': return { p: v(0.35 + Math.sin(t * 0.3) * 0.05, 1.12, 0.45), look: v(0, 1.45, 2.6), fov: 47 }
      // Großer Auftritt durch die Tür: erst nur die Füße im Nebel, dann fährt die Kamera am Körper hoch und weicht über den Tisch zurück
      case 'entry': {
        const g = this.guest && !this.guest.gone ? this.guest.group.position : this.cops[0]?.group.position ?? v(0, 0, 3), z = Math.max(2.4, g.z), k = ease(clamp01((this.since - 0.75) / 1.6)), e = this.guest && !this.guest.gone ? this.guest.fig.headWorld().y : 1.5
        const a = v(0.5, 0.2, 2.9), b = v(Math.sin(t * 0.3) * 0.05, 1.28, this.guest && !this.guest.gone ? 1.62 : 1.72)
        const p = a.lerp(b, k)
        p.y += Math.sin(k * Math.PI) * 0.45
        return { p, look: v(0, 0.28, z).lerp(v(0, e - 0.05, z - 0.1), k), fov: 52 + k * 10 }
      }
      // Einflug: aus der Tischmitte dem Vogel hinterher
      case 'sky': {
        const d = this.guest ? v(Math.sin(this.guest.a), 0, -Math.cos(this.guest.a)) : v(0, 0, -1)
        return { p: d.multiplyScalar(-1.0).setY(1.62), look: this.track.clone().setY(this.track.y - (this.guest?.kind === PAPAGEI ? 0.55 : 0)), fov: 60 }
      }
      // Über den Lauf auf das grimmige Gesicht
      case 'iron': {
        if (!this.guest) break
        const a = this.guest.group.rotation.y, d = v(Math.sin(a), 0, Math.cos(a)), g = this.guest.group.position, side = v(-d.z, 0, d.x), y = this.guest.fig.headWorld().y
        if (side.dot(g) > 0) side.negate()
        return { p: g.clone().addScaledVector(d, 1.3).addScaledVector(side, 1.0).setY(y - 0.1), look: g.clone().addScaledVector(d, 0.5).setY(y - 0.12), fov: 46 }
      }
      // Zeitlupe: neben der Kugel her
      case 'bullet': {
        if (!this.slug) break
        const d = this.slug.to.clone().sub(this.slug.from).setY(0).normalize(), side = v(-d.z, 0, d.x)
        if (side.dot(this.slug.to) > 0) side.negate()
        const mid = this.slug.from.clone().lerp(this.slug.to, 0.35).lerp(this.slug.m.position, 0.35)
        return { p: mid.clone().addScaledVector(side, 1.15).addScaledVector(d, -0.12).add(v(0, 0.12, 0)), look: mid, fov: 42 }
      }
      // Rundenstart: von der Tür, vom Fenster oder vom Kamin hinein zum Tisch
      case 'enter': {
        const u = 1 - Math.pow(1 - clamp01(this.flight0 / 3.3), 2.6), way = [[v(0.5, 1.5, 5.15), v(0, 1.25, 0)], [v(4.5, 2.75, 3.3), v(-0.6, 1.0, -0.4)], [v(-3.9, 1.35, 3.7), v(0.8, 1.2, -1)]][(this.s?.shown ?? 0) % 3]
        const back = this.seats.some((q) => Math.abs(q.angle) > 1.7)
        const end = back ? v(0, 2.78, 4.1) : v(0, 1.72, 2.95), to = back ? v(0, 0.72, 0.1) : v(0, 1.02, -0.5)
        const p = way[0].clone().lerp(end, u)
        p.y += Math.sin(u * Math.PI) * 0.35
        return { p, look: way[1].clone().lerp(to, u), fov: 44 + (back ? 8 : 10) * u }
      }
      case 'dealer': {
        const back = this.seats.some((q) => Math.abs(q.angle) > 1.7)
        // Das Casino eröffnet mit einem Schwenk von hoch oben
        const up = this.s?.phase === 'roulette' || this.s?.phase === 'karten' ? 1 - ease(clamp01(this.since / 3)) : 0, w = up * 1.1
        const r = (back ? 3.0 : 2.65) - up * 0.9
        return { p: v(Math.sin(t * 0.22) * 0.3 * (1 - up) + Math.sin(w) * r, (back ? 3.0 : 2.5) + up * 0.55, Math.cos(w) * r), look: v(0, back ? 0.84 : 0.98, -0.18), fov: back ? 52 : 50 }
      }
      case 'wheel': { const k = clamp01(this.hold / 5.5); return { p: v(0.55 - k * 0.5 + Math.sin(t * 0.3) * 0.05, 1.95 - k * 0.22, 0.95 - k * 0.3), look: v(0, TOP_Y + 0.03, -0.14), fov: 46 } }
      // Blick vom Tisch auf beide Fenster, kurz bevor es kracht
      case 'crash': return { p: v(-0.9 + clamp01(this.hold / 3) * 0.35, 2.15, 0.25), look: v(5, 2.0, 0), fov: 50 }
      // Tief am Tischrand, kreist um die Kämpfer
      case 'duel': { const a = -Math.sin(t * 0.7) * 0.75; return { p: v(Math.sin(a) * 1.5, 2.12 + Math.sin(t * 0.6) * 0.1, Math.cos(a) * 1.5), look: v(0, 1.36, 0), fov: 58 } }
      case 'brawl': return { p: v(Math.sin(t * 0.35) * 0.22, 2.2, 1.6), look: v(0, 1.36, 0), fov: 60 }
      // Vor dem Richter oder dem Wahrsager: aus der Tischmitte hinauf
      case 'court': case 'seer': {
        const g = this.guest, d = g ? v(Math.sin(g.a), 0, -Math.cos(g.a)) : v(0, 0, -1), court = this.shot.kind === 'court'
        const back = this.seats.some((q) => Math.abs(q.angle) > 1.7) ? 0.35 : 0
        // langsame Fahrt auf den Besucher zu
        const push = ease(clamp01(this.since / 7)) * 0.3
        return { p: d.clone().multiplyScalar((court ? -1.15 : -0.75 - back * 0.5) + push).add(v(Math.sin(t * 0.25) * 0.12, (court ? 1.95 : 1.75) + back * 0.4, 0)), look: d.clone().multiplyScalar(g?.r ?? 2).setY(court ? 1.5 : 1.22), fov: court ? 46 : 47 }
      }
      case 'jail': {
        if (!x) break
        return { p: x.dir.clone().multiplyScalar(-1.15 + Math.sin(t * 0.3) * 0.05).setY(1.95), look: x.dir.clone().multiplyScalar(2).setY(1.08), fov: 56 }
      }
      case 'bank21': return { p: v(Math.sin(t * 0.3) * 0.08, 2.05, 1.4), look: v(0, TOP_Y, 0.02), fov: 47 }
      // Dynamit: der ganze Tisch im Bild, leicht kreisend
      case 'ring': return { p: v(Math.sin(t * 0.5) * 0.7, 3.0, 3.5), look: v(0, 0.86, 0.02), fov: 54 }
      case 'pot': return { p: v(Math.sin(t * 0.22) * 0.45, 2.18, 2.75), look: v(0, 0.98, -0.1), fov: 48 }
      case 'pay': return { p: v(-0.15 + Math.sin(t * 0.22) * 0.25, 2.35, 3.05), look: v(0.95, 0.92, -0.1), fov: 50 }
      case 'final': case 'close': default: break
    }
    {
      {
        if (!x) return { p: v(0, 1.7, 3), look: v(0, 1, 0), fov: 50 }
        const fin = this.shot.kind === 'final'
        const side = fin ? 0.15 : 0.42 + Math.sin(t * 0.3) * 0.06
        const p = x.dir.clone().multiplyScalar(fin ? -0.75 : -0.38 + clamp01(this.hold / 9) * 0.22).addScaledVector(right, side).setY(fin ? 1.42 : 1.5)
        const look = x.dir.clone().multiplyScalar(1.85).setY(fin ? 1.36 : this.s?.phase === 'quote' ? 1.2 : 1.0)
        if (fin) look.addScaledVector(right, 0.72)
        return { p, look, fov: fin ? 46 : this.s?.phase === 'quote' ? 39 : 43 }
      }
    }
  }
  private hold = 0
  /** Sekunden seit dem Wechsel auf diese Einstellung */
  private since = 0
  /** Geglätteter Blickpunkt, wenn die Kamera einem Vogel im Flug folgt */
  private track = v()
  /** Sekunden seit Beginn der Kamerafahrt am Rundenstart */
  private flight0 = 0
  private flyIn(s: State) {
    // Harter Schnitt an den Startpunkt, der Fernseher blendet dabei kurz ab
    this.flight0 = s.total && s.until ? 0 : 3.4
    this.shot = { kind: 'enter', ids: [] }
    this.cut = 1
    this.seats.forEach((x, i) => { if ((i + s.idx) % 3 === 0) this.after(0.6 + i * 0.12, () => x.fig.mood === 'idle' && x.fig.set('wave')) })
  }
  private camera(dt: number) {
    const was = this.cut
    this.cut = Math.min(1, this.cut + dt / this.cutDur)
    if (was < 1) this.hold = 0
    else this.hold += dt
    // die Verfolgerkamera steht in der Tischmitte, genau da, wo der Topf hängt
    if (['chase', 'gun', 'visit', 'boss', 'entry', 'sky', 'iron', 'bullet', 'ring', 'enter', 'dealer', 'wheel', 'bank21', 'brawl', 'crash', 'duel', 'court', 'seer', 'jail'].includes(this.shot.kind) || (this.shot.kind === 'close' && this.s?.phase === 'aim')) this.rig.visible = false
    else if (this.potState !== 'away' && this.cut > 0.6) this.rig.visible = true
    this.flight0 += dt
    this.since += dt
    if (this.shot.kind === 'sky' && this.guest) this.track.lerp(this.guest.group.position.clone().add(v(0, 1.15, 0)), this.since < 0.05 ? 1 : 1 - Math.exp(-dt * 7))
    const g = this.target()
    const m = new T.Matrix4().lookAt(g.p, g.look, v(0, 1, 0))
    const q = new T.Quaternion().setFromRotationMatrix(m)
    const k = ease(this.cut)
    this.cam.position.lerpVectors(this.from.p, g.p, k)
    // leichter Bogen, damit Fahrten nicht durch Köpfe und Topf gehen
    this.cam.position.y += Math.sin(k * Math.PI) * 0.28 * Math.min(1, this.from.p.distanceTo(g.p))
    this.cam.quaternion.slerpQuaternions(this.from.q, q, k)
    this.cam.fov = this.from.fov + (g.fov - this.from.fov) * k
    this.shake *= Math.exp(-dt * 5)
    if (this.shake > 0.002) this.cam.position.add(v((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake))
    this.cam.updateProjectionMatrix()
  }
  /** Durchmesser des Filzes auf dem Bildschirm in der Ansicht von oben (für die Frage). */
  feltPx() {
    const half = 2.18 * Math.max(1, 1.45 / this.cam.aspect)
    return (FELT_R / half) * this.canvas.parentElement!.clientHeight
  }

  // ---------- Bild für Bild ----------
  private avg = 0.016
  private detail = 1
  /** Schwache Grafik: erst die Auflösung etwas senken, dann das Kinobild abschalten, statt zu ruckeln */
  private pace(raw: number) {
    if (raw > 0.2) return
    this.avg += (raw - this.avg) * 0.02
    this.slow = this.avg > 0.0235 ? this.slow + raw : 0
    if (this.slow < 1.6) return
    this.slow = 0
    this.avg = 0.016
    if (this.detail > 0.72) this.detail *= 0.85
    else if (this.glow.on) this.glow.on = false
    else if (this.detail > 0.5) this.detail *= 0.85
    else return
    this.resize()
  }
  private frame(now: number) {
    this.raf = requestAnimationFrame(this.frame)
    const raw = (now - this.last) / 1000
    this.last = now
    const dt = Math.min(0.05, Math.max(0.001, raw))
    this.t += Math.min(raw, 0.25)
    this.pace(raw)

    const due = this.later.filter((x) => x.at <= this.t)
    this.later = this.later.filter((x) => x.at > this.t)
    due.forEach((x) => x.f())

    this.movePot(dt)
    if (this.potState === 'here' && this.waiting.length) {
      const w = this.waiting.shift()!
      const x = this.seat(w.id)
      if (x) this.throwFrom(x, w.level)
      this.busyUntil = Math.max(this.busyUntil, this.t + 1.9)
    }
    if (this.s?.phase === 'lift' && this.potState === 'here' && !this.waiting.length && this.t > this.busyUntil) this.potUp()

    for (const f of [...this.flies]) {
      f.t += dt / f.dur
      const k = Math.min(1, f.t)
      f.mesh.position.lerpVectors(f.from, f.to, k)
      f.mesh.position.y += Math.sin(Math.PI * Math.min(1, k)) * f.arc
      f.mesh.rotation.set(f.spin.x * k, f.spin.y * k, f.spin.z * k)
      if (k >= 1) { this.flies.splice(this.flies.indexOf(f), 1); f.done() }
    }
    this.gags(dt)
    this.focus()
    this.seats.forEach((x) => {
      if (x.fig.flying) this.flight(x)
      if (x.fig.hit) this.tumble(x)
      this.turn(x, dt)
      x.fig.update(dt, this.t)
      if (x.fig.shed) { this.feathers(x.fig.kind, x.fig.headWorld(), x.fig.shed); x.fig.shed = 0 }
    })
    this.walk(dt)
    this.scuffle(dt)
    this.police(dt)
    if (this.suitcase && this.lidT >= 0) { this.lidT += dt; const u = clamp01(this.lidT / 0.55); this.suitcase.lid.rotation.x = -(1 - Math.pow(1 - u, 3)) * 1.85 }
    this.slugs(dt)
    this.hotPotato(dt)
    this.bomb.update(dt)
    this.burn(dt)
    this.casino.update(dt)
    this.puff(dt)
    this.drift(dt)
    // Beim Duell schaut die Kamera über den Tisch: wer ihr direkt davor sitzt, wird ausgeblendet
    // Wer der Kamera beim Revolver-Duell im Bild steht, macht kurz Platz
    const near = this.shot.kind === 'iron' ? 1.5 : this.shot.kind === 'bullet' ? 1.25 : 0
    for (const x of this.seats) x.group.visible = !(near && (this.shot.kind === 'iron' || !this.shot.ids.includes(x.id)) && x.fig.headWorld().distanceTo(this.cam.position) < near) && !(this.shot.kind === 'duo' && !this.shot.ids.includes(x.id) && x.fig.headWorld().distanceTo(this.cam.position) < 1.35) && !(this.shot.kind === 'gun' && !this.shot.ids.includes(x.id) && x.fig.headWorld().distanceTo(this.cam.position) < 1) && !(this.shot.kind === 'boss' && Math.abs(x.angle) > 2.45)
    // echte Zeit: auch wenn der Rechner kurz stockt, kommt die Kamera pünktlich an
    this.camera(Math.min(0.5, Math.max(0.001, raw)))
    this.room.update(this.t, this.cam.position.y)
    this.glow.render()
    this.placePlates()
  }
  private busyUntil = 0

  /** Titelbild: alle Pechvögel sitzen im Halbkreis und machen Quatsch, bis jemand „Spielen“ drückt. */
  demo = false
  private nextGag = 1.2
  intro() {
    this.demo = true
    this.layout({ players: CAST.map((color, i) => ({ id: 'demo' + i, color, chips: 1000 })) } as unknown as State)
    this.shot = { kind: 'intro', ids: [] }
    this.cut = 1
  }
  endIntro() {
    if (!this.demo) return
    this.demo = false
    for (const x of this.seats) this.feathers(x.fig.kind, x.fig.headWorld().setY(1.3), 8)
  }
  /** Eine zufällige Einlage aus der Auswahl, sofern der Vogel gerade nichts Wichtigeres tut */
  private bit(id: string, from: Bit[], side?: number) {
    const f = this.seat(id)?.fig
    if (f && ['idle', 'think', 'nervous', 'ready'].includes(f.mood) && !f.armed) f.play(from[Math.floor(Math.random() * from.length)], side)
  }
  private react(s: State) {
    if (s.phase === 'dreck') return this.seats.forEach((x) => x.id !== s.r!.who[0] && this.after(0.3 + Math.random() * 0.9, () => this.bit(x.id, ['giggle', 'point', 'spark', 'spark', 'wring'])))
    if (s.phase === 'stoss' && s.spatz?.said.length) return this.seats.forEach((x) => this.after(0.1 + Math.random() * 0.4, () => this.bit(x.id, ['giggle', 'gasp', 'spark'])))
    const bits = REACT[s.phase]
    if (bits) for (const x of this.seats) if (Math.random() < 0.75) this.after(0.2 + Math.random() * 0.8, () => { if (this.s?.phase === s.phase) this.bit(x.id, bits) })
  }
  /** Auflösung: Schadenfreude oder Applaus, je nachdem, worauf man gesetzt hat */
  private verdict(s: State, who: string, ok: boolean) {
    for (const x of this.seats) {
      if (x.id === who || s.spatz) continue
      const b = s.r!.bets[x.id], won = b && (b.side === 'yes') === ok
      const from: Bit[] = !b ? (ok ? ['clap', 'nod', 'gasp'] : ['giggle', 'gasp', 'shrug']) : won ? (ok ? ['clap', 'clap', 'toast'] : ['giggle', 'point', 'point', 'smug']) : ok ? ['facepalm', 'shake', 'pound', 'shrug'] : ['gasp', 'facepalm', 'shake']
      this.after(0.1 + Math.random() * 0.6, () => this.bit(x.id, from))
    }
  }
  private nextChat = 3
  /** Regie: passende Marotten je Lage, dazu Getuschel und Zuprosten unter Nachbarn */
  private direct(dt: number) {
    const s = this.s
    if (!s || this.demo) return
    const left = s.until === null ? 1e9 : s.pausedLeft ?? s.until - now()
    const lone = ['answer', 'say', 'judge', 'double', 'wahl', 'stake', 'liste', 'blitz', 'auf', 'koffer', 'schnapp'].includes(s.phase)
    const calm = ['lobby', 'final', 'payout', 'title', 'runde', 'halbzeit', 'hochzeit', 'zeche', 'karte'].includes(s.phase)
    for (const x of this.seats) {
      x.fig.pool.idle = calm ? MOODY.party : lone ? MOODY.bored : s.phase === 'bet' || s.phase === 'answer' ? MOODY.placed : MOODY.polite
      // Läuft die Zeit ab, wird aus Grübeln Hektik
      x.fig.pool.think = left < 9000 ? ['head', 'sweat', 'sweat', 'chew', 'brood', 'drum'] : undefined
    }
    if ((this.nextChat -= dt) > 0) return
    this.nextChat = 3.5 + Math.random() * 5
    const free = this.seats.filter((x) => x.fig.mood === 'idle' && !x.fig.busy)
    if (free.length < 2 || hidden(s)) return
    const a = free[Math.floor(Math.random() * free.length)]
    const b = free.filter((x) => x !== a).sort((x, y) => x.group.position.distanceTo(a.group.position) - y.group.position.distanceTo(a.group.position))[0]
    if (b.group.position.distanceTo(a.group.position) > 2.4) return
    const side = (x: Seat, o: Seat) => (x.group.worldToLocal(o.group.position.clone()).x > 0 ? 1 : -1)
    if (calm && Math.random() < 0.4) { a.fig.play('toast', side(a, b)); this.after(0.35, () => this.bit(b.id, ['toast'], side(b, a))); this.after(1.35, () => this.onClink()); return }
    a.fig.play('whisper', side(a, b))
    this.after(1.5, () => this.bit(b.id, ['giggle', 'giggle', 'gasp', 'nod', 'shake'], side(b, a)))
  }
  private gags(dt: number) {
    this.direct(dt)
    if (!this.demo || (this.nextGag -= dt) > 0) return
    this.nextGag = 0.5 + Math.random() * 1.1
    const x = this.seats[Math.floor(Math.random() * this.seats.length)]
    if (!x || x.fig.mood !== 'idle') return
    const k = Math.random()
    if (k < 0.35) { x.fig.set('cheer'); this.after(1.6, () => x.fig.set('idle')) }
    else if (k < 0.6) x.fig.set('wave')
    else if (k < 0.8) { x.fig.set('nervous'); this.after(1.8, () => x.fig.set('idle')) }
    else if (k < 0.88) x.fig.throwChips()
    else x.fig.play((['groove', 'giggle', 'toast', 'preen', 'clap'] as const)[Math.floor(Math.random() * 5)])
  }

  /** Der Dümmste fliegt: einmal panisch um den Tisch und dann zur Tür hinaus. */
  private flight(x: Seat) {
    const k = clamp01(x.fig.flying / 4.4)
    const turn = ((Math.PI - x.angle) % (Math.PI * 2)) + Math.PI * 2
    const pos = (u: number) => {
      const a = x.angle + turn * clamp01((u - 0.1) / 0.72)
      const r = 1.93 + Math.sin(clamp01(u / 0.8) * Math.PI) * 0.35 + Math.pow(clamp01((u - 0.78) / 0.22), 1.5) * 3.2
      return v(Math.sin(a) * r, Math.min(0.85, u * 7) + Math.sin(u * 34) * 0.11 - clamp01((u - 0.8) / 0.2) * 0.45, -Math.cos(a) * r)
    }
    const p = pos(k), q = pos(Math.min(1, k + 0.01)).sub(p)
    x.fig.root.position.copy(x.group.worldToLocal(p.clone()))
    if (k > 0.09 && k < 0.99) {
      const want = Math.atan2(q.x, q.z) - x.group.rotation.y
      const d = Math.atan2(Math.sin(want - x.fig.root.rotation.y), Math.cos(want - x.fig.root.rotation.y))
      x.fig.root.rotation.y += d * 0.16
      x.fig.root.rotation.z = T.MathUtils.clamp(-d * 1.4, -0.5, 0.5)
    }
    if (k >= 1) { this.feathers(x.fig.kind, p.setY(1.4), 14); x.fig.gone = true; x.fig.flying = 0; x.fig.root.visible = false }
  }

  // ---------- Federn ----------
  private fluff: { m: T.Mesh; v: T.Vector3; t: number; s: number }[] = []
  private feathers(color: number, at: T.Vector3, n: number) {
    for (let i = 0; i < n && this.fluff.length < 110; i++) {
      const m = new T.Mesh(featherGeo, featherMats[color])
      m.position.copy(at).add(v((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.4))
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
      m.scale.setScalar(0.7 + Math.random() * 0.7)
      this.scene.add(m)
      this.fluff.push({ m, v: v((Math.random() - 0.5) * 2.2, 0.8 + Math.random() * 1.8, (Math.random() - 0.5) * 2.2), t: 0, s: Math.random() * 9 })
    }
  }
  private drift(dt: number) {
    this.fluff = this.fluff.filter((f) => {
      f.t += dt
      f.v.multiplyScalar(Math.exp(-dt * 2.6))
      f.v.y -= dt * 1.15
      f.m.position.addScaledVector(f.v, dt)
      f.m.position.x += Math.sin(f.t * 3.4 + f.s) * dt * 0.28
      f.m.rotation.x += dt * 1.6; f.m.rotation.z = Math.sin(f.t * 3.4 + f.s) * 0.9
      const floor = Math.hypot(f.m.position.x, f.m.position.z) < FELT_R ? TOP_Y + 0.012 : 0.02
      if (f.m.position.y < floor) { f.m.position.y = floor; f.v.set(0, 0, 0); f.m.rotation.x = Math.PI / 2 }
      if (f.t > 5) f.m.scale.multiplyScalar(Math.exp(-dt * 4))
      if (f.t > 6) { f.m.removeFromParent(); return false }
      return true
    })
  }

  private movePot(dt: number) {
    if (this.potState === 'away') return
    this.potT += dt
    const t = this.potT
    const high = 3.4
    let y = 0, hookUp = 0, swing = 0
    if (this.potState === 'down') {
      const k = clamp01(t / 0.95)
      y = high * Math.pow(1 - k, 2.2)
      if (t > 0.95) { const b = t - 0.95; y = Math.abs(Math.sin(b * 13)) * 0.03 * Math.max(0, 1 - b * 3.2) }
      swing = Math.sin(t * 7) * 0.09 * (1 - k)
      if (t > 1.15) { this.potState = 'here'; this.potT = 0 }
    } else if (this.potState === 'here') hookUp = Math.pow(clamp01(t / 0.7), 2) * 3.6
    else {
      hookUp = 3.6 * Math.pow(1 - clamp01(t / 0.6), 2)
      const k = clamp01((t - 0.78) / 1.25)
      y = high * k * k * (1.6 - 0.6 * k)
      swing = t > 0.78 ? Math.sin((t - 0.78) * 6.5) * 0.12 * (1 - k * 0.5) : 0
      if (k >= 1) {
        this.potState = 'away'
        this.rig.visible = false
        if (this.s?.phase === 'lift') this.onLifted()
      }
    }
    this.rig.position.set(0, TOP_Y + y, 0)
    this.rig.rotation.z = swing
    this.hook.position.y = 0.635 + hookUp
    this.hook.visible = hookUp < 3.5
  }

  /** Wohin schauen die Figuren? */
  private focus() {
    const s = this.s
    if (!s) return
    const cam = this.cam.position
    const r = s.r
    if (['granate', 'heiss'].includes(s.phase)) return this.seats.forEach((x) => x.fig.look.lerp(this.bomb.group.visible ? this.bomb.group.position : v(0, 1, 0), 0.25))
    if (s.phase === 'boom') return this.seats.forEach((x) => x.fig.look.lerp(x.id === s.nade!.at ? cam : this.seat(s.nade!.at)?.fig.headWorld() ?? cam, 0.12))
    if (s.kampf && this.ring.length) return this.seats.forEach((x) => x.fig.look.lerp(this.shot.kind === 'crash' ? v(5, 2, 0) : v(0, 1.35, 0), 0.1))
    if (s.phase === 'brand' || s.phase === 'loeschen') { const y = this.seat(s.flame?.pid ?? ''), by = this.seat(s.molo?.by ?? ''); if (y) return this.seats.forEach((x) => x.fig.look.lerp(x === y ? this.crew[0]?.fig.headWorld() ?? by?.fig.headWorld() ?? cam : y.fig.headWorld(), 0.12)) }
    if (s.razzia && this.cops[0]) return this.seats.forEach((x) => x.fig.look.lerp(s.phase === 'kaefig' && s.razzia!.loser ? this.seat(s.razzia!.loser)?.fig.headWorld() ?? cam : this.cops[0].fig.headWorld(), 0.1))
    if (s.casino && this.casino.open) return this.seats.forEach((x) => x.fig.look.lerp(v(0, 0.85, s.casino!.game === 'roulette' ? (s.phase === 'roulette' ? 0.4 : -0.3) : 0), 0.1))
    if (this.guest && !this.guest.gone && (['title', 'karte', 'bank', 'shot', 'tresen', 'zeche', 'elster', 'ertappt', 'uhu', 'orakel', 'koffer', 'auf', 'hochzeit', 'testament'].includes(s.phase) || r?.kind === 'don' || this.guest.kind === PAPAGEI || (this.guest.kind === SPATZ && ['dreck', 'reveal'].includes(s.phase)))) return this.seats.forEach((x) => x.fig.look.lerp(this.guest!.fig.headWorld(), 0.1))
    if (s.phase === 'shot' && s.gun) return this.seats.forEach((x) => x.fig.look.lerp(this.seat(x.id === s.gun!.at ? s.gun!.by : s.gun!.at!)?.fig.headWorld() ?? cam, 0.12))
    const star = ['close', 'final'].includes(this.shot.kind) ? this.seat(this.shot.ids[0]) : undefined
    this.seats.forEach((x, i) => {
      if (star === x) x.fig.look.lerp(['answer', 'say', 'blitz'].includes(s.phase) ? v(cam.x, cam.y + 0.3, cam.z) : cam, 0.08)
      else if (star) x.fig.look.lerp(star.fig.headWorld(), 0.06)
      else if (this.potState !== 'away') x.fig.look.lerp(this.rig.position.clone().add(v(0, 0.3, 0)), 0.1)
      else if (s.phase === 'lobby' || s.phase === 'final' || !r) {
        // zwanglos: mal zum Nachbarn, mal in die Kamera
        const k = Math.floor(this.t / 3.2 + i * 1.7)
        const o = this.seats[(i + 1 + (k % Math.max(1, this.seats.length - 1))) % this.seats.length]
        x.fig.look.lerp(k % 3 === 0 || o === x ? cam : o.fig.headWorld(), 0.05)
      } else x.fig.look.lerp(v(0, 0.95, 0), 0.06)
    })
  }

  // ---------- Schrotflinte ----------
  private marked = new Map<string, number>()
  private bang = false
  private shake = 0
  private flash = new T.PointLight('#ffc46a', 0, 6, 1.6)
  private star = new T.Mesh(new T.PlaneGeometry(0.75, 0.75), new T.MeshBasicMaterial({ map: canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256)
    g.translate(128, 128)
    for (const [r, c] of [[124, '#ff7a1a'], [92, '#ffc23a'], [58, '#fff6d8']] as const) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, q = r * (i % 2 ? 0.45 : 0.75 + ((i * 7) % 5) * 0.06); g.lineTo(Math.cos(a) * q, Math.sin(a) * q) } g.fill() }
  }), transparent: true, depthWrite: false, toneMapped: false }))
  // ---------- Revolverkugel ----------
  private slug: { m: T.Group; from: T.Vector3; to: T.Vector3; t: number; hit: () => void } | null = null
  /** Schuss des Sheriffs: Die Kugel fliegt in Zeitlupe, dann knallt es am Ziel */
  private pistol(shooter: Figure, y: Seat) {
    const from = shooter.muzzle(), to = y.fig.headWorld().setY(Math.min(from.y, 1.25))
    this.flash.position.copy(from)
    this.flash.intensity = 45
    this.star.position.copy(from)
    this.star.visible = true
    this.star.scale.setScalar(0.25)
    this.starMax = 0.75
    this.shake = 0.1
    shooter.recoil()
    this.onSound('revolver')
    this.onSound('whizz')
    this.smoke(from, 6, 0.05)
    const m = new T.Group(), k = new Kit(), brass = std({ color: '#e0a94a', metalness: 1, roughness: 0.2, emissive: '#7a4a10', emissiveIntensity: 0.6 })
    k.add(cyl(0.02, 0.02, 0.045, 18), brass, [0, 0, 0], [Math.PI / 2, 0, 0]).add(ball(0.02, 18), brass, [0, 0, 0.022], [0, 0, 0], [1, 1, 1.7])
    k.build(m)
    const trail = new T.Mesh(new T.ConeGeometry(0.017, 0.42, 14, 1, true), new T.MeshBasicMaterial({ color: '#fff1d0', transparent: true, opacity: 0.35, depthWrite: false }))
    trail.rotation.x = -Math.PI / 2
    trail.position.z = -0.23
    m.add(trail)
    m.position.copy(from)
    m.lookAt(to)
    m.scale.setScalar(1.5)
    this.scene.add(m)
    this.slug = { m, from, to, t: 0, hit: () => this.strike(y, 9) }
  }
  private slugs(dt: number) {
    const b = this.slug
    if (!b) return
    // erst schnell aus dem Lauf, dann fast stehend, dann Einschlag
    b.t = Math.min(1, b.t + dt / 1.15)
    const k = b.t < 0.12 ? b.t * 2.2 : b.t < 0.85 ? 0.264 + (b.t - 0.12) * 0.42 : 0.571 + (b.t - 0.85) * 2.86
    b.m.position.lerpVectors(b.from, b.to, Math.min(1, k))
    b.m.rotateZ(dt * 16)
    if (b.t < 1) return
    b.m.removeFromParent()
    this.slug = null
    b.hit()
  }
  /** Einschlag: Opfer fliegt vom Stuhl */
  private strike(y: Seat, n: number) {
    this.shake = 0.18
    this.bang = true
    this.onSound('bang')
    y.fig.blast()
    this.star.position.copy(y.fig.headWorld().addScaledVector(y.dir, -0.3))
    this.star.visible = true
    this.star.scale.setScalar(0.7)
    this.starMax = 1.5
    this.smoke(y.fig.headWorld().setY(1.05), n, 0.15)
    this.marked.set(y.id, this.s?.idx ?? 0)
    if (this.s) this.moods(this.s)
  }

  // ---------- Dynamit ----------
  private bomb: Dynamite
  private laugh = -1
  private holder = ''
  private arc: { from: T.Vector3; t: number; dur: number; h: number } | null = null
  private drop = -1
  private hotT = 0
  private nextBeep = 0
  /** Fällt von der Decke mitten auf den Tisch */
  private dropNade(s: State) {
    const go = this.timer(s)
    this.goto('ring', [], 1)
    this.holder = ''
    this.arc = null
    this.drop = -0.9
    this.bomb.group.visible = false
    go(1.5, () => this.onSound('thud'))
    this.bomb.lit = false
    this.bomb.burn(1)
    go(3.4, () => { this.bomb.lit = true; this.onSound('pin') })
  }
  /** Nächster Besitzer: im Bogen hinüber */
  private pass(s: State) {
    if (!['granate', 'heiss', 'boom'].includes(s.phase)) { if (this.bomb.group.visible) this.bomb.group.visible = false; return }
    if (s.phase !== 'heiss') return
    const at = s.nade!.at
    if (this.holder === at) return
    this.hotT = 0
    if (!this.bomb.group.visible) this.bomb.group.position.set(0, TOP_Y + 0.13, 0)
    const x = this.seat(this.holder), to = this.seat(at)
    if (x) { x.fig.throwChips(); this.onSound('toss') }
    this.bomb.group.visible = true
    const far = to ? this.bomb.group.position.distanceTo(to.group.position) : 1
    this.arc = { from: this.bomb.group.position.clone(), t: 0, dur: 0.34 + far * 0.07, h: 0.3 + far * 0.2 }
    this.holder = at
  }
  private hotPotato(dt: number) {
    const s = this.s
    if (!s) return
    if (s.phase === 'granate') {
      if (s.pausedLeft !== null) return
      this.drop += dt
      const t = this.drop
      if (t < 0) return
      this.bomb.group.visible = true
      const y = t < 0.6 ? 2.6 * (1 - (t / 0.6) ** 2) : Math.abs(Math.sin(Math.min(Math.PI * 2, (t - 0.6) * 9))) * 0.22 * Math.max(0, 1 - (t - 0.6) * 1.4)
      // kullert aus und richtet sich auf
      const wob = Math.max(0, 1 - Math.max(0, t - 0.6) / 1.4)
      this.bomb.group.position.set(Math.sin(t * 5) * 0.1 * wob, TOP_Y + 0.16 + y, Math.cos(t * 4) * 0.08 * wob)
      this.bomb.group.rotation.set(wob * 1.4 * Math.sin(t * 7), t * 1.6, wob * 1.7 * Math.cos(t * 6))
      return
    }
    if (s.phase !== 'heiss') return
    const x = this.seat(this.holder)
    if (!x) return
    const hold = x.fig.holdWorld().add(v(0, 0.14 + Math.abs(Math.sin(this.t * 7.5)) * 0.07, 0))
    if (this.arc) {
      const a = this.arc
      a.t = Math.min(1, a.t + dt / a.dur)
      this.bomb.group.position.lerpVectors(a.from, hold, a.t)
      this.bomb.group.position.y += Math.sin(a.t * Math.PI) * a.h
      this.bomb.group.rotation.x += dt * 14
      if (a.t >= 1) this.arc = null
    } else {
      this.bomb.group.position.copy(hold)
      this.bomb.group.rotation.set(Math.sin(this.t * 15) * 0.3, this.bomb.group.rotation.y + dt * 2, Math.cos(this.t * 13) * 0.3)
    }
    if (s.pausedLeft !== null) return
    // Die Lunte brennt mit der Zeit ab, und mit jedem Wurf startet sie kürzer. Kurz vor Schluss tickt es schneller.
    this.bomb.lit = true
    const rest = s.total ? Math.max(0, 1 - this.hotT / (s.total / 1000)) : 0
    this.bomb.burn(0.06 + 0.94 * rest * Math.min(1, s.total / 15000))
    this.hotT += dt
    if ((this.nextBeep -= dt) <= 0) {
      this.nextBeep = 0.13 + rest * 0.75
      this.onSound('beep')
      this.smoke(this.bomb.tip(), 1, 0.022)
    }
  }
  private explode(s: State) {
    const y = this.seat(s.nade!.at), go = this.timer(s)
    if (!y) return
    const p = this.bomb.group.visible ? this.bomb.group.position.clone() : y.fig.headWorld()
    this.bomb.group.visible = false
    this.arc = null
    this.goto('ring', [], 0.6)
    this.kaboom(y, p, s.nade!.amt)
    go(2.1, () => this.goto('close', [y.id], 0.9))
    go(2.9, () => { this.laugh = s.seq; if (this.s) this.moods(this.s) })
  }
  /** Bombe direkt vor einem Spieler */
  private kaboom(y: Seat, p: T.Vector3, amt: number) {
    this.strike(y, 10)
    this.onSound('boom')
    this.flash.position.copy(p)
    this.flash.intensity = 170
    this.star.position.copy(p)
    this.star.scale.setScalar(1.5)
    this.starMax = 4.2
    this.shake = 0.5
    this.smoke(p, 16, 0.26)
    this.feathers(y.fig.kind, p, 14)
    // Seine Chips regnet es über den Tisch
    const n = Math.min(26, Math.round((amt / 150) * 16))
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = 0.25 + ((i * 7) % 10) * 0.075
      this.fly(y.fig.kind, y.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)), v(Math.cos(a) * r, TOP_Y + 0.02, Math.sin(a) * r), 0.9 + Math.random() * 0.5, 0.9 + Math.random() * 0.9, (m) => { this.onClink(); this.after(1.6, () => m.removeFromParent()) })
    }
  }
  private starMax = 1.5

  /** Knall: Mündungsfeuer, Rauch, Wackler, Opfer fliegt vom Stuhl */
  private fire(shooter: Figure, y: Seat) {
    this.flare(shooter)
    this.bang = true
    this.onSound('bang')
    y.fig.blast()
    this.smoke(y.fig.headWorld().setY(1.05), 9, 0.15)
    this.marked.set(y.id, this.s?.idx ?? 0)
    if (this.s) this.moods(this.s)
  }
  private flare(shooter: Figure) {
    const m = shooter.muzzle()
    this.flash.position.copy(m)
    this.flash.intensity = 60
    this.star.position.copy(m)
    this.star.visible = true
    this.star.scale.setScalar(0.5)
    shooter.recoil()
    this.shake = 0.16
    this.smoke(m, 7, 0.07)
  }
  private loot(from: Seat, to: () => T.Vector3, n: number) {
    for (let i = 0; i < n; i++) this.after(i * 0.07, () => this.fly(from.fig.kind, from.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)), to(), 0.8, 1.5, (m) => { this.onClink(); this.after(0.3, () => m.removeFromParent()) }))
  }
  private shoot(by: string, at: string, amt: number) {
    const x = this.seat(by), y = this.seat(at), seq = this.s!.seq
    if (!x || !y) return
    this.bang = false
    if (!x.fig.armed) x.fig.arm(true)
    this.goto('gun', [by, at], 1)
    const go = (sec: number, f: () => void) => this.after(sec, () => { if (this.s?.seq === seq) f() })
    go(1.1, () => this.onSound('pump'))
    go(2.1, () => this.fire(x.fig, y))
    go(3.1, () => this.goto('close', [at], 0.9))
    if (amt) go(5.2, () => this.loot(y, () => x.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)), 9))
    go(6.1, () => { x.fig.arm(false); x.fig.set('cheer') })
  }
  /** Schütze dreht sich samt Stuhl zum Opfer und danach zurück */
  private turn(x: Seat, dt: number) {
    if (x.fig.flying || x.fig.gone) return
    let want = 0
    if (x.fig.armed && this.s?.phase === 'shot' && this.s.gun?.at) {
      const p = x.group.worldToLocal(this.seat(this.s.gun.at)!.group.position.clone())
      want = Math.atan2(p.x, p.z)
    }
    x.fig.root.rotation.y += (want - x.fig.root.rotation.y) * (1 - Math.exp(-dt * 7))
  }
  /** Rückwärts vom Stuhl, kurz weg, verkohlt wieder hochklettern */
  private tumble(x: Seat) {
    const h = x.fig.hit, r = x.fig.root
    if (h < 0.5) { const k = h / 0.5; r.position.set(0, Math.sin(k * Math.PI) * 0.55 - k * 0.15, -1.0 * k); r.rotation.x = -k * 2.1 }
    else if (h < 1.45) { r.position.set(0, -0.15 + Math.abs(Math.sin((h - 0.5) * 9)) * 0.05, -1.0); r.rotation.x = -2.1 }
    else { const k = clamp01((h - 1.45) / 0.6); r.position.set(0, -0.15 * (1 - k) + Math.sin(k * Math.PI) * 0.4, -1.0 * (1 - ease(k))); r.rotation.x = -2.1 * (1 - ease(k)) }
    if (h > 2.6 && h < 3 && !this.coughed) { this.coughed = true; this.smoke(x.fig.headWorld().add(x.dir.clone().multiplyScalar(-0.3)), 4, 0.05) }
    if (h < 1) this.coughed = false
  }
  private coughed = false

  // ---------- Rauch ----------
  private puffs: { m: T.Sprite; v: T.Vector3; t: number; s: number }[] = []
  private cloud = canvasTex(128, 128, (g) => {
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = i ? 26 : 0, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, f = g.createRadialGradient(x, y, 1, x, y, 34)
      f.addColorStop(0, 'rgba(255,255,255,.32)'); f.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = f; g.fillRect(0, 0, 128, 128)
    }
  })
  private smoke(at: T.Vector3, n: number, size: number) {
    for (let i = 0; i < n && this.puffs.length < 40; i++) {
      const m = new T.Sprite(new T.SpriteMaterial({ map: this.cloud, color: '#a59a8e', transparent: true, depthWrite: false, rotation: Math.random() * 6 }))
      m.position.copy(at).add(v((Math.random() - 0.5) * size * 2, (Math.random() - 0.5) * size * 2, (Math.random() - 0.5) * size * 2))
      this.scene.add(m)
      this.puffs.push({ m, v: v((Math.random() - 0.5) * 0.4, 0.25 + Math.random() * 0.35, (Math.random() - 0.5) * 0.4), t: 0, s: size * (0.7 + Math.random() * 0.7) })
    }
  }
  private puff(dt: number) {
    this.flash.intensity *= Math.exp(-dt * 22)
    if (this.star.visible) {
      this.star.quaternion.copy(this.cam.quaternion)
      this.star.scale.addScalar(dt * (this.starMax > 2 ? 14 : 9))
      if (this.star.scale.x > this.starMax) { this.star.visible = false; this.starMax = 1.5 }
    }
    this.puffs = this.puffs.filter((p) => {
      p.t += dt
      p.m.position.addScaledVector(p.v, dt)
      p.m.scale.setScalar(p.s * (2.2 + p.t * 4.5))
      p.m.material.opacity = 0.8 * Math.max(0, 1 - p.t / 1.7)
      if (p.t < 1.7) return true
      p.m.removeFromParent(); p.m.material.dispose()
      return false
    })
  }

  // ---------- Besuch: Bankvogel, Sheriff, Don, Barkeeper ----------
  /** Steht auf Polarkoordinaten um den Tisch: Winkel wie die Sitze, Tür bei π */
  private guest: { kind: number; fig: Figure; group: T.Group; a: number; r: number; way: { a: number; r: number; da: number; dr: number; t: number; dur: number } | null; at: string; patrol: boolean; gone: boolean; air?: { t: number; dur: number; turn: number; h: number; land: () => void } } | null = null
  /** Gegenlicht hinter dem Besucher, solange er hereinkommt */
  private rim = new T.PointLight('#ffd9a0', 0, 6, 1.4)
  private rimT = 0
  private fog = 0
  private cast = new Map<number, { fig: Figure; group: T.Group }>()
  private glare = new T.PointLight('#ff2a18', 0, 5, 1.2)
  private dark = 0
  private side(x: Seat) { return x.angle > 0.01 ? -1 : 1 }
  private gap() {
    const n = this.seats.length
    return n < 2 ? 0.66 : Math.min(0.66, Math.abs(seatAngle(1, n) - seatAngle(0, n)) / 2)
  }
  private spot(x: Seat) {
    const a = x.angle + this.side(x) * this.gap(), r = 2.55 + (0.66 - this.gap()) * 0.75
    return v(Math.sin(a) * r, 0, -Math.cos(a) * r)
  }
  private bring(kind: number, a: number, r: number) {
    let c = this.cast.get(kind)
    if (!c) {
      c = { fig: new Figure(kind), group: new T.Group() }
      const size = kind === RICHTER ? 1.5 : kind === DON ? 1.58 : kind === SHERIFF ? 1.46 : 1.36
      c.group.add(c.fig.root)
      c.fig.root.scale.setScalar(size)
      c.fig.root.position.y = -0.3 * size
      this.cast.set(kind, c)
    }
    this.guest?.group.removeFromParent()
    this.scene.add(c.group)
    c.fig.arm(false)
    c.fig.set('idle')
    c.fig.empty(false)
    c.fig.soar = 0
    c.group.rotation.set(0, 0, 0)
    if (c.fig.hit) { c.fig.hit = 0; c.fig.soot(false) }
    if (kind === RICHTER && !this.desk) { this.desk = bench(); this.desk.position.set(0, -0.55, 0.72); c.group.add(this.desk) }
    this.guest = { ...c, kind, a, r, way: null, at: '', patrol: false, gone: false }
    c.group.rotation.y = -a
    return this.guest
  }
  private walkTo(a: number, r: number, dur: number) {
    const g = this.guest!
    const da = Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a))
    g.way = { a: g.a, r: g.r, da, dr: r - g.r, t: 0, dur }
  }
  /**
   * Fliegt in einer Kurve über den Tisch herein und landet mit einer Staubwolke. `turn` = Umrundungen, `h` = Starthöhe,
   * negativ steigt er aus dem Boden auf. Die Kamera folgt ihm ('sky').
   */
  private swoop(kind: number, a: number, r: number, dur: number, turn: number, h: number, land = () => {}) {
    const g = this.bring(kind, a, r)
    g.air = { t: 0, dur, turn, h, land }
    this.rimT = dur + 0.6
    this.place(g)
    this.track.copy(g.group.position).add(v(0, 1.15, 0))
    this.onSound('whizz')
    return g
  }
  private place(g: NonNullable<Stage['guest']>) {
    const w = g.air!, u = clamp01(w.t / w.dur), e = w.turn ? 1 - Math.pow(1 - u, 1.7) : w.h > 0 ? u * u : 1 - Math.pow(1 - u, 2)
    const a = g.a - w.turn * Math.PI * 2 * (1 - e), r = g.r + (w.turn ? Math.sin(e * Math.PI) * -0.5 : 0)
    g.group.position.set(Math.sin(a) * r, (g.kind === RICHTER ? 0.55 : 0) + w.h * (w.turn ? 1 - u * u * u : 1 - e), -Math.cos(a) * r)
    g.group.rotation.set(0, w.turn ? Math.PI - a - Math.sign(w.turn) * (Math.PI / 2) * (1 - e * e) : -g.a, w.turn ? -Math.sign(w.turn) * 0.45 * Math.sin(e * Math.PI) : 0)
    g.fig.soar = w.turn ? Math.min(1, (1 - u) * 2.4) : 0
  }
  /** Schritte im Nebel: Gegenlicht und Schwaden am Boden, während jemand durch die Tür kommt */
  private stride(sec: number) { this.rimT = sec; this.fog = sec; for (let i = 0; i < 5; i++) this.after(0.25 + i * 0.5, () => this.onSound('step')) }
  private walkToSeat(x: Seat, dur: number) {
    const p = this.spot(x)
    this.guest!.at = x.id
    this.walkTo(Math.atan2(p.x, -p.z), Math.hypot(p.x, p.z), dur)
  }
  private sendHome() {
    const g = this.guest
    if (!g || g.gone) return
    g.gone = true
    g.patrol = false
    g.fig.arm(false)
    // Uhu und Richter verschwinden, wie sie gekommen sind: in einer Rauchwolke
    if (g.kind === UHU || g.kind === RICHTER || g.kind === KONDOR || g.kind === PAPAGEI || g.kind === SPATZ) { this.poof(g); g.group.removeFromParent(); this.guest = null; return }
    if (g.kind === BANK || g.kind === WIRT || g.kind === CROUPIER) this.walkTo(g.a + (Math.sin(g.a) > 0 ? -1 : 1) * 0.7, 3.2, 1.5)
    else this.walkTo(Math.PI, 4.4, 2.6)
  }
  private desk: T.Group | null = null
  private poof(g: { group: T.Group }) {
    const p = g.group.position
    for (const y of [0.5, 1.1, 1.6]) this.smoke(p.clone().setY(y), 8, 0.24)
    this.onSound('pop')
  }
  /** Lücke zwischen zwei Stühlen, am nächsten zur Bar: Da sehen ihn alle */
  private nook(): [number, number] {
    const n = this.seats.length, gap = Math.PI / Math.max(1, n)
    return [n % 2 ? gap : 0, 1.95 + Math.max(0, 0.95 - gap) * 1.35]
  }
  /** Chips vom Besucher zum Platz */
  private give(x: Seat, n: number) {
    const fig = this.guest!.fig
    for (let i = 0; i < n; i++) this.after(i * 0.08, () => this.fly(x.fig.kind, fig.handWorld(), x.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)), 0.6, 0.35, (m) => { this.onClink(); this.after(0.3, () => m.removeFromParent()) }))
  }
  /** Eigene Nummer des Besuchers: Hut lüften, Zigarre, Kugel beschwören, Staub wedeln … (solo in figures.ts) */
  private solo(sec: number, sound?: Parameters<Stage['onSound']>[0]) {
    const g = this.guest
    this.after(sec, () => { if (this.guest === g && g && !g.gone) { if (g.fig.mood !== 'idle') g.fig.set('idle'); g.fig.play('solo'); if (sound) this.onSound(sound) } })
  }
  private timer(s: State) {
    const seq = s.seq
    return (sec: number, f: () => void) => this.after(sec, () => { if (this.s?.seq === seq) f() })
  }
  private visit(s: State) {
    const x = this.seat(s.guest!)
    if (!x) return
    // Der Bankvogel kommt aus der Luft, unterwegs verliert er Scheine
    const p = this.spot(x), go = this.timer(s), { fig } = this.swoop(BANK, Math.atan2(p.x, -p.z), p.length(), 1.7, this.side(x) * 0.4, 1.35)
    this.guest!.at = x.id
    this.goto('sky', [], 0.5)
    go(1.55, () => this.goto('visit', [x.id], 0.9))
    go(2, () => { this.onSound('cash'); fig.throwChips(); this.give(x, 6) })
    this.solo(3.4)
    go(3.4, () => x.fig.set('cheer'))
  }
  /** Besuchsrunden. Gibt true zurück, wenn die Kamera schon gesetzt ist. */
  private call(s: State): boolean {
    if (s.phase === 'karte') return true
    const r = s.r!, go = this.timer(s), x = this.seat(r.who[0])
    const kind = { kopfgeld: SHERIFF, don: DON, gericht: RICHTER }[r.kind as 'don']
    if (!x || (s.phase === 'payout')) return false
    if (kind === RICHTER) return this.court(s, x)
    if (s.phase === 'title') {
      const g = this.bring(kind, Math.PI, 4.3)
      this.walkTo(Math.PI, 2.95, 2.7)
      this.stride(2.9)
      this.goto('entry', [], 0.55)
      this.onSound(kind === DON ? 'don' : 'sheriff')
      go(3, () => this.smoke(g.fig.headWorld().add(v(0, -0.05, -0.35)), 5, 0.05))
      this.solo(2.75)
      if (kind === DON) go(5.2, () => { g.fig.arm(true); this.onSound('pump') })
      else go(4.6, () => { this.walkToSeat(x, 2.2); this.goto('visit', [x.id], 1.6) })
      return true
    }
    // Wurde der Auftritt übersprungen, steht der Besucher trotzdem da
    if (this.guest?.kind !== kind || this.guest.gone) this.bring(kind, Math.PI, 3)
    const g = this.guest
    if (kind === SHERIFF) {
      if (g!.at !== x.id) this.walkToSeat(x, 1.4)
      if (s.phase === 'answer') return this.goto('visit', [x.id], 1.4), true
      if (s.phase === 'reveal') {
        this.goto('visit', [x.id], 1.2)
        if (r.ok[x.id]) go(2.6, () => { g!.fig.throwChips(); this.onSound('cash'); this.give(x, 12) })
        else g!.fig.arm(false)
        return true
      }
      if (s.phase === 'shot') {
        this.bang = false
        this.goto('visit', [x.id], 0.8)
        // Ziehen, Hahn spannen, Schuss in Zeitlupe, Rauch wegpusten
        const spot = this.spot(x)
        this.walkTo(Math.atan2(spot.x, -spot.z), spot.length() + 0.35 + (0.66 - this.gap()) * 0.7, 0.8)
        go(0.5, () => { g!.fig.arm(true); this.onSound('twirl') })
        go(1.6, () => this.goto('iron', [x.id], 0.55))
        go(2.5, () => { g!.fig.cock(); this.onSound('cock') })
        go(3.35, () => { this.pistol(g!.fig, x); this.goto('bullet', [x.id], 0.16) })
        go(4.45, () => this.goto('visit', [x.id], 0.22))
        go(5.6, () => this.goto('iron', [x.id], 0.7))
        return true
      }
    }
    if (kind === DON) {
      if (!g!.fig.armed) g!.fig.arm(true)
      g!.patrol = s.phase === 'answer'
      if (s.phase === 'reveal') {
        this.bang = false
        r.who.forEach((id, i) => {
          const y = this.seat(id)
          if (!y) return
          go(donAt(i) - (i ? 1.75 : 2.4), () => { this.walkToSeat(y, i ? 0.95 : 1.5); this.goto('visit', [id], i ? 0.8 : 1.3) })
          go(donAt(i), () => {
            if (!r.ok[id]) { this.fire(g!.fig, y); return }
            this.onSound('click')
            y.fig.set('cheer')
          })
        })
        return true
      }
    }
    return false
  }
  /** Gericht: Pult und Richter erscheinen im Rauch, der Hammer knallt */
  private court(s: State, x: Seat): boolean {
    const r = s.r!, go = this.timer(s)
    const slam = (at: number) => { go(at, () => this.guest?.fig.buzz()); go(at + 0.16, () => { this.onSound('gavel'); this.shake = 0.14 }) }
    if (this.guest?.kind !== RICHTER || this.guest.gone) {
      const [a] = this.nook()
      // Samt Pult von oben: Es kracht, staubt, und alle zucken zusammen
      if (s.phase === 'title') this.swoop(RICHTER, a, 2.95, 0.95, 0, 3.2, () => { this.poof(this.guest!); this.onSound('boom'); this.onSound('don'); for (const y of this.seats) this.after(Math.random() * 0.15, () => this.bit(y.id, ['gasp'])) })
      else { this.bring(RICHTER, a, 2.95); this.guest!.group.position.set(Math.sin(a) * 2.95, 0.55, -Math.cos(a) * 2.95); this.poof(this.guest!); this.onSound('don') }
    }
    this.guest!.at = x.id
    switch (s.phase) {
      case 'title':
        this.goto('court', [], 1)
        for (const t of [2.2, 2.9, 3.6]) slam(t)
        this.solo(4.3)
        go(5.2, () => { this.goto('close', [x.id], 1.3); x.fig.set('nervous') })
        go(8, () => this.goto('court', [], 1.2))
        return true
      case 'quote': this.goto('court', [], 1); return true
      case 'answer': this.goto('close', [x.id], 1.3); return true
      case 'reveal':
        this.goto('court', [], 0.9)
        slam(1.5); slam(5.2)
        go(2.4, () => this.goto('close', [x.id], 1))
        return true
    }
    return false
  }
  /** Elster: schleicht im Dunkeln um den Tisch. Niemand sieht, wo sie zugreift. */
  private thief(s: State) {
    const go = this.timer(s), e = s.elster!
    if (s.phase === 'elster') {
      const g = this.bring(ELSTER, Math.PI, 4.3)
      this.walkTo(Math.PI, 3, 2.1)
      this.stride(2.2)
      this.goto('entry', [], 0.5)
      this.onSound('sneak')
      go(2.3, () => { g.patrol = true; this.goto('ring', [], 1.6) })
      go(4.4, () => this.onSound('sneak'))
      return
    }
    if (s.phase === 'raten') {
      if (this.guest) this.guest.patrol = false
      this.sendHome()
      return this.goto('ring', [], 1)
    }
    const x = this.seat(e.at)
    if (!x) return
    // Auflösung: Im Schein der Lampe steht sie mit dem Sack neben ihrem Opfer
    this.goto('ring', [], 0.8)
    go(1.8, () => {
      const p = this.spot(x)
      this.bring(ELSTER, Math.atan2(p.x, -p.z), p.length())
      this.guest!.at = x.id
      this.guest!.group.position.copy(p)
      this.poof(this.guest!)
      this.goto('visit', [x.id], 0.7)
      this.solo(0.6)
      this.onSound('gong')
    })
    go(3, () => { this.billed = s.seq; if (this.s) this.moods(this.s); this.loot(x, () => this.guest?.fig.handWorld() ?? v(0, 1, 0), Math.min(16, 5 + Math.round(e.amt / 60))) })
    go(5.6, () => { this.sendHome(); this.goto('wide', [], 1.2) })
  }
  /** Uhu: erscheint mit Glaskugel, am Ende der Runde noch einmal */
  private seer(s: State) {
    const go = this.timer(s)
    if (this.guest?.kind !== UHU || this.guest.gone) {
      const [a, q] = this.nook()
      if (s.phase === 'uhu') {
        this.swoop(UHU, a, q, 2.4, 0.5, 1.5, () => { this.poof(this.guest!); this.goto('seer', [], 1.3) })
        this.goto('sky', [], 0.6)
        this.solo(2.9); this.solo(6.5)
      } else {
        this.bring(UHU, a, q)
        this.guest!.group.position.set(Math.sin(a) * q, 0, -Math.cos(a) * q)
        this.poof(this.guest!)
        this.solo(0.7)
      }
      this.onSound('magic')
    }
    if (!this.guest?.air) this.goto('seer', [], 1.2)
    if (s.phase === 'orakel') go(1.8, () => { this.billed = s.seq; this.guest?.fig.set(s.uhu?.ok.includes(true) ? 'cheer' : 'nervous'); if (this.s) this.moods(this.s); this.onSound(s.uhu?.ok.includes(true) ? 'cash' : 'gong') })
  }

  /** Testament: Der Geist des Barons liest vor, am Ende fliegt das Geld zum Erben */
  private ghost(s: State) {
    const go = this.timer(s), t = s.testament!
    if (this.guest?.kind !== KONDOR || this.guest.gone) {
      const [a, q] = this.nook()
      // Der Geist steigt langsam aus dem Boden auf
      if (s.phase === 'testament') this.swoop(KONDOR, a, q, 2.6, 0, -1.9)
      else { this.bring(KONDOR, a, q); this.guest!.group.position.set(Math.sin(a) * q, 0, -Math.cos(a) * q); this.poof(this.guest!) }
      this.onSound('bells')
      for (const t of [2.9, 6.5, 10]) this.solo(t)
    }
    if (s.phase === 'testament') return this.goto('seer', [], 1.2)
    if (s.phase === 'erbe') { this.onSound('ding'); return this.goto('wide', [], 1) }
    if (s.phase === 'siegel') return
    const x = t.heir ? this.seat(t.heir) : undefined
    this.goto('seer', [], 0.9)
    go(2.2, () => {
      this.billed = s.seq
      if (this.s) this.moods(this.s)
      this.onSound(x ? 'cash' : 'gong')
      if (x) { this.guest?.fig.throwChips(); this.give(x, 14); this.goto('close', [x.id], 1.2) }
    })
  }
  /** Abstauber: Der Spatz wedelt erst bei dem herum, der falsch lag, und bringt die Beute dem, der es weiß */
  private dust(s: State) {
    const go = this.timer(s), z = s.spatz!, sad = this.seat(s.r!.who[0]), x = this.seat(s.phase === 'reveal' ? z.win ?? '' : z.at ?? '')
    if (this.guest?.kind !== SPATZ || this.guest.gone) {
      const [a, q] = this.nook()
      if (s.phase === 'dreck') this.swoop(SPATZ, a, q, 1.35, -0.45, 1.3)
      else { this.bring(SPATZ, a, q); this.guest!.group.position.set(Math.sin(a) * q, 0, -Math.cos(a) * q); this.poof(this.guest!) }
      this.guest!.fig.set('cheer')
      this.onSound('chirp')
    }
    if (s.phase === 'dreck' && sad) {
      this.goto('sky', [], 0.45)
      go(1.7, () => { this.walkToSeat(sad, 1.3); this.goto('visit', [sad.id], 1.3) })
      go(3.2, () => { this.guest?.fig.play('solo'); this.onSound('chirp'); this.smoke(sad.group.localToWorld(v(0.4, TOP_Y + 0.1, 0.76)), 5, 0.07) })
      return
    }
    if (s.phase === 'stoss') { this.guest!.fig.set('ready'); return this.goto('wide', [], 0.9) }
    if (s.phase === 'schnapp' && x) { x.fig.buzz(); return this.goto('close', [x.id], 0.8) }
    if (!x) { this.guest!.fig.set('sad'); return this.goto('close', [s.r!.who[0]], 1) }
    this.walkToSeat(x, 1.4)
    this.goto('visit', [x.id], 1.1)
    go(1.9, () => { this.billed = s.seq; if (this.s) this.moods(this.s); this.guest?.fig.throwChips(); this.onSound('cash'); this.give(x, 8) })
  }
  /** Der Papagei platzt in die laufende Wette, sein Spruch steht als Sprechblase am Fernseher (Blab) */
  private told = -1
  private squawk(s: State) {
    this.told = s.idx
    const go = this.timer(s), [a, q] = this.nook()
    this.swoop(PAPAGEI, a, q, 1.5, 0.5, 1.4, () => { if (this.s?.phase === 'bet') this.goto('seer', [], 0.8) })
    this.guest!.fig.set('cheer')
    this.onSound('squawk')
    this.goto('sky', [], 0.45)
    go(5, () => { if (this.s?.phase === 'bet') this.goto('pot', [], 1.2) })
  }

  // ---------- Schwarzmarkt ----------
  private suitcase: ReturnType<typeof briefcase> | null = null
  private lidT = -1
  private putCase(x: Seat) {
    if (this.suitcase) return
    this.suitcase = briefcase()
    this.suitcase.money.visible = this.suitcase.bomb.visible = false
    this.lidT = -1
    this.suitcase.g.position.copy(x.group.localToWorld(v(-0.12, TOP_Y + 0.005, 0.95)))
    this.suitcase.g.rotation.y = x.group.rotation.y
    this.scene.add(this.suitcase.g)
    this.guest?.fig.empty(true)
    this.onSound('thud')
  }
  private smuggle(s: State) {
    const k = s.koffer!, go = this.timer(s), x = this.seat(k.at)
    if (!x) return
    if (s.phase === 'koffer') {
      this.bring(KUCKUCK, Math.PI, 4.3)
      this.walkTo(Math.PI, 3, 2.1)
      this.stride(2.3)
      this.goto('entry', [], 0.5)
      this.onSound('sneak')
      this.solo(2.1)
      go(3, () => { this.walkToSeat(x, 1.7); this.goto('visit', [x.id], 1.6) })
      go(4.9, () => this.putCase(x))
      return
    }
    // Geht es schneller als sein Auftritt, steht er eben schon da
    if (this.guest?.kind !== KUCKUCK || this.guest.gone) this.bring(KUCKUCK, Math.PI, 3)
    if (!this.suitcase) {
      const p = this.spot(x), g = this.guest!
      g.way = null; g.a = Math.atan2(p.x, -p.z); g.r = p.length(); g.at = x.id
      g.group.position.copy(p)
      this.putCase(x)
    }
    this.goto('visit', [x.id], 0.6)
    const c = this.suitcase!
    c.money.visible = k.money; c.bomb.visible = !k.money
    go(0.2, () => this.onSound('ticking'))
    go(2, () => { this.lidT = 0; this.onSound('click') })
    go(3, () => {
      this.billed = s.seq
      if (this.s) this.moods(this.s)
      const p = c.g.position.clone().setY(TOP_Y + 0.2)
      if (k.money) {
        this.onSound('cash')
        if (k.take) for (let i = 0; i < 14; i++) this.after(i * 0.08, () => this.fly(x.fig.kind, p, x.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)), 0.7, 1.1, (m) => { this.onClink(); this.after(0.3, () => m.removeFromParent()) }))
        else this.guest?.fig.set('cheer')
        return
      }
      c.g.visible = false
      if (k.take) { this.kaboom(x, p, k.lose); this.guest?.fig.set('cheer'); return }
      // Abgelehnt: Sie geht dem Kuckuck selbst um die Ohren
      const g = this.guest!
      g.fig.blast()
      this.onSound('boom')
      this.shake = 0.45
      this.flash.position.copy(g.fig.headWorld()); this.flash.intensity = 150
      this.star.position.copy(g.fig.headWorld()); this.star.visible = true; this.star.scale.setScalar(1.2); this.starMax = 3
      this.smoke(g.fig.headWorld(), 14, 0.24)
      this.feathers(KUCKUCK, g.fig.headWorld(), 14)
      x.fig.set('cheer')
    })
    go(7, () => { this.sendHome(); this.goto('wide', [], 1.4) })
  }
  // ---------- Hochzeit ----------
  private wedding(s: State) {
    const e = s.ehe!, go = this.timer(s), [x, y] = e.who.map((i) => this.seat(i))
    if (!x || !y) return
    if (s.phase === 'hochzeit') {
      const [a, q] = this.nook()
      this.swoop(STORCH, a, q, 2, -0.5, 1.5, () => { if (this.shot.kind === 'sky') this.goto('seer', [], 0.7) })
      this.goto('sky', [], 0.5)
      this.onSound('bells')
      this.solo(2.1)
      go(3.9, () => { this.goto('duo', e.who, 1.3); this.guest?.fig.set('cheer') })
      for (const t of [4.2, 5, 5.8, 6.6]) go(t, () => { for (const z of [x, y]) this.feathers(STORCH, z.fig.headWorld().add(v((Math.random() - 0.5) * 0.4, 0.5, 0)), 5) })
      go(4.4, () => this.onSound('bells'))
      return
    }
    this.goto('duo', e.who, 1)
    const from = e.amt > 0 ? x : y, to = e.amt > 0 ? y : x
    go(2, () => { if (e.amt) this.loot(from, () => to.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)), 12) })
  }

  // ---------- Razzia und Käfig ----------
  private cops: { fig: Figure; group: T.Group; a: number; r: number; way: { a: number; r: number; da: number; dr: number; t: number; dur: number } | null; off: boolean }[] = []
  private cell: { g: T.Group; id: string; y: number; v: number; up: boolean } | null = null
  private blue = new T.PointLight('#3d6bff', 0, 9, 1.1)
  private march(c: Stage['cops'][0], a: number, r: number, dur: number) { c.way = { a: c.a, r: c.r, da: Math.atan2(Math.sin(a - c.a), Math.cos(a - c.a)), dr: r - c.r, t: 0, dur } }
  private callCops() { this.cops.forEach((c) => c.group.removeFromParent()); this.cops = this.squad(POLIZEI) }
  private squad(kind: number): Stage['cops'] {
    return [-1, 1].map((k) => {
      const fig = new Figure(kind), group = new T.Group()
      fig.root.scale.setScalar(1.36)
      fig.root.position.y = -0.41
      group.add(fig.root)
      this.scene.add(group)
      return { fig, group, a: Math.PI + k * 0.13, r: 4.4 + (k > 0 ? 0.3 : 0), way: null, off: false }
    })
  }
  /** Beide stellen sich neben den Käfig */
  private guard(x: Seat, dur: number, squad = this.cops) {
    const off = Math.max(0.34, this.gap()), r = this.gap() < 0.5 ? 2.95 : 2.4
    // Wer links steht, geht nach links
    const flip = Math.sin(x.angle - Math.PI) * 1 > 0 ? 1 : -1
    squad.forEach((c, i) => this.march(c, x.angle + (i ? 1 : -1) * off * flip, r, dur))
  }
  private raid(s: State) {
    const go = this.timer(s)
    if (s.phase === 'razzia') {
      this.callCops()
      this.onSound('siren')
      this.stride(2.2)
      this.goto('entry', [], 0.45)
      this.cops.forEach((c, i) => this.march(c, Math.PI + (i ? 0.15 : -0.15), 3.3, 2))
      go(2.1, () => this.cops.forEach((c, i) => this.after(i * 0.35, () => c.fig.play('solo'))))
      // Danach treten sie auseinander, damit man alle am Tisch sieht
      go(4.2, () => { this.goto('wide', [], 1.4); this.cops.forEach((c, i) => this.march(c, Math.PI + (i ? 0.62 : -0.62), 3, 1.5)) })
      return
    }
    if (!this.cops.length) this.callCops()
    if (s.phase === 'verhoer') { this.onSound('ding'); this.cops.forEach((c, i) => this.march(c, Math.PI + (i ? 0.62 : -0.62), 3, 0.8)); return this.goto('wide', [], 0.5) }
    const x = s.razzia!.loser ? this.seat(s.razzia!.loser) : undefined
    if (!x) {
      // Alle wussten es: Die Polizei zieht ab
      go(2.6, () => { this.billed = s.seq; if (this.s) this.moods(this.s); this.onSound('cash') })
      return
    }
    // Erst steht die richtige Antwort da, dann kommt der Käfig
    go(2, () => { this.goto('jail', [x.id], 1); this.guard(x, 1.8) })
    go(3.6, () => this.lock(x.id, false))
    go(4, () => this.cops.forEach((c) => c.fig.play('solo')))
    go(4.2, () => { this.billed = s.seq; if (this.s) this.moods(this.s) })
    go(6.6, () => this.loot(x, () => this.cops[0]?.fig.handWorld() ?? v(0, 1, 0), 8))
  }
  private lock(id: string, now: boolean) {
    const x = this.seat(id)
    if (!x) return
    this.cell?.g.removeFromParent()
    const g = cage()
    x.group.add(g)
    this.cell = { g, id, y: now ? 0 : 3.6, v: 0, up: false }
    g.position.y = this.cell.y
  }
  /** Nach der Strafrunde hebt sich der Käfig, und die beiden gehen. Nach dem Neuladen steht er gleich wieder da. */
  private prison(s: State) {
    const id = s.jail?.pid
    if (id && this.cell?.id !== id && s.phase !== 'kaefig') {
      const x = this.seat(id)
      if (x) { this.lock(id, true); this.callCops(); this.guard(x, 0.01) }
    }
    if (!id && s.phase !== 'kaefig') {
      if (this.cell && !this.cell.up) { this.cell.up = true; this.cell.v = 0; this.onSound('clang') }
      if (!s.razzia) for (const c of this.cops) if (!c.off) { c.off = true; this.march(c, Math.PI, 4.5, 2.8) }
    }
  }
  private police(dt: number) {
    const c = this.cell
    if (c) {
      if (c.up) {
        c.v += dt * 3
        c.y += c.v * dt
        if (c.y > 4) { c.g.removeFromParent(); this.cell = null }
      } else if (c.y > 0 || c.v) {
        c.v -= dt * 14
        c.y += c.v * dt
        if (c.y <= 0) {
          c.y = 0
          if (c.v < -1.5) { this.onSound('clang'); this.shake = Math.min(0.35, -c.v * 0.05); const x = this.seat(c.id); if (x) this.smoke(x.group.position.clone().setY(0.1), 10, 0.2); c.v *= -0.16 } else c.v = 0
        }
      }
      c.g.position.y = c.y
      c.g.rotation.z = c.y > 0.02 ? Math.sin(this.t * 6) * 0.03 : 0
    }
    const raid = (!!this.s?.razzia && !!this.cops.length) || (this.s?.phase === 'loeschen' && !!this.crew.length)
    if (raid && !this.blue.parent) this.scene.add(this.blue)
    const flash = Math.sin(this.t * 9) > 0
    this.blue.color.set(flash ? '#3d6bff' : '#ff3a30')
    this.blue.intensity += ((raid ? 16 : 0) - this.blue.intensity) * (1 - Math.exp(-dt * 6))
    this.blue.position.set(flash ? 1.6 : -1.6, 2.3, 1.6)
    for (const k of [...this.cops, ...this.crew]) {
      const own = this.crew.includes(k) ? this.crew : this.cops, burning = own === this.crew ? this.seat(this.alight) : undefined
      const pos = () => v(Math.sin(k.a) * k.r, 0, -Math.cos(k.a) * k.r), was = pos()
      if (k.way) {
        const w = k.way
        w.t = Math.min(1, w.t + dt / w.dur)
        const u = w.t < 0.5 ? 2 * w.t * w.t : 1 - Math.pow(2 - 2 * w.t, 2) / 2
        k.a = w.a + w.da * u
        k.r = w.r + w.dr * u + Math.sin(u * Math.PI) * Math.min(0.6, Math.abs(w.da) * 0.4)
        if (w.t >= 1) { k.way = null; if (k.off) { k.group.removeFromParent(); own.splice(own.indexOf(k), 1); continue } }
      }
      const p = pos(), x = burning && !k.way ? burning : c && !k.way && own === this.cops ? this.seat(c.id) : undefined, to = k.way ? p.clone().sub(was) : burning ? burning.group.position.clone().sub(p) : p.clone().negate()
      k.group.position.copy(p)
      if (to.lengthSq() > 1e-8) { const want = Math.atan2(to.x, to.z), d = Math.atan2(Math.sin(want - k.group.rotation.y), Math.cos(want - k.group.rotation.y)); k.group.rotation.y += d * (1 - Math.exp(-dt * 9)) }
      k.fig.walking = !!k.way
      k.fig.look.lerp(x ? x.fig.headWorld() : this.shot.kind === 'boss' ? this.cam.position : v(0, 1.2, 0), 0.12)
      // Kommt ein anderer Besucher zum Gefangenen, macht die Wache Platz
      k.group.visible = !(this.guest && !k.way && this.guest.group.position.distanceTo(p) < 0.7)
      k.fig.update(dt, this.t)
      k.fig.shed = 0
    }
  }
  // ---------- Molotow ----------
  private blaze: Blaze
  private crew: Stage['cops'] = []
  /** Wer gerade in Flammen steht, wie stark, und der Bogen der Flasche */
  private alight = ''
  private lob: { from: T.Vector3; to: T.Vector3; t: number; dur: number } | null = null
  private spit = 0
  private dowse = false
  private molotov(s: State) {
    const go = this.timer(s)
    if (s.phase === 'loeschen') {
      const x = this.seat(s.flame!.pid)
      if (!x) return
      this.crew.forEach((c) => c.group.removeFromParent())
      this.crew = this.squad(FEUER)
      this.onSound('siren')
      this.goto('boss', [], 0.7)
      this.crew.forEach((c, i) => this.march(c, Math.PI + (i ? 0.17 : -0.17), 2.7, 1.7))
      go(1.9, () => { this.goto('jail', [x.id], 1); this.guard(x, 1.5, this.crew); x.fig.panic = 2.6 })
      go(3.7, () => { this.dowse = true; this.onSound('hiss') })
      go(6.4, () => {
        this.dowse = false
        this.alight = ''
        this.billed = s.seq
        this.onSound('pop')
        this.smoke(x.fig.headWorld().setY(1.15), 14, 0.22)
        x.fig.shed = 5
        if (this.s) this.moods(this.s)
        for (const y of this.seats) if (y !== x && s.flame!.saved) this.after(0.2 + Math.random() * 0.6, () => this.bit(y.id, ['clap', 'clap', 'nod', 'giggle']))
      })
      return
    }
    const by = this.seat(s.molo!.by), f = this.blaze.flask
    if (!by) return
    f.visible = true
    by.fig.hold(f)
    if (s.phase === 'wurf') { this.onSound('pin'); return this.goto('close', [by.id], 1.1) }
    const y = this.seat(s.molo!.at!)
    if (!y) return
    this.goto('gun', [by.id, y.id], 0.9)
    go(1.2, () => { by.fig.throwChips(); this.onSound('toss') })
    go(1.4, () => {
      by.fig.hold(null)
      this.scene.attach(f)
      const to = y.group.position.clone().addScaledVector(y.dir, -0.32).setY(1.0), from = f.position.clone()
      this.lob = { from, to, t: 0, dur: 0.5 + from.distanceTo(to) * 0.14 }
    })
  }
  private ignite(p: T.Vector3) {
    const s = this.s
    this.lob = null
    this.blaze.flask.visible = false
    if (s?.phase !== 'brand') return
    this.onSound('ignite')
    this.blaze.burst(p)
    this.shake = 0.22
    this.billed = s.seq
    this.alight = s.molo!.at!
    this.moods(s)
    const y = this.seat(this.alight)
    if (y) { y.fig.panic = 4.5; y.fig.shed = 8 }
    const id = this.alight
    this.timer(s)(1, () => this.goto('close', [id], 1))
  }
  private burn(dt: number) {
    const s = this.s, b = this.blaze
    if (!s) return
    if (this.lob) {
      const a = this.lob
      a.t = Math.min(1, a.t + dt / a.dur)
      b.flask.position.lerpVectors(a.from, a.to, a.t)
      b.flask.position.y += Math.sin(a.t * Math.PI) * (0.35 + a.dur * 0.35)
      b.flask.rotation.x += dt * 13; b.flask.rotation.z += dt * 4
      if (a.t >= 1) this.ignite(a.to)
    } else if (b.flask.visible && !['wurf', 'brand'].includes(s.phase)) { b.flask.visible = false; for (const x of this.seats) if (x.fig.carry) x.fig.hold(null); this.scene.attach(b.flask) }
    // Nach dem Neuladen oder Überspringen brennt er sofort, und ohne Feuer im Spielstand geht es aus
    if (!s.flame) this.alight = ''
    else if (s.phase !== 'brand' && !(s.phase === 'loeschen' && this.billed === s.seq)) this.alight = s.flame.pid
    if (s.phase !== 'loeschen') { this.dowse = false; for (const c of this.crew) if (!c.off) { c.off = true; this.march(c, Math.PI, 4.5, 2.6) } }
    const x = this.seat(this.alight), on = !!x && x.group.visible && !x.fig.gone
    const want = !on ? 0 : this.dowse ? 0.12 : s.phase === 'brand' || s.phase === 'loeschen' ? 1 : 0.6
    b.power += (want - b.power) * (1 - Math.exp(-dt * (on ? (this.dowse ? 1.1 : 6) : 9)))
    // Flammen lecken seitlich und hinten hoch, das Gesicht bleibt frei
    b.spot = x ? () => {
      const q = Math.random()
      if (q < 0.3) return x.fig.headWorld().addScaledVector(x.dir, 0.1).add(v((Math.random() - 0.5) * 0.26, 0.16 + Math.random() * 0.06, (Math.random() - 0.5) * 0.1))
      if (q < 0.65) return x.group.localToWorld(v((Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.16), 0.92 + Math.random() * 0.25, (Math.random() - 0.6) * 0.25))
      const a = Math.random() * 6.283
      return x.group.localToWorld(v(Math.sin(a) * 0.42, 0.55 + Math.random() * 0.25, Math.cos(a) * 0.38))
    } : null
    if (on && (this.spit -= dt) <= 0) {
      this.spit = 0.55
      this.smoke(x!.fig.headWorld().add(v(0, 0.35, 0)), 1, 0.05)
      if (Math.random() < 0.09 && !x!.fig.busy) this.bit(x!.id, ['sweat', 'sweat', 'gasp'])
    }
    for (const c of this.crew) {
      c.fig.spraying = this.dowse
      if (this.dowse && x) { const o = c.fig.propWorld(), to = x.fig.headWorld().setY(1.12); b.spray(o.add(to.clone().sub(o).normalize().multiplyScalar(0.34)), to, dt) }
    }
    if (this.dowse && x && Math.random() < dt * 5) this.smoke(x.fig.headWorld().add(v(0, 0.1, 0)), 1, 0.12)
    b.update(dt)
  }
  /** Barkeeper: Erst holt ihn sich der Letzte, dann kassiert er beim Opfer und bringt das Geld zurück. */
  private tab(s: State) {
    const b = s.bar!, go = this.timer(s), by = this.seat(b.by)
    if (!by) return
    if (s.phase === 'tresen') {
      this.bring(WIRT, by.angle + this.side(by) * 1.25, 3)
      this.walkToSeat(by, 1.7)
      this.goto('visit', [b.by], 1.2)
      return
    }
    const x = this.seat(b.at!)
    if (!x) return
    if (this.guest?.kind !== WIRT || this.guest.gone) this.bring(WIRT, by.angle + this.side(by), 3)
    this.walkToSeat(x, 1.8)
    this.goto('visit', [x.id], 1.4)
    // Ein Schnaps aufs Haus, dann die Rechnung
    this.solo(2.3)
    go(2, () => { this.guest?.fig.throwChips(); this.onSound('pour'); this.glass(x) })
    go(3.7, () => { this.billed = s.seq; this.onSound('cash'); if (this.s) this.moods(this.s) })
    go(4.1, () => this.loot(x, () => by.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)), Math.min(16, 6 + Math.round(b.amt / 60))))
    go(5.9, () => this.goto('close', [b.by], 1.1))
  }
  private glass(x: Seat) {
    const glass = new T.Group(), k = new Kit()
    k.add(cyl(0.034, 0.026, 0.085, 20), std({ color: '#d98a1e', roughness: 0.1, emissive: '#a35a08', emissiveIntensity: 0.5 }), [0, 0.043, 0]).add(cyl(0.041, 0.03, 0.11, 20), std({ color: '#eef6f2', roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false }), [0, 0.055, 0])
    k.build(glass, true, false)
    glass.scale.setScalar(1.6)
    this.scene.add(glass)
    this.slide = { m: glass, from: this.guest!.fig.propWorld(), to: x.group.localToWorld(v(-0.05, TOP_Y, 0.8)), t: 0 }
    this.after(6, () => glass.removeFromParent())
  }

  // ---------- Superhelden-Duell ----------
  private ring: { fig: Figure; group: T.Group; kind: number; from: T.Vector3; t: number; push: number; out: number }[] = []
  private hit: { i: number; t: number; leap: boolean; done: boolean } | null = null
  private nextHit = 0
  private ko = -1
  private clearRing() {
    this.room.smash(0, false); this.room.smash(1, false)
    if (!this.ring.length) return
    this.ring.forEach((x) => x.group.removeFromParent())
    this.ring = []
  }
  /** Scherben: fliegen vom Fenster in den Raum und bleiben kurz liegen */
  private shards: { m: T.Mesh; v: T.Vector3; t: number }[] = []
  private shardM = new T.MeshPhysicalMaterial({ color: '#d4ecf8', roughness: 0.05, transparent: true, opacity: 0.6, side: T.DoubleSide, emissive: '#6f9ab4', emissiveIntensity: 0.25 })
  private burstIn(i: number) {
    const x = this.ring[i]
    if (!x || x.t) return
    const at = this.room.smash(i)
    x.from = at
    x.t = 0.001
    x.group.visible = true
    x.group.position.copy(at)
    this.onSound('smash')
    this.shake = 0.28
    this.smoke(at, 6, 0.2)
    for (let n = 0; n < 46; n++) {
      const w = 0.05 + Math.random() * 0.13, g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute([-w, -w * Math.random(), 0, w * Math.random(), -w * 0.4, 0, (Math.random() - 0.5) * w, w * 1.3, 0], 3)); g.computeVertexNormals()
      const m = new T.Mesh(g, this.shardM)
      m.position.copy(at).add(v(0, (Math.random() - 0.5) * 1.3, (Math.random() - 0.5) * 1.3))
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
      this.scene.add(m)
      this.shards.push({ m, v: v(-1.2 - Math.random() * 3.6, 0.4 + Math.random() * 2.2, (Math.random() - 0.5) * 2.4), t: 0 })
    }
  }
  private brawl(s: State) {
    const k = s.kampf!, go = this.timer(s)
    if (!this.ring.length) {
      this.ko = -1
      this.hit = null
      this.ring = [HELD, BOESE].map((kind) => {
        const fig = new Figure(kind), group = new T.Group()
        group.add(fig.root)
        fig.root.scale.setScalar(0.72)
        fig.root.position.y = -0.2
        group.visible = false
        this.scene.add(group)
        return { fig, group, kind, from: v(), t: 0, push: 0, out: 0 }
      })
    }
    if (s.phase === 'kampf') {
      // Erst kracht der Bösewicht durchs Fenster, dann der Held hinterher
      this.goto('crash', [], 0.8)
      this.onSound('whizz')
      go(1.5, () => this.burstIn(1))
      go(2.7, () => this.burstIn(0))
      go(3.35, () => this.goto('brawl', [], 0.9))
      go(4.3, () => this.ring.forEach((x, i) => (i ? x.fig.play('puff') : x.fig.set('cheer'))))
      go(6.5, () => this.ring.forEach((x) => x.fig.set('box')))
      return
    }
    // Nach dem Überspringen stehen beide sofort auf dem Tisch
    this.ring.forEach((x) => { x.t ||= 9; x.group.visible = true })
    if (s.phase === 'hiebe') {
      this.ring.forEach((x) => x.fig.set('box'))
      this.nextHit = 0.7
      this.goto('duel', [], 0.8)
      this.onSound('gong')
      return
    }
    // Der letzte Schlag: Anlauf, Treffer, der Verlierer fliegt durchs Fenster wieder hinaus
    this.goto('duel', [], 0.4)
    this.hit = { i: k.win, t: 0, leap: true, done: false }
    go(0.42, () => {
      const lose = this.ring[1 - k.win], win = this.ring[k.win]
      this.ko = k.win
      this.onSound('bang'); this.onSound('gong')
      this.shake = 0.4
      if (lose) { const p = lose.fig.headWorld(); this.feathers(lose.kind, p, 22); this.smoke(p, 8, 0.16); this.star.position.copy(p); this.star.scale.setScalar(0.3); this.starMax = 2.2; this.star.visible = true; lose.from = lose.group.position.clone(); lose.out = 0.001; lose.fig.panic = 9 }
      win?.fig.set('cheer')
    })
    go(1.3, () => this.goto('brawl', [], 1))
    go(1.6, () => { this.onSound('cash'); for (const x of this.seats) if ((k.out[x.id] ?? 0) > 0) for (let i = 0; i < 7; i++) this.after(i * 0.07, () => this.fly(x.fig.kind, v(0, 1.5, 0), this.stackAt(x.id), 0.8, 0.6, (m) => { this.onClink(); this.after(0.3, () => m.removeFromParent()) })) })
    // Der Sieger verabschiedet sich und fliegt ebenfalls hinaus
    go(5.2, () => { const w = this.ring[k.win]; if (w) { w.from = w.group.position.clone(); w.out = 0.001; this.onSound('whizz') } })
  }
  private scuffle(dt: number) {
    this.shards = this.shards.filter((g) => {
      g.t += dt
      if (g.m.position.y > 0.02) { g.v.y -= dt * 7; g.m.position.addScaledVector(g.v, dt); g.m.rotation.x += dt * 7; g.m.rotation.y += dt * 5 } else g.m.rotation.set(-Math.PI / 2, 0, g.m.rotation.z)
      if (g.t < 9) return true
      g.m.removeFromParent(); g.m.geometry.dispose()
      return false
    })
    const s = this.s
    if (!this.ring.length || !s?.kampf) return
    // Die beiden umkreisen sich langsam
    const fight = s.phase === 'hiebe', turn = s.phase === 'kampf' ? 0 : Math.sin(this.t * 0.7) * 0.75
    const home = (i: number) => { const side = i ? 1 : -1, r = (fight ? 0.42 : 0.52) + this.ring[i].push; return v(Math.cos(turn) * side * r, TOP_Y, Math.sin(turn) * side * r) }
    if (fight && !this.hit && (this.nextHit -= dt) <= 0) { this.hit = { i: Math.random() < 0.5 ? 0 : 1, t: 0, leap: Math.random() < 0.3, done: false }; this.nextHit = 0.12 + Math.random() * 0.28 }
    const h = this.hit
    if (h) {
      h.t += dt
      const long = h.leap ? 0.42 : 0.12, a = this.ring[h.i], b = this.ring[1 - h.i]
      if (!h.leap && h.t - dt < 0.02) a.fig.jab()
      if (!h.done && h.t >= long) {
        h.done = true
        a.fig.jab(); b.fig.ouch()
        b.push = h.leap ? 0.42 : 0.12
        const at = b.fig.headWorld().lerp(a.fig.headWorld(), 0.3)
        this.onSound(h.leap ? 'thud' : 'punch'); if (h.leap) this.onSound('punch')
        this.shake = h.leap ? 0.22 : 0.05
        this.feathers(b.kind, at, h.leap ? 7 : 2)
        this.smoke(at, h.leap ? 5 : 1, h.leap ? 0.11 : 0.05)
        this.star.position.copy(at); this.star.scale.setScalar(0.1); this.starMax = h.leap ? 1.1 : 0.45; this.star.visible = true
      }
      if (h.t > long + (h.leap ? 0.35 : 0.1)) this.hit = null
    }
    this.ring.forEach((x, i) => {
      if (!x.group.visible || !x.t) return
      const g = x.group, foe = this.ring[1 - i], was = x.t, side = i ? 1 : -1
      x.t += dt
      x.push *= Math.exp(-dt * 3.2)
      const d = clamp01(x.t / 0.95), goal = home(i)
      if (x.out) {
        // Hinaus durch das Fenster, durch das er gekommen ist
        x.out += dt
        const u = clamp01(x.out / (this.ko === i ? 1.15 : 0.95)), e = this.ko === i ? u * u : u
        g.position.lerpVectors(x.from, this.room.smash(i).add(v(0.5, 0, 0)), e)
        g.position.y += Math.sin(e * Math.PI) * 0.35
        if (this.ko === i) { g.rotation.y += (Math.PI / 2 - g.rotation.y) * Math.min(1, dt * 8); x.fig.root.rotation.x = e * 1.2 } else { g.rotation.z -= side * dt * 9; g.rotation.x += dt * 4 }
        g.scale.setScalar(1 - Math.max(0, u - 0.9) * 6)
        if (u >= 1) { g.visible = false; if (this.ko !== i) this.onSound('smash') }
      } else if (d < 1) {
        // Kopfüber herein, kurz vor dem Tisch aufrichten
        g.position.lerpVectors(x.from, goal, d)
        g.position.y += Math.sin(d * Math.PI) * 0.75
        g.rotation.y = -Math.PI / 2
        x.fig.root.rotation.x = (1 - d) * 1.35
      } else {
        if (was < 0.95 && x.t < 5) { this.onSound('thud'); this.shake = 0.24; this.smoke(goal.clone().setY(TOP_Y + 0.05), 9, 0.14) }
        const e = 1 - Math.exp(-dt * 11), face = foe.group.position.clone().sub(g.position), want = this.ko === i ? 0 : Math.atan2(face.x, face.z) * (fight || s.phase === 'ko' ? 1 : 0.72)
        const go = goal.clone()
        if (h && h.i === i && h.leap) { const u = Math.min(1, h.t / 0.42); go.lerp(foe.group.position, u * 0.62); go.y = TOP_Y + Math.sin(u * Math.PI) * 0.6 }
        g.position.lerp(go, h?.leap && h.i === i ? 1 - Math.exp(-dt * 22) : e)
        g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * e
        g.rotation.z += (-side * x.push * 0.8 - g.rotation.z) * e
        x.fig.root.rotation.x += (0 - x.fig.root.rotation.x) * e
      }
      x.fig.look.lerp(this.ko === i || !foe ? this.cam.position : foe.group.position.clone().setY(TOP_Y + 0.8), 0.2)
      x.fig.update(dt, this.t)
      x.fig.shed = 0
    })
  }

  // ---------- Casino ----------
  private casino: Casino
  private laid: { m: T.Mesh; id: string }[] = []
  private sweep() { this.laid.forEach((x) => x.m.removeFromParent()); this.laid = [] }
  private deal(s: State) {
    const c = s.casino!, go = this.timer(s), n = this.seats.length
    if (this.guest?.kind !== CROUPIER || this.guest.gone) {
      // Steht in der Lücke am nächsten zur Bar, mit Blick zur Kamera
      const gap = Math.PI / Math.max(1, n), a = n % 2 ? gap : 0, r = 1.82 + Math.max(0, 0.95 - gap) * 1.35
      this.bring(CROUPIER, a + 0.8, 3.1)
      this.walkTo(a, r, 1.4)
      this.solo(1.6)
    }
    const fig = this.guest!.fig
    if (!this.casino.open) go(s.phase === 'roulette' || s.phase === 'einsatz' ? 0.7 : 0, () => { if (this.casino.show(c.game)) { this.smoke(v(0, 1, 0), 18, 0.22); this.onSound('pop') } })
    switch (s.phase) {
      case 'roulette': case 'einsatz': case 'karten': this.goto('dealer', [], 1.4); break
      case 'kugel': {
        // Jetzt darf jeder sehen, wer worauf gesetzt hat
        this.goto('dealer', [], 0.8)
        go(0.1, () => {
          for (const x of this.seats) Object.entries(c.bets[x.id] ?? {}).forEach(([f, amt], i) => this.lay(x, fieldAt(f), amt, i * 0.06))
        })
        go(1.5, () => { fig.throwChips(); this.casino.spin(c.n); this.goto('wheel', [], 1.2) })
        break
      }
      case 'haus': this.goto('bank21', [], 1); go(0.5, () => fig.throwChips()); break
      case 'kasse': {
        this.goto('dealer', [], 1.2)
        go(0.9, () => {
          fig.throwChips()
          for (const l of this.laid) { l.m.visible = false; this.fly(this.seat(l.id)?.fig.kind ?? 0, l.m.position, (c.out[l.id] ?? 0) >= 0 ? this.stackAt(l.id) : fig.handWorld(), 0.8, 0.5, (m) => m.removeFromParent()) }
          for (const x of this.seats) if ((c.out[x.id] ?? 0) > 0) this.give(x, Math.min(12, 3 + Math.round(c.out[x.id] / 60)))
          this.onSound('cash')
        })
        go(2, () => this.sweep())
      }
    }
  }
  private stackAt(id: string) { return this.seat(id)?.group.localToWorld(v(0.36, TOP_Y + 0.08, 0.76)) ?? v(0, TOP_Y, 0) }
  /** Einsatz auf ein Feld legen: je mehr, desto höher der Stapel */
  private lay(x: Seat, to: T.Vector3, amt: number, wait: number) {
    const n = 1 + Math.min(4, Math.round(amt / 90)), j = (x.fig.kind * 2.4) % 6.28
    const at = to.clone().add(v(Math.cos(j) * 0.02, 0, Math.sin(j) * 0.02))
    const under = this.laid.filter((l) => Math.hypot(l.m.position.x - at.x, l.m.position.z - at.z) < 0.03).length
    for (let i = 0; i < n; i++) this.after(wait + i * 0.05, () => this.fly(x.fig.kind, this.stackAt(x.id), at.clone().setY(TOP_Y + 0.006 + CH / 2 + (under + i) * CH * 0.8), 0.6, 0.45, (m) => { m.rotation.set(0, i, 0); this.laid.push({ m, id: x.id }); this.onClink() }))
  }
  /** Blackjack: alle Karten, die gerade auf dem Tisch liegen sollen */
  private hands(s: State, fresh: boolean) {
    const c = s.casino
    if (c?.game !== 'blackjack' || !['karten', 'haus'].includes(s.phase)) return
    if (fresh && s.phase === 'karten') for (const x of this.seats) if (c.bets[x.id]) this.lay(x, x.dir.clone().multiplyScalar(1.05).setY(TOP_Y), c.bets[x.id].bj, 0)
    if (this.casino.show('blackjack')) this.onSound('pop')
    const n = this.seats.length, first = fresh && s.phase === 'karten'
    this.seats.forEach((x, j) => (c.hands[x.id] ?? []).forEach((k, i) => {
      const at = x.dir.clone().multiplyScalar(n > 6 ? 0.8 : 0.74), size = n > 7 ? 0.95 : 1.2
      this.casino.card(x.id + i, k, at.add(v((i - 0.5) * 0.062 * size, 0.006 + i * 0.003, i * 0.012)), size, true, first ? 0.3 + (i * (n + 1) + j) * 0.13 : 0)
    }))
    c.bank.forEach((k, i) => {
      if (s.phase === 'karten' && i > 1) return
      const up = i === 0 || s.phase === 'haus', m = s.phase === 'haus' ? c.bank.length : 2
      this.casino.card('bank' + i, k, v((i - (m - 1) / 2) * 0.2, 0.006 + i * 0.002, -0.08), 1.55, up, first ? 0.3 + (i * (n + 1) + n) * 0.13 : i < 2 ? 0.8 : 0.8 + (i - 1) * 1.1)
    })
  }
  private slide: { m: T.Group; from: T.Vector3; to: T.Vector3; t: number } | null = null
  private walk(dt: number) {
    if (this.slide) {
      const s = this.slide
      s.t = Math.min(1, s.t + dt / 0.9)
      s.m.position.lerpVectors(s.from, s.to, 1 - Math.pow(1 - s.t, 3))
      s.m.position.y += Math.sin(s.t * Math.PI) * 0.12
      if (s.t >= 1) this.slide = null
    }
    const g = this.guest
    this.rimT -= dt; this.fog -= dt
    const lead = g && !g.gone ? g.group.position : this.cops[0]?.group.position
    this.rim.intensity += ((this.rimT > 0 && lead ? 15 : 0) - this.rim.intensity) * (1 - Math.exp(-dt * 5))
    if (lead) this.rim.position.copy(lead).multiplyScalar(1.22).setY(lead.y + 1.9)
    if (this.fog > 0 && lead && Math.random() < dt * 9) this.smoke(v(lead.x + (Math.random() - 0.5) * 1.3, 0.12, lead.z - 0.1 - Math.random() * 0.4), 1, 0.17)
    // Kommt der Don, wird es im Pub düster und rot
    this.dark += ((g?.kind === DON && !g.gone ? 1 : this.s && hidden(this.s) && this.s.phase !== 'karte' ? 1.25 : g?.kind === UHU ? 0.7 : g?.kind === KONDOR ? 0.75 : g?.kind === ELSTER && !g.gone ? 0.6 : g?.kind === RICHTER ? 0.3 : this.s?.razzia && this.cops.length ? 0.8 : this.s?.r?.kind === 'finale' && ['answer', 'reveal', 'weiter'].includes(this.s.phase) ? 0.45 : 0) - this.dark) * (1 - Math.exp(-dt * 1.8))
    this.gl.toneMappingExposure = 1.05 * (1 - 0.42 * this.dark)
    this.glare.color.set(g?.kind === UHU ? '#a25cff' : g?.kind === ELSTER ? '#5f86d8' : g?.kind === KONDOR ? '#6fe0c0' : '#ff2a18')
    this.glare.intensity = g?.kind === DON || g?.kind === UHU || g?.kind === KONDOR ? 6.5 * this.dark : g?.kind === ELSTER ? 3 : 0
    if (!g) return
    if (g.air) {
      const w = g.air
      w.t += dt
      this.place(g)
      g.fig.walking = false
      g.fig.look.lerp(this.cam.position, 0.15)
      if (w.turn && Math.random() < dt * 5) this.feathers(g.fig.kind, g.fig.headWorld(), 1)
      if (w.h < 0 && Math.random() < dt * 16) this.smoke(g.group.position.clone().setY(0.15).add(v((Math.random() - 0.5) * 0.9, 0, (Math.random() - 0.5) * 0.9)), 1, 0.18)
      if (w.t >= w.dur) {
        g.air = undefined
        g.fig.soar = 0
        g.group.rotation.z = 0
        if (w.h > 0) { this.smoke(g.group.position.clone().setY(0.2), 9, 0.2); this.onSound('thud'); this.shake = Math.max(this.shake, w.turn ? 0.08 : 0.4) }
        w.land()
      }
      this.glare.position.copy(g.group.position).multiplyScalar(0.55).setY(2.3)
      g.fig.update(dt, this.t)
      g.fig.shed = 0
      return
    }
    const x = this.seat(g.at), pos = () => v(Math.sin(g.a) * g.r, 0, -Math.cos(g.a) * g.r)
    const was = pos()
    if (g.way) {
      const w = g.way
      w.t = Math.min(1, w.t + dt / w.dur)
      const k = w.t < 0.5 ? 2 * w.t * w.t : 1 - Math.pow(2 - 2 * w.t, 2) / 2
      g.a = w.a + w.da * k
      // Außen um die Stühle herum
      g.r = w.r + w.dr * k + Math.sin(k * Math.PI) * Math.min(0.6, Math.abs(w.da) * 0.4)
      if (w.t >= 1) { g.way = null; if (g.gone) { g.group.removeFromParent(); this.guest = null; return } }
    } else if (g.patrol) { g.a += dt * 0.42; g.r += (2.85 - g.r) * (1 - Math.exp(-dt)) }
    const p = pos(), moving = !!g.way || g.patrol
    g.group.position.copy(p)
    // Bei vollem Tisch etwas höher, damit er hinter den Nachbarn hervorschaut
    if (g.kind === RICHTER) g.group.position.y = 0.55
    else g.group.position.y += ((x && !moving ? (0.66 - this.gap()) * 0.5 : 0) - g.group.position.y)
    g.fig.walking = moving
    const to = moving && !(g.fig.armed && g.kind === SHERIFF) ? p.clone().sub(was) : x ? (g.fig.armed ? x.group.position.clone() : x.group.position.clone().multiplyScalar(0.4)).sub(p) : p.clone().negate()
    if (to.lengthSq() > 1e-8) {
      const want = Math.atan2(to.x, to.z), d = Math.atan2(Math.sin(want - g.group.rotation.y), Math.cos(want - g.group.rotation.y))
      g.group.rotation.y += d * (1 - Math.exp(-dt * 9))
    }
    g.fig.look.lerp(x && !moving ? x.fig.headWorld() : this.shot.kind === 'boss' ? this.cam.position : v(0, 1.2, 0), 0.15)
    this.glare.position.copy(p).multiplyScalar(0.55).setY(2.3)
    g.fig.update(dt, this.t)
    if (g.fig.fume) { this.smoke(g.fig.fume, 1, 0.045); g.fig.fume = null }
    if (g.fig.shed) { this.feathers(g.fig.kind, g.fig.headWorld(), Math.min(4, g.fig.shed)); g.fig.shed = 0 }
  }

  private placePlates() {
    const w = this.canvas.parentElement!.clientWidth, h = this.canvas.parentElement!.clientHeight
    const top = this.shot.kind === 'top' ? ease(this.cut) : 0
    const put: [number, number][] = []
    for (const x of this.seats) {
      const el = this.plates.get(x.id)
      if (!el) continue
      const head = x.fig.gone ? x.group.position.clone().setY(1.7) : x.fig.root.getWorldPosition(v()).setY(1.98)
      const p = head.lerp(x.dir.clone().multiplyScalar(1.5).setY(TOP_Y + 0.1), top).project(this.cam)
      let sx = (p.x * 0.5 + 0.5) * w
      let sy = Math.max(h * 0.06, (-p.y * 0.5 + 0.5) * h)
      let show = p.z < 1 && sx > 30 && sx < w - 30 && sy > -60 && sy < h * 0.97 && this.shot.kind !== 'final' && (this.shot.kind !== 'close' || this.shot.ids[0] === x.id) && !(this.shot.kind === 'lobby' && sx < h * 0.64)
      // Nahaufnahme: fest neben den Kopf, sonst verdeckt das Schild beim Strecken das Gesicht
      if (this.shot.kind === 'close') { const k = ease(this.cut); sx += h * 0.28 * k; sy += (h * 0.1 - sy) * k }
      if (top < 0.5) {
        // nicht über Rundenanzeige und Knöpfe legen, Nachbarn nicht überdecken
        if (sx < h * 0.36) sy = Math.max(sy, h * 0.2)
        if (sx > w - h * 0.42) sy = Math.max(sy, h * 0.135)
        if (this.shot.kind === 'pay' && sx > w - Math.min(h * 0.01, w * 0.006) * 70 && sy > h * 0.2) show = false
        if (show) { for (const [a, b] of put) if (Math.abs(a - sx) < h * 0.16 && Math.abs(b - sy) < h * 0.085) sy = b + h * 0.085; put.push([sx, sy]) }
      }
      el.style.opacity = show ? '1' : '0'
      el.style.transform = `translate(-50%,-50%) translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`
    }
  }
}
