import * as T from 'three'
import { ball, box, bricks, canvasTex, cyl, damask, Kit, lathe, leather as hide, planks, plaster, rich, rng, std, uv, wood } from './kit'

export const TABLE_R = 1.5
export const FELT_R = 1.33
export const TOP_Y = 0.8
const W = 5.6, H = 3.7

const glow = canvasTex(128, 128, (g) => {
  const a = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  a.addColorStop(0, 'rgba(255,255,255,1)')
  a.addColorStop(0.25, 'rgba(255,255,255,.35)')
  a.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = a
  g.fillRect(0, 0, 128, 128)
})
function halo(color: string, size: number, opacity: number) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color, opacity, blending: T.AdditiveBlending, depthWrite: false, transparent: true }))
  s.scale.setScalar(size)
  return s
}

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
/** Der Pub: Dielen, Täfelung, Bar mit Flaschenwand, Kamin, Fenster, Lampen und der runde Tisch. */
export function buildRoom(scene: T.Scene) {
  const r = rng(42)
  const dark = rich(wood(20, 15), 1.4, 0.34, 0.68)
  const mid = rich(wood(23, 24, 9), 1.4, 0.3, 0.64)
  const oak = rich(wood(27, 34, 4), 1.2, 0.2, 0.5)
  const brass = std({ color: '#c9973f', metalness: 1, roughness: 0.26 })
  const black = std({ color: '#17130f', roughness: 0.55, metalness: 0.4 })
  const leather = rich(hide('#6a231c'), 2, 0.34, 0.62)
  const green = rich(damask('#1d3b2a', '#2b5239'), 0.8, 0.5, 0.95)
  const cream = rich(plaster('#cbb487'), 3, 0.86, 1)
  const brick = rich(bricks(), 7, 0.8, 1)
  const k = new Kit()

  // Boden, Wände, Decke
  const floorT = planks(25, 30)
  const floor = new T.Mesh(uv(new T.PlaneGeometry(W * 2, W * 2), 1.7, 3.2), rich(floorT, 3, 0.36, 0.82, {}, 60))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  const ceiling = new T.Mesh(uv(new T.PlaneGeometry(W * 2, W * 2), 3, 3), std({ map: planks(22, 17, 8, 19), roughness: 0.9 }))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = H
  scene.add(ceiling)
  const beams = new Kit()
  for (let i = -2; i <= 2; i++) beams.add(uv(box(0.24, 0.26, W * 2), 1, 1), dark, [i * 2.2, H - 0.12, 0])
  beams.add(box(W * 2, 0.2, 0.22), dark, [0, H - 0.3, -2.9]).add(box(W * 2, 0.2, 0.22), dark, [0, H - 0.3, 2.9])
  const beamGroup = new T.Group()
  beams.build(beamGroup, false)
  scene.add(beamGroup)

  // vier Wände: unten Täfelung, oben Putz
  for (let w = 0; w < 4; w++) {
    const a = (w * Math.PI) / 2
    const at = (x: number, y: number, z: number): [number, number, number] => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]
    const upper = w % 2 ? cream : green
    k.add(uv(new T.PlaneGeometry(W * 2, H), w % 2 ? 4 : 11, w % 2 ? 1.4 : 3.65), upper, at(0, H / 2, -W), [0, a, 0])
    k.add(box(W * 2, 1.25, 0.06, 0.005), dark, at(0, 0.62, -W + 0.03), [0, a, 0])
    for (let i = 0; i < 12; i++) {
      const x = -W + 0.47 + i * 0.934
      k.add(box(0.76, 0.86, 0.05, 0.02), mid, at(x, 0.66, -W + 0.075), [0, a, 0])
      k.add(box(0.58, 0.68, 0.05, 0.02), dark, at(x, 0.66, -W + 0.1), [0, a, 0])
    }
    k.add(box(W * 2, 0.09, 0.14, 0.02), mid, at(0, 1.27, -W + 0.07), [0, a, 0])
    k.add(box(W * 2, 0.16, 0.1, 0.02), mid, at(0, 0.08, -W + 0.1), [0, a, 0])
    k.add(box(W * 2, 0.12, 0.1, 0.02), mid, at(0, H - 0.32, -W + 0.05), [0, a, 0])
  }

  // ---- Bar an der Rückwand ----
  const bz = -4.05
  k.add(uv(box(6.2, 1.08, 0.6, 0.02), 3, 1), mid, [0, 0.54, bz])
  for (let i = 0; i < 7; i++) {
    k.add(box(0.72, 0.74, 0.04, 0.02), dark, [-2.64 + i * 0.88, 0.58, bz + 0.31])
    k.add(box(0.56, 0.58, 0.04, 0.02), mid, [-2.64 + i * 0.88, 0.58, bz + 0.325])
  }
  k.add(uv(box(6.5, 0.08, 0.86, 0.03), 3, 1), oak, [0, 1.12, bz + 0.04])
  k.add(cyl(0.025, 0.025, 6.1, 14), brass, [0, 0.2, bz + 0.48], [0, 0, Math.PI / 2])
  for (let i = -3; i <= 3; i++) k.add(cyl(0.014, 0.014, 0.17, 8), brass, [i * 0.95, 0.2, bz + 0.4], [Math.PI / 2, 0, 0])
  // Zapfanlage
  for (const x of [-0.9, 0.9]) {
    k.add(cyl(0.05, 0.065, 0.34), brass, [x, 1.33, bz - 0.04]).add(box(0.62, 0.1, 0.12, 0.04), brass, [x, 1.52, bz - 0.04])
    for (const d of [-0.2, 0, 0.2]) {
      k.add(cyl(0.012, 0.016, 0.1, 10), brass, [x + d, 1.45, bz + 0.05], [0.3, 0, 0])
      k.add(cyl(0.024, 0.014, 0.22, 12), d ? (d > 0 ? std({ color: '#b8432f' }) : std({ color: '#1f6b4a' })) : black, [x + d, 1.68, bz - 0.02], [-0.12, 0, 0])
    }
  }
  // Rückbuffet mit Regalen
  const sz = -W + 0.22
  k.add(uv(box(6.2, 0.95, 0.4, 0.02), 3, 1), dark, [0, 0.48, sz]).add(box(6.3, 0.06, 0.5, 0.02), oak, [0, 0.98, sz])
  for (const x of [-3.05, -1.05, 1.05, 3.05]) k.add(box(0.14, 2.1, 0.3, 0.02), mid, [x, 2.02, sz - 0.02])
  k.add(box(6.5, 0.18, 0.42, 0.03), mid, [0, 3.08, sz]).add(box(6.7, 0.06, 0.5, 0.02), oak, [0, 3.19, sz])
  const back = std({ color: '#5c3a17', emissive: '#e08a2c', emissiveIntensity: 0.34, roughness: 0.6 })
  for (const x of [-2.05, 0, 2.05]) k.add(new T.PlaneGeometry(1.88, 2), back, [x, 2, sz - 0.14])
  const glassMats = ['#3f7d3a', '#8a4b16', '#c88a2a', '#24485e', '#7a1f1f', '#d9cfa8', '#2d2a26'].map((c) => std({ color: c, roughness: 0.07, emissive: c, emissiveIntensity: 0.2 }))
  const bottles = [
    lathe([[0, 0], [0.042, 0], [0.044, 0.02], [0.044, 0.2], [0.016, 0.27], [0.015, 0.36], [0.02, 0.365], [0, 0.37]], 14),
    lathe([[0, 0], [0.052, 0], [0.054, 0.02], [0.05, 0.16], [0.02, 0.22], [0.019, 0.28], [0.026, 0.285], [0, 0.31]], 14),
    lathe([[0, 0], [0.036, 0], [0.038, 0.03], [0.03, 0.24], [0.014, 0.31], [0.013, 0.4], [0, 0.41]], 14),
  ]
  const label = std({ color: '#efe3c4', roughness: 0.9 })
  for (const [si, y] of [1.01, 1.56, 2.11, 2.62].entries()) {
    if (si) for (const x of [-2.05, 0, 2.05]) k.add(box(1.9, 0.035, 0.28, 0.01), oak, [x, y - 0.02, sz])
    if (si === 3) continue
    for (const sx of [-2.05, 0, 2.05]) for (let i = 0; i < 13; i++) {
      if (si === 0 && sx === 0 && i > 3 && i < 9) continue
      const b = Math.floor(r() * 3), x = sx - 0.84 + i * 0.14 + r() * 0.03
      k.add(bottles[b], glassMats[Math.floor(r() * glassMats.length)], [x, y, sz + 0.03 + r() * 0.05], [0, 0, 0], 0.9 + r() * 0.2)
      if (r() > 0.3) k.add(cyl(0.048, 0.048, 0.075, 14), label, [x, y + 0.1, sz + 0.055])
    }
  }
  for (const sx of [-2.05, 0, 2.05]) for (let i = 0; i < 11; i++) k.add(lathe([[0, 0], [0.032, 0], [0.042, 0.13], [0.04, 0.13], [0.03, 0.01], [0, 0.01]], 12), std({ color: '#d9e2dc', roughness: 0.1, transparent: true, opacity: 0.22 }), [sx - 0.8 + i * 0.16, 2.62, sz + 0.02])
  // Barhocker
  for (const x of [-2.5, -1.5, 1.5, 2.5]) {
    const z = bz + 0.95
    k.add(cyl(0.19, 0.17, 0.08), leather, [x, 0.78, z]).add(cyl(0.195, 0.195, 0.025), brass, [x, 0.735, z])
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.78
      k.add(cyl(0.018, 0.024, 0.76, 10), dark, [x + Math.cos(a) * 0.15, 0.37, z + Math.sin(a) * 0.15], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12])
    }
    k.add(new T.TorusGeometry(0.17, 0.012, 8, 28), brass, [x, 0.27, z], [Math.PI / 2, 0, 0])
  }

  // ---- Kamin links ----
  const fx = -W
  k.add(uv(box(0.7, H, 2.2, 0.01), 1.4, 2.6), brick, [fx + 0.3, H / 2, 0])
  k.add(box(0.04, 0.95, 1.16, 0.01), black, [fx + 0.655, 0.62, 0])
  k.add(uv(box(0.5, 0.12, 2.5, 0.03), 1, 1), oak, [fx + 0.72, 1.36, 0])
  for (const z of [-0.78, 0.78]) k.add(box(0.2, 1.24, 0.26, 0.03), mid, [fx + 0.72, 0.68, z])
  k.add(box(0.9, 0.08, 2, 0.02), std({ color: '#4b4640', roughness: 0.9 }), [fx + 0.95, 0.04, 0])
  for (let i = 0; i < 4; i++) k.add(cyl(0.055, 0.06, 0.62, 12), dark, [fx + 0.82, 0.16 + (i > 2 ? 0.1 : 0), (i - 1) * 0.1], [Math.PI / 2, 0, (i - 1) * 0.16])
  // Kaminsims: Kerzen und Uhr
  for (const z of [-1, -0.86, 0.95]) k.add(cyl(0.03, 0.032, 0.16 + r() * 0.1, 12), cream, [fx + 0.75, 1.5, z])
  k.add(box(0.14, 0.34, 0.3, 0.05), mid, [fx + 0.72, 1.59, 0]).add(cyl(0.1, 0.1, 0.02), label, [fx + 0.795, 1.62, 0], [0, 0, Math.PI / 2])
  k.add(box(0.008, 0.07, 0.008, 0.001), black, [fx + 0.81, 1.645, 0]).add(box(0.008, 0.008, 0.055, 0.001), black, [fx + 0.81, 1.62, 0.025])
  const flame = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u; uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float y=u.y; float w=n(vec2(u.x*5.,y*3.-t*2.4))*.6+n(vec2(u.x*11.,y*7.-t*4.2))*.4;
        float s=(1.-abs(u.x-.5)*2.); float f=smoothstep(.12,.75,s*(1.25-y)*(w+.45)-y*.32);
        vec3 c=mix(vec3(1.,.2,.02),vec3(1.,.78,.3),f); gl_FragColor=vec4(c*f*1.7,f); }`,
  })
  for (const [z, s] of [[-0.14, 0.9], [0.1, 1.1], [0.02, 1.25]] as const) {
    const m = new T.Mesh(new T.PlaneGeometry(0.75 * s, 0.6 * s), flame)
    m.position.set(fx + 0.8 + s * 0.06, 0.18 + 0.3 * s, z)
    m.rotation.y = Math.PI / 2
    scene.add(m)
  }
  const fire = new T.PointLight('#ff7a2a', 9, 7, 1.8)
  fire.position.set(fx + 1.3, 0.75, 0)
  scene.add(fire)
  const fireHalo = halo('#ff7a2a', 2.6, 0.4)
  fireHalo.position.set(fx + 1, 0.5, 0)
  scene.add(fireHalo)

  // ---- Fenster rechts, draußen Abend ----
  const sky = canvasTex(256, 256, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, 0, h)
    a.addColorStop(0, '#16273f'); a.addColorStop(0.7, '#3b5a78'); a.addColorStop(1, '#6d7f88')
    g.fillStyle = a; g.fillRect(0, 0, w, h)
    const q = rng(5)
    g.fillStyle = '#131c28'
    for (let x = 0; x < w; x += 34) { const hh = 50 + q() * 60; g.fillRect(x, h - hh, 32, hh); g.fillStyle = '#ffce7a'; for (let i = 0; i < 4; i++) if (q() > 0.4) g.fillRect(x + 6 + (i % 2) * 13, h - hh + 12 + (i > 1 ? 20 : 0), 6, 9); g.fillStyle = '#131c28' }
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(200,220,240,${q() * 0.25})`; const x = q() * w, y = q() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 14); g.stroke() }
  })
  const skyMat = new T.MeshBasicMaterial({ map: sky })
  const windows: { whole: T.Group; broken: T.Group; at: T.Vector3 }[] = []
  for (const z of [-2.3, 2.3]) {
    k.add(new T.PlaneGeometry(1.5, 1.5), skyMat, [W - 0.02, 2.15, z], [0, -Math.PI / 2, 0])
    for (const [y, zz, hh, d] of [[1.38, 0, 0.1, 1.7], [2.92, 0, 0.1, 1.7], [2.15, -0.8, 1.6, 0.1], [2.15, 0.8, 1.6, 0.1]]) k.add(box(0.1, hh, d, 0.01), mid, [W - 0.06, y, z + zz])
    k.add(box(0.26, 0.05, 1.8, 0.015), oak, [W - 0.12, 1.32, z])
    // Scheibe mit Sprossen als eigenes Teil, dahinter die Zacken, die nach dem Durchkrachen stehen bleiben
    const whole = new T.Group(), broken = new T.Group(), sash = new Kit(), jag = new T.Shape(), pane = std({ color: '#bcd8ea', roughness: 0.06, transparent: true, opacity: 0.13 }), edge = std({ color: '#d6ecf8', roughness: 0.1, transparent: true, opacity: 0.5, side: T.DoubleSide })
    sash.add(box(0.1, 1.5, 0.045, 0.01), mid, [W - 0.06, 2.15, z]).add(box(0.1, 0.045, 1.5, 0.01), mid, [W - 0.06, 2.45, z]).add(box(0.012, 1.5, 1.5, 0.002), pane, [W - 0.05, 2.15, z])
    sash.build(whole)
    jag.moveTo(-0.76, -0.76); jag.lineTo(0.76, -0.76); jag.lineTo(0.76, 0.76); jag.lineTo(-0.76, 0.76); jag.closePath()
    const hole = new T.Path()
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, q = (i % 2 ? 0.5 : 0.68) + r() * 0.09, m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); hole[i ? 'lineTo' : 'moveTo']((Math.cos(a) / m) * q * 0.98, (Math.sin(a) / m) * q * 0.98) }
    jag.holes.push(hole)
    const teeth = new T.Mesh(new T.ShapeGeometry(jag), edge)
    teeth.position.set(W - 0.05, 2.15, z); teeth.rotation.y = -Math.PI / 2
    broken.add(teeth)
    broken.visible = false
    scene.add(whole, broken)
    windows.push({ whole, broken, at: v(W - 0.1, 2.15, z) })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(cyl(0.05, 0.06, 1.75, 10), leather, [W - 0.13, 2.15, z + s * (0.78 + i * 0.07)])
    k.add(cyl(0.02, 0.02, 2.3, 10), brass, [W - 0.13, 3.04, z], [Math.PI / 2, 0, 0])
  }
  // Sitzbänke unter den Fenstern mit Tischchen
  for (const z of [-2.3, 2.3]) {
    k.add(box(0.6, 0.16, 2, 0.06), leather, [W - 0.45, 0.48, z]).add(box(0.62, 0.4, 2.04, 0.02), dark, [W - 0.45, 0.2, z]).add(box(0.14, 0.62, 2, 0.06), leather, [W - 0.2, 0.86, z])
    k.add(cyl(0.36, 0.36, 0.045, 30), oak, [W - 1.25, 0.74, z]).add(cyl(0.035, 0.05, 0.7, 12), black, [W - 1.25, 0.37, z]).add(cyl(0.2, 0.23, 0.04), black, [W - 1.25, 0.02, z])
  }
  // Dartscheibe zwischen den Fenstern
  const dart = canvasTex(256, 256, (g) => {
    g.translate(128, 128)
    g.fillStyle = '#161310'; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill()
    for (let i = 0; i < 20; i++) {
      const a0 = (i - 0.5) * 0.31416, a1 = a0 + 0.31416
      const ring = (r0: number, r1: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r1, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.fill() }
      ring(14, 100, i % 2 ? '#e6d8b5' : '#1b1714'); ring(94, 102, i % 2 ? '#1f7a4a' : '#b5331f'); ring(56, 63, i % 2 ? '#1f7a4a' : '#b5331f')
    }
    g.fillStyle = '#1f7a4a'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill()
    g.fillStyle = '#b5331f'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill()
  })
  k.add(box(0.06, 1, 1, 0.02), dark, [W - 0.04, 2.1, 0])
  k.add(new T.CircleGeometry(0.4, 48), std({ map: dart, roughness: 0.9 }), [W - 0.075, 2.1, 0], [0, -Math.PI / 2, 0])

  // ---- Vorderwand: Tür und Bilder ----
  k.add(box(1.25, 2.4, 0.1, 0.02), mid, [0, 1.2, W - 0.05]).add(box(1.02, 2.2, 0.1, 0.02), green, [0, 1.12, W - 0.09])
  for (const y of [0.55, 1.55]) for (const x of [-0.24, 0.24]) k.add(box(0.38, 0.78, 0.04, 0.02), dark, [x, y, W - 0.15])
  k.add(ball(0.04, 16), brass, [0.42, 1.08, W - 0.2])
  const pic = (seed: number) => canvasTex(128, 160, (g, w, h) => {
    const q = rng(seed)
    const sky2 = ['#b9c6b0', '#d8c79a', '#9fb3b8'][seed % 3]
    g.fillStyle = sky2; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 4; i++) { g.fillStyle = hsla(95 + q() * 45, 26, 42 - i * 8); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, 70 + i * 22 + Math.sin(x * 0.04 + q() * 2 + i * 2) * 10); g.lineTo(w, h); g.fill() }
    g.fillStyle = '#f3ead2'; g.fillRect(52, 92, 24, 15); g.fillStyle = '#6b3a22'; g.beginPath(); g.moveTo(48, 92); g.lineTo(64, 80); g.lineTo(80, 92); g.fill()
  })
  const hang = (x: number, y: number, z: number, ry: number, s: number, seed: number) => {
    const n: [number, number] = [Math.sin(ry), Math.cos(ry)]
    k.add(box(0.5 * s, 0.62 * s, 0.04, 0.015), seed % 2 ? brass : dark, [x + n[0] * 0.03, y, z + n[1] * 0.03], [0, ry, 0])
    k.add(new T.PlaneGeometry(0.4 * s, 0.52 * s), std({ map: pic(seed), roughness: 0.6 }), [x + n[0] * 0.055, y, z + n[1] * 0.055], [0, ry, 0])
  }
  ;[[-1.5, 2.2, 1.1], [-2.3, 2.35, 0.8], [-2.3, 1.78, 0.75], [-3.4, 2.1, 1.3], [1.5, 2.1, 1.2], [2.4, 2.4, 0.8], [2.4, 1.8, 0.8], [3.5, 2.15, 1.2]].forEach(([x, y, s], i) => hang(x, y, W, Math.PI, s, i + 1))
  ;[[-1.9, 2.1, 1.1], [-3, 2.2, 1.3], [1.9, 2.1, 1.2], [3, 2.25, 1]].forEach(([z, y, s], i) => hang(-W, y, z, Math.PI / 2, s, i + 12))
  k.build(scene, false)

  // Goldenes Schild über der Bar
  const sign = canvasTex(1024, 224, () => {})
  const drawSign = () => {
    const c = sign.image as HTMLCanvasElement, g = c.getContext('2d')!
    g.fillStyle = '#12281c'; g.fillRect(0, 0, 1024, 224)
    g.strokeStyle = '#d4a548'; g.lineWidth = 7; g.strokeRect(16, 16, 992, 192)
    const a = g.createLinearGradient(0, 50, 0, 180)
    a.addColorStop(0, '#f8dd94'); a.addColorStop(0.55, '#d4a548'); a.addColorStop(1, '#a06f20')
    g.fillStyle = a; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '700 138px "Bricolage Grotesque Variable", serif'
    g.fillText('Die Quote', 512, 120)
    for (const x of [112, 912]) for (let i = 0; i < 3; i++) { const an = -Math.PI / 2 + i * 2.094; g.beginPath(); g.arc(x + Math.cos(an) * 25, 110 + Math.sin(an) * 25, 22, 0, 7); g.fill() }
    sign.needsUpdate = true
  }
  drawSign()
  void document.fonts.load('700 138px "Bricolage Grotesque Variable"').then(drawSign)
  const board = new T.Mesh(new T.PlaneGeometry(2.5, 0.55), std({ map: sign, emissiveMap: sign, emissive: '#ffffff', emissiveIntensity: 0.35, roughness: 0.5 }))
  board.position.set(0, 2.93, sz + 0.28)
  scene.add(board)

  // ---- Tisch ----
  const t = new Kit()
  const rail = rich(hide('#4a2316', 31), 1.6, 0.26, 0.5, { clearcoat: 0.35, clearcoatRoughness: 0.35 })
  t.add(lathe([[0.55, 0], [0.62, 0.02], [0.6, 0.08], [0.26, 0.16], [0.17, 0.3], [0.2, 0.5], [0.34, 0.64], [0.62, 0.72], [0.62, 0.74], [0, 0.74]], 48), mid)
  t.add(uv(cyl(TABLE_R - 0.03, TABLE_R - 0.1, 0.07, 96), 4, 1), mid, [0, 0.75, 0])
  t.add(uv(new T.TorusGeometry(TABLE_R - 0.085, 0.085, 24, 140), 14, 1.2), rail, [0, 0.8, 0], [Math.PI / 2, 0, 0], [1, 1, 0.62])
  t.add(new T.TorusGeometry(FELT_R + 0.004, 0.009, 8, 120), brass, [0, TOP_Y + 0.004, 0], [Math.PI / 2, 0, 0])
  for (let i = 0; i < 48; i++) t.add(ball(0.011, 8), brass, [Math.cos((i / 48) * 6.2832) * (TABLE_R - 0.002), 0.775, Math.sin((i / 48) * 6.2832) * (TABLE_R - 0.002)])
  const feltT = canvasTex(2048, 2048, (g, w) => {
    g.fillStyle = '#0c5130'; g.fillRect(0, 0, w, w)
    const q = rng(77)
    for (let i = 0; i < 150000; i++) { g.strokeStyle = q() > 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.1)'; const x = q() * w, y = q() * w, a = q() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.stroke() }
    g.strokeStyle = 'rgba(236,205,130,.55)'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, w / 2, w * 0.335, 0, 7); g.stroke()
    g.lineWidth = 2.6; g.beginPath(); g.arc(w / 2, w / 2, w * 0.326, 0, 7); g.stroke()
  })
  t.add(new T.CircleGeometry(FELT_R, 96), std({ map: feltT, bumpMap: feltT, bumpScale: 1.6, roughness: 1 }), [0, TOP_Y, 0], [-Math.PI / 2, 0, 0])
  t.build(scene)
  const rugT = canvasTex(2048, 2048, (g, w) => {
    g.scale(2, 2); w /= 2
    const c = w / 2
    const ring = (rr: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, c * rr, 0, 7); g.fill() }
    ring(1, '#c9a35a'); ring(0.975, '#5d1d1a'); ring(0.9, '#c9a35a'); ring(0.888, '#173d2b'); ring(0.76, '#c9a35a'); ring(0.75, '#6a211c')
    g.fillStyle = '#c9a35a'
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832; g.save(); g.translate(c + Math.cos(a) * c * 0.825, c + Math.sin(a) * c * 0.825); g.rotate(a); g.beginPath(); g.moveTo(0, -20); g.lineTo(13, 0); g.lineTo(0, 20); g.lineTo(-13, 0); g.fill(); g.restore() }
    const q = rng(3)
    // Ranken im roten Feld, dann Knüpfflor
    g.lineWidth = 3
    for (const [rr, n] of [[0.937, 60], [0.66, 32]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; g.save(); g.translate(c + Math.cos(a) * c * rr, c + Math.sin(a) * c * rr); g.rotate(a); g.strokeStyle = '#c9a35a'; g.beginPath(); g.arc(0, 0, rr > 0.9 ? 8 : 16, 0.6, 5.4); g.stroke(); g.fillStyle = i % 2 ? '#1f5a3d' : '#d9c08a'; g.beginPath(); g.arc(0, 0, rr > 0.9 ? 3 : 6, 0, 7); g.fill(); g.restore() }
    for (let i = 0; i < 170000; i++) { g.fillStyle = q() > 0.55 ? `rgba(255,235,205,${q() * 0.1})` : `rgba(0,0,0,${q() * 0.24})`; g.fillRect(q() * w, q() * w, 1, 2.6) }
  })
  const rug = new T.Mesh(new T.CircleGeometry(2.75, 80), std({ map: rugT, bumpMap: rugT, bumpScale: 3, roughness: 1 }))
  rug.rotation.x = -Math.PI / 2
  rug.position.y = 0.006
  rug.receiveShadow = true
  scene.add(rug)

  // ---- Licht ----
  scene.add(new T.HemisphereLight('#ffe2c0', '#4a3020', 0.8))
  const spot = new T.SpotLight('#ffd49a', 40, 9, 1.02, 0.75, 1.7)
  spot.position.set(0, 3.5, 0.15)
  spot.target.position.set(0, 0.5, 0)
  spot.castShadow = true
  spot.shadow.mapSize.set(2048, 2048)
  spot.shadow.bias = -0.0008
  spot.shadow.normalBias = 0.04
  spot.shadow.radius = 5
  spot.shadow.camera.near = 0.6
  scene.add(spot, spot.target)
  for (const x of [-2, 2]) {
    const p = new T.PointLight('#ffb25e', 10, 6, 1.7)
    p.position.set(x, 2.5, -3.6)
    scene.add(p)
  }
  const moon = new T.PointLight('#7ba6d8', 7, 7, 1.6)
  moon.position.set(W - 1, 2.3, 0)
  scene.add(moon)
  const door = new T.PointLight('#ffbf77', 8, 7, 1.7)
  door.position.set(0, 2.7, 3.9)
  scene.add(door)

  // Hängelampen: groß über dem Tisch, klein über der Bar
  const lampAt = (x: number, y: number, z: number, s: number) => {
    const g = new T.Group()
    const l = new Kit()
    l.add(lathe([[0.02, 0.2], [0.05, 0.19], [0.09, 0.15], [0.3, 0.02], [0.32, 0], [0.31, 0], [0.085, 0.13], [0, 0.15]], 48), std({ color: '#14442f', roughness: 0.22, metalness: 0.25, side: T.DoubleSide }))
    l.add(new T.TorusGeometry(0.315, 0.008, 8, 60), brass, [0, 0, 0], [Math.PI / 2, 0, 0]).add(cyl(0.028, 0.04, 0.07), brass, [0, 0.22, 0]).add(cyl(0.006, 0.006, 3, 6), black, [0, 1.75, 0])
    l.add(ball(0.065, 18), new T.MeshBasicMaterial({ color: new T.Color('#fff0cc').multiplyScalar(5) }), [0, 0.04, 0])
    l.build(g, false, false)
    const h = halo('#ffc878', 1.5, 0.5)
    h.position.y = -0.02
    g.add(h)
    g.position.set(x, y, z)
    g.scale.setScalar(s)
    scene.add(g)
    return g
  }
  const lamp = lampAt(0, 2.55, 0, 1.5)
  for (const x of [-2.2, 0, 2.2]) lampAt(x, 2.3, bz + 0.1, 0.62)

  // Staub im Lichtkegel
  const n = 140
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) pos.set([(r() - 0.5) * 4, 0.9 + r() * 2, (r() - 0.5) * 4], i * 3)
  const dg = new T.BufferGeometry()
  dg.setAttribute('position', new T.BufferAttribute(pos, 3))
  const dust = new T.Points(dg, new T.PointsMaterial({ map: glow, color: '#ffdfae', size: 0.022, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }))
  scene.add(dust)

  return {
    /** Fenster zerbrechen oder wieder heil machen, zurück kommt die Mitte der Scheibe */
    smash(i: number, on = true) { const w = windows[i]; w.whole.visible = !on; w.broken.visible = on; return w.at.clone() },
    update(t: number, camY: number) {
      flame.uniforms.t.value = t
      const f = 0.82 + Math.sin(t * 9) * 0.07 + Math.sin(t * 23.7) * 0.06 + Math.sin(t * 5.3) * 0.07
      fire.intensity = 9 * f
      fireHalo.material.opacity = 0.4 * f
      dust.rotation.y = t * 0.02
      dust.position.y = Math.sin(t * 0.2) * 0.08
      // Für den Blick von oben werden Lampe und Balken aus dem Bild gezogen
      const up = T.MathUtils.smoothstep(camY, 1.9, 2.9)
      lamp.position.y = 2.55 + up * 5
      beamGroup.visible = ceiling.visible = camY < H - 0.45
      lamp.rotation.z = Math.sin(t * 0.7) * 0.012
    },
  }
}
const hsla = (h: number, s: number, l: number) => `hsl(${h},${s}%,${l}%)`
