import * as T from 'three'
import { ball, box, cyl, Kit, std, wood } from './kit'

/** Requisiten der Überraschungen: Käfig, Richterpult, Boxring, Koffer. */

const gold = () => std({ color: '#dca73f', metalness: 1, roughness: 0.25 })

export function cage(): T.Group {
  const g = new T.Group(), k = new Kit(), iron = std({ color: '#50545e', metalness: 0.85, roughness: 0.34 }), br = gold(), R = 0.6, H = 1.78
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    k.add(cyl(0.0135, 0.0135, H, 10), iron, [Math.sin(a) * R, H / 2, Math.cos(a) * R])
    // oben zur Kuppel gebogen
    k.add(new T.TorusGeometry(R, 0.0135, 8, 14, Math.PI / 2), iron, [0, H, 0], [0, a, 0], [1, 0.7, 1])
  }
  for (const y of [0.03, 0.82, H]) k.add(new T.TorusGeometry(R, y === 0.03 ? 0.034 : 0.02, 10, 60), y === 0.82 ? iron : br, [0, y, 0], [Math.PI / 2, 0, 0])
  k.add(ball(0.06, 20), br, [0, H + R * 0.7 + 0.02, 0]).add(new T.TorusGeometry(0.07, 0.017, 10, 28), br, [0, H + R * 0.7 + 0.13, 0])
  for (let i = 0; i < 26; i++) k.add(new T.TorusGeometry(0.038, 0.011, 8, 16), iron, [0, H + R * 0.7 + 0.24 + i * 0.062, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], [0.7, 1, 1])
  // Vorhängeschloss
  k.add(box(0.15, 0.13, 0.05, 0.02), br, [0, 0.74, R + 0.03]).add(new T.TorusGeometry(0.045, 0.013, 8, 20, Math.PI), iron, [0, 0.805, R + 0.03]).add(cyl(0.014, 0.014, 0.052, 12), std({ color: '#111' }), [0, 0.745, R + 0.032], [Math.PI / 2, 0, 0])
  k.build(g)
  return g
}

/** Richterpult, Vorderseite nach +z. Der Richter sitzt dahinter. */
export function bench(): T.Group {
  const g = new T.Group(), k = new Kit(), w = std({ map: wood(18, 17, 9), roughness: 0.38 }), w2 = std({ map: wood(20, 25, 14), roughness: 0.4 }), br = gold()
  k.add(box(1.62, 1.16, 0.5, 0.03), w, [0, 0.58, 0]).add(box(1.8, 0.07, 0.64, 0.025), w2, [0, 1.185, 0]).add(box(1.74, 0.1, 0.58, 0.025), w2, [0, 0.05, 0])
  for (const x of [-0.52, 0, 0.52]) k.add(box(0.44, 0.78, 0.03, 0.012), w2, [x, 0.63, 0.25]).add(box(0.35, 0.69, 0.03, 0.012), w, [x, 0.63, 0.262])
  for (const s of [-1, 1]) k.add(cyl(0.045, 0.055, 1.1, 20), w2, [s * 0.79, 0.6, 0.26]).add(ball(0.06, 18), br, [s * 0.79, 1.25, 0.2])
  // Goldene Waage in der Mitte
  k.add(cyl(0.011, 0.014, 0.4, 10), br, [0, 0.64, 0.29]).add(box(0.36, 0.018, 0.018, 0.006), br, [0, 0.82, 0.29]).add(ball(0.024, 14), br, [0, 0.86, 0.29]).add(box(0.16, 0.025, 0.03, 0.008), br, [0, 0.44, 0.29])
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) k.add(cyl(0.004, 0.004, 0.17, 6), br, [s * 0.17 + q * 0.028, 0.74, 0.29], [0, 0, q * 0.33])
    k.add(new T.SphereGeometry(0.066, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), br, [s * 0.17, 0.665, 0.29], [0, 0, 0], [1, 0.5, 0.45])
  }
  // Klopfblock für den Hammer, dicke Akten
  k.add(cyl(0.12, 0.13, 0.035, 30), w, [-0.34, 1.24, 0.02])
  for (let i = 0; i < 4; i++) k.add(box(0.26, 0.04, 0.2, 0.008), std({ color: ['#8d1c28', '#e9dfc6', '#24456b', '#e9dfc6'][i], roughness: 0.8 }), [0.5, 1.24 + i * 0.04, 0], [0, i * 0.25, 0])
  k.build(g)
  return g
}

/** Kleiner Boxring für die Tischplatte */
export function ropes(): T.Group {
  const g = new T.Group(), k = new Kit(), mat = std({ color: '#e9e2d0', roughness: 0.95 }), skirt = std({ color: '#a8211c', roughness: 0.8 }), post = std({ color: '#2b2e36', metalness: 0.6, roughness: 0.4 }), W = 0.8, D = 0.52
  k.add(box(W * 2 + 0.08, 0.05, D * 2 + 0.08, 0.015), skirt, [0, 0.025, 0]).add(box(W * 2, 0.012, D * 2, 0.005), mat, [0, 0.054, 0])
  const pad = [std({ color: '#c8281f', roughness: 0.5 }), std({ color: '#2459a8', roughness: 0.5 })], white = std({ color: '#fffaf0', roughness: 0.5 })
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(cyl(0.02, 0.02, 0.48, 14), post, [x * W, 0.27, z * D]).add(box(0.055, 0.3, 0.055, 0.02), x < 0 ? pad[0] : pad[1], [x * W, 0.33, z * D]).add(ball(0.026, 12), white, [x * W, 0.52, z * D])
  ;[0.21, 0.33, 0.45].forEach((y, i) => {
    const c = [pad[1], white, pad[0]][i]
    for (const z of [-1, 1]) k.add(cyl(0.0085, 0.0085, W * 2, 8), c, [0, y, z * D], [0, 0, Math.PI / 2])
    for (const x of [-1, 1]) k.add(cyl(0.0085, 0.0085, D * 2, 8), c, [x * W, y, 0], [Math.PI / 2, 0, 0])
  })
  k.build(g)
  return g
}

/** Koffer vom Schwarzmarkt: öffnet sich zur Kamera hin. Darin Geldbündel oder eine tickende Bombe. */
export function briefcase() {
  const g = new T.Group(), lid = new T.Group(), money = new T.Group(), bomb = new T.Group(), br = gold()
  const shell = std({ color: '#1f2024', roughness: 0.35 }), felt = std({ color: '#7a1c26', roughness: 0.95 }), W = 0.56, D = 0.36
  const k = new Kit().add(box(W, 0.03, D, 0.012), shell, [0, 0.015, 0]).add(box(W - 0.04, 0.01, D - 0.04, 0.004), felt, [0, 0.033, 0])
  for (const s of [-1, 1]) k.add(box(0.02, 0.1, D, 0.008), shell, [s * (W / 2 - 0.01), 0.05, 0]).add(box(W, 0.1, 0.02, 0.008), shell, [0, 0.05, s * (D / 2 - 0.01)])
  for (const x of [-0.16, 0.16]) k.add(box(0.05, 0.04, 0.012, 0.004), br, [x, 0.07, D / 2 + 0.004])
  k.add(new T.TorusGeometry(0.05, 0.011, 8, 20), shell, [0, 0.055, D / 2 + 0.03], [Math.PI / 2, 0, 0]).build(g)
  new Kit().add(box(W, 0.06, D, 0.014), shell, [0, 0.03, D / 2]).add(box(W - 0.05, 0.006, D - 0.05, 0.003), felt, [0, -0.002, D / 2]).build(lid)
  lid.position.set(0, 0.1, -D / 2)
  const paper = std({ color: '#6fae6a', roughness: 0.85 }), band = std({ color: '#f3ead2', roughness: 0.8 }), m = new Kit()
  for (let i = 0; i < 12; i++) {
    const x = ((i % 4) - 1.5) * 0.125, z = (Math.floor(i / 4) - 1) * 0.1, y = 0.07 + ((i * 7) % 3) * 0.016
    m.add(box(0.112, 0.07, 0.088, 0.006), paper, [x, y, z], [0, (i % 3 - 1) * 0.05, 0]).add(box(0.03, 0.073, 0.091, 0.004), band, [x, y, z], [0, (i % 3 - 1) * 0.05, 0])
  }
  m.build(money)
  const b = new Kit(), iron = std({ color: '#1a1b20', roughness: 0.3, metalness: 0.4 })
  b.add(ball(0.13, 34), iron, [0, 0.13, 0]).add(cyl(0.04, 0.045, 0.045, 20), iron, [0.05, 0.25, 0], [0, 0, -0.4]).add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0.06, 0.27, 0), new T.Vector3(0.1, 0.35, 0.01), new T.Vector3(0.17, 0.35, 0.02), new T.Vector3(0.2, 0.42, 0)]), 24, 0.009, 8), band, [0, 0, 0])
  b.add(ball(0.028, 14), std({ color: '#ffd76a', emissive: '#ff8a1c', emissiveIntensity: 4 }), [0.2, 0.43, 0])
  // Totenkopf
  const bone = std({ color: '#fff6e2', roughness: 0.6 })
  b.add(ball(0.042, 20), bone, [-0.01, 0.15, 0.113], [-0.1, 0, 0], [1, 0.95, 0.45]).add(box(0.044, 0.028, 0.02, 0.006), bone, [-0.01, 0.112, 0.122])
  for (const s of [-1, 1]) b.add(ball(0.011, 10), iron, [-0.01 + s * 0.016, 0.152, 0.131])
  b.build(bomb)
  g.add(lid, money, bomb)
  return { g, lid, money, bomb }
}
