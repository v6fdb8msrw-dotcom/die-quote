import * as T from 'three'
import { chipGeo, chipMat } from './chips'
import { coat, Cover, featherMat, vaneWrap, type Spot } from './plumage'
import { ball, box, canvasTex, cyl, Kit, lathe, leather, rich, rng, speckle, std, wood } from './kit'

/**
 * Die Pechvögel: acht kugelrunde Vögel mit Glubschaugen und Croupier-Fliege.
 * Alles ist prozedural gebaut und animiert: Flügel über zwei Gelenke, Federn mit Nachschwingen,
 * ruckartige Vogel-Kopfbewegungen, Stauchen und Strecken.
 */
/** Kleine Einlagen. Welche zufällig kommen, hängt von der Stimmung ab (REPERTOIRE); die Bühne kann sie auch gezielt auslösen. */
export type Bit = 'puff' | 'scratch' | 'yawn' | 'drum' | 'around' | 'stretch' | 'preen' | 'sip' | 'toast' | 'coin' | 'whisper' | 'giggle' | 'groove' | 'doze' | 'shrug' | 'sneeze' | 'clap' | 'smug' | 'tap'
  | 'head' | 'count' | 'spark' | 'peek' | 'brood' | 'chew' | 'sweat' | 'duck' | 'hide' | 'pray' | 'gasp' | 'point' | 'facepalm' | 'nod' | 'shake' | 'solo' | 'wring' | 'pound' | 'sob'
const LEN: Record<Bit, number> = { puff: 0.9, scratch: 1.5, yawn: 1.5, drum: 1.6, around: 2.6, stretch: 2, preen: 2.4, sip: 3, toast: 2.6, coin: 1.5, whisper: 2.6, giggle: 1.9, groove: 3.6, doze: 4.2, shrug: 1.3, sneeze: 1.5, clap: 1.9, smug: 2.6, tap: 2.2,
  head: 1.9, count: 2.6, spark: 1.5, peek: 2, brood: 2.8, chew: 2.2, sweat: 1.5, duck: 1.8, hide: 2.6, pray: 2.6, gasp: 1.5, point: 1.9, facepalm: 2.2, solo: 3.6, nod: 1.3, shake: 1.5, wring: 1.8, pound: 1.3, sob: 2.4 }
/** Was beim Warten, Grübeln, Bangen usw. von allein passiert. Mehrfach genannt = öfter. */
const REPERTOIRE: Partial<Record<Mood, Bit[]>> = {
  idle: ['puff', 'scratch', 'yawn', 'drum', 'around', 'around', 'stretch', 'preen', 'preen', 'sip', 'sip', 'coin', 'coin', 'groove', 'groove', 'doze', 'sneeze', 'smug', 'tap', 'nod'],
  think: ['head', 'head', 'count', 'count', 'spark', 'peek', 'peek', 'brood', 'drum', 'scratch'],
  nervous: ['chew', 'chew', 'sweat', 'sweat', 'duck', 'hide', 'pray', 'pray', 'around'],
  ready: ['wring', 'wring', 'around'],
  sad: ['facepalm', 'shake', 'sob', 'pound'],
}
const VISITOR: Bit[] = ['solo', 'solo', 'around', 'nod', 'puff']
/** Pause zwischen zwei Einlagen in Sekunden: Minimum und Spielraum */
const PAUSE: Partial<Record<Mood, [number, number]>> = { idle: [1.6, 4.6], think: [1.8, 3.2], nervous: [1.2, 2.6], ready: [1.5, 3], sad: [1.4, 2.4] }
/** Einlagen, für die man beide Flügel frei haben muss */
const BOTH: Bit[] = ['drum', 'stretch', 'shrug', 'clap', 'smug', 'count', 'brood', 'chew', 'hide', 'pray', 'wring', 'pound', 'sob', 'duck', 'point']
/**
 * Wie wer seinen Gegenstand hält (Körperkoordinaten, y oben, z vorn). Der Gegenstand hängt immer am Griffpunkt der Hand und behält seine eigene
 * aufrechte Lage. rod: Richtung des Griffs am Gegenstand, die Finger schließen sich darum. Ohne rod liegt er auf der flachen Hand.
 */
interface Hold { at: [number, number, number]; two?: [number, number, number]; rod?: [number, number, number]; face?: [number, number, number]; turn?: [number, number, number]; right?: boolean; off?: [number, number, number] }
const HOLD: Record<number, Hold> = {}
export type Mood = 'box' | 'idle' | 'think' | 'cheer' | 'sad' | 'ready' | 'wave' | 'nervous' | 'hot'
type V = T.Vector3
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

const woodM = () => rich(wood(21, 22, 6), 1.2, 0.3, 0.62, { clearcoat: 0.35, clearcoatRoughness: 0.3 })
let chairKit: T.Group | null = null
export function chair(): T.Group {
  if (!chairKit) {
    const k = new Kit(), w = woodM(), l = rich(leather('#27523a', 17), 1.8, 0.32, 0.6), br = std({ color: '#c9973f', metalness: 1, roughness: 0.3 })
    k.add(box(0.56, 0.07, 0.52, 0.03), w, [0, 0.46, 0]).add(box(0.5, 0.08, 0.46, 0.04), l, [0, 0.515, 0.01])
    for (const x of [-0.24, 0.24]) {
      k.add(cyl(0.026, 0.02, 0.46, 12), w, [x, 0.23, 0.2]).add(cyl(0.026, 0.02, 0.46, 12), w, [x, 0.23, -0.22], [0.1, 0, 0])
      k.add(cyl(0.024, 0.028, 0.72, 12), w, [x, 0.82, -0.27], [-0.12, 0, 0]).add(ball(0.034, 12), w, [x, 1.19, -0.315])
    }
    k.add(box(0.54, 0.12, 0.04, 0.02), w, [0, 1.1, -0.305], [-0.12, 0, 0]).add(box(0.42, 0.4, 0.05, 0.025), l, [0, 0.82, -0.265], [-0.12, 0, 0])
    for (const x of [-0.18, 0, 0.18]) for (const y of [0.66, 0.98]) k.add(ball(0.009, 8), br, [x, y, -0.236 - (y - 0.82) * 0.12])
    k.add(cyl(0.013, 0.013, 0.46, 8), w, [0, 0.2, 0.2], [0, 0, Math.PI / 2])
    chairKit = new T.Group()
    k.build(chairKit)
  }
  return chairKit.clone()
}


interface Bird { main: string; dark: string; belly: string; beak: string; tip: string; iris: string; lid: string; leg: string; fat: number; tall: number }
/** Reihenfolge = Farbe des Spielers (COLORS und LOOKS in parts.tsx) */
const BIRD: Bird[] = [
  { main: '#c8482f', dark: '#7d2418', belly: '#f0b25a', beak: '#f2b632', tip: '#d98f1c', iris: '#e8a020', lid: '#a83722', leg: '#e9a92f', fat: 1.04, tall: 1 },
  { main: '#2468b0', dark: '#143f78', belly: '#f6c22e', beak: '#34343c', tip: '#1d1d22', iris: '#f2c230', lid: '#1a5090', leg: '#4a4a52', fat: 0.96, tall: 1.03 },
  { main: '#f3b92c', dark: '#cf8a14', belly: '#ffe08a', beak: '#f07a22', tip: '#d8600f', iris: '#3a6fb0', lid: '#d99a1c', leg: '#f07a22', fat: 1.12, tall: 0.93 },
  { main: '#7650b0', dark: '#472c78', belly: '#d9c2ee', beak: '#f0a93a', tip: '#cf8420', iris: '#f7b21e', lid: '#5d3c92', leg: '#e2a03c', fat: 1.1, tall: 0.96 },
  { main: '#13988c', dark: '#0b5a66', belly: '#58d0b4', beak: '#e8d9a8', tip: '#b8a468', iris: '#7a4a1e', lid: '#0d7068', leg: '#8f8a78', fat: 0.94, tall: 1.04 },
  { main: '#f0669a', dark: '#c43a72', belly: '#ffb0cb', beak: '#ffe3d0', tip: '#26222a', iris: '#f5c542', lid: '#d44a80', leg: '#f0669a', fat: 0.86, tall: 1 },
  { main: '#4f8a35', dark: '#2c5420', belly: '#fff0b8', beak: '#f58a1f', tip: '#23201f', iris: '#2f9ac8', lid: '#3c6e28', leg: '#4c7fb0', fat: 1, tall: 1 },
  { main: '#2a2d38', dark: '#15171e', belly: '#fbf7ee', beak: '#f39a2a', tip: '#d2700f', iris: '#5aa0c8', lid: '#1d2029', leg: '#f39a2a', fat: 1.1, tall: 0.97 },
  { main: '#f4efe4', dark: '#d3cab8', belly: '#fffdf8', beak: '#4a4a54', tip: '#26262c', iris: '#e2783a', lid: '#e3d9c6', leg: '#6b6f78', fat: 0.98, tall: 1.02 },
  { main: '#6e4a30', dark: '#3d281a', belly: '#b8946c', beak: '#ecd09a', tip: '#3a2a20', iris: '#d8c23a', lid: '#c57f6c', leg: '#b9a58a', fat: 1.02, tall: 1.02 },
  // Sonderfiguren, nicht wählbar: Bankvogel (Pelikan), Don Krähone (Krähe), Schluckspecht (Barkeeper), Sheriff, Elster Estelle (Croupière)
  { main: '#e9e6df', dark: '#b9b5ab', belly: '#fffdf8', beak: '#f2a03a', tip: '#e0662a', iris: '#3f7fb5', lid: '#d8d2c4', leg: '#f0943a', fat: 1.12, tall: 1 },
  { main: '#25262f', dark: '#101116', belly: '#f3eee2', beak: '#3b3b45', tip: '#17171c', iris: '#d8342a', lid: '#33343f', leg: '#3a3a42', fat: 1.2, tall: 1 },
  { main: '#33323a', dark: '#17171c', belly: '#f5efe0', beak: '#b9a77a', tip: '#7d6c48', iris: '#7a4a1e', lid: '#4a4852', leg: '#8a8272', fat: 1, tall: 1 },
  { main: '#6b4022', dark: '#3c2212', belly: '#c99a62', beak: '#f6b62a', tip: '#e08f12', iris: '#e6a81c', lid: '#d9cfba', leg: '#f0b030', fat: 1.1, tall: 1 },
  { main: '#1c2440', dark: '#0e5a6b', belly: '#fffaf0', beak: '#2c2b33', tip: '#17161a', iris: '#f0b428', lid: '#3f6fa8', leg: '#33323a', fat: 0.98, tall: 1 },
  // wieder wählbar: Strauß, Pelikan, Kiwi, Specht, Möwe, Dodo; zuletzt der Flattermann
  { main: '#2c2730', dark: '#f6f1e6', belly: '#3d3642', beak: '#f0a07a', tip: '#d8775a', iris: '#6a3d1c', lid: '#e79a86', leg: '#e9a58f', fat: 1.2, tall: 1.02 },
  { main: '#f6ece4', dark: '#4d5a66', belly: '#fffdf8', beak: '#f7cf6a', tip: '#e2581f', iris: '#2f8fb8', lid: '#f0c9a0', leg: '#f08a2c', fat: 1.1, tall: 0.98 },
  { main: '#8a5c34', dark: '#553418', belly: '#a87a4c', beak: '#f0dcb4', tip: '#cdb080', iris: '#2c1c10', lid: '#754c29', leg: '#c9a27a', fat: 1.14, tall: 0.86 },
  { main: '#44566e', dark: '#1d1c22', belly: '#fffdf6', beak: '#5c6470', tip: '#2f343c', iris: '#d8342a', lid: '#1d1c22', leg: '#7a7f88', fat: 0.95, tall: 1.03 },
  { main: '#fbfaf6', dark: '#8fa0b2', belly: '#ffffff', beak: '#f7c02c', tip: '#e0442a', iris: '#f2d24a', lid: '#ead9c0', leg: '#f3a33a', fat: 1.02, tall: 0.97 },
  { main: '#8d9a76', dark: '#5d6a4c', belly: '#cfd4b4', beak: '#d8c69a', tip: '#3b3a34', iris: '#f0b428', lid: '#c9b79a', leg: '#e8b23a', fat: 1.3, tall: 0.95 },
  { main: '#4a3d78', dark: '#1d1838', belly: '#6a5aa6', beak: '#f2b632', tip: '#d98f1c', iris: '#b6f03a', lid: '#1d1838', leg: '#b6e23a', fat: 1.06, tall: 1.08 },
  // Besuch: Wachtmeister (Taube), diebische Elster, Wahrsager-Uhu, Richter Marabu
  { main: '#8d9bb0', dark: '#55637c', belly: '#c3cddb', beak: '#4a4d57', tip: '#33353d', iris: '#e8702a', lid: '#74829a', leg: '#d8605a', fat: 1.16, tall: 1 },
  { main: '#1d2230', dark: '#14405a', belly: '#fffdf6', beak: '#2a2b33', tip: '#17181d', iris: '#f0c030', lid: '#14161e', leg: '#2b2c34', fat: 1, tall: 1.02 },
  { main: '#8a5a30', dark: '#4b2c14', belly: '#e6c08a', beak: '#3c3630', tip: '#22201d', iris: '#ff8a1a', lid: '#6d4422', leg: '#c9a070', fat: 1.16, tall: 1 },
  { main: '#3d4654', dark: '#20262f', belly: '#f6f1e6', beak: '#d9b98a', tip: '#a8835a', iris: '#4a3524', lid: '#d98f7e', leg: '#8b8f96', fat: 1.04, tall: 1.06 },
  // Schwarzmarkt-Kuckuck und Pater Storch
  { main: '#75879c', dark: '#3f4c5e', belly: '#e9e4d6', beak: '#e0b040', tip: '#3a3630', iris: '#e8b21c', lid: '#5d6d80', leg: '#e0b040', fat: 1, tall: 1.03 },
  { main: '#fbf8f0', dark: '#1b1b20', belly: '#ffffff', beak: '#e0402c', tip: '#b82a1c', iris: '#3a2a20', lid: '#efe6d6', leg: '#e0402c', fat: 1, tall: 1.08 },
  // Geist des Barons Kondor und der Plapperpapagei
  { main: '#2b2a33', dark: '#141319', belly: '#4a4854', beak: '#e6d3a6', tip: '#c9b07a', iris: '#c0392b', lid: '#c98a7c', leg: '#a89c8c', fat: 1.18, tall: 1.05 },
  { main: '#35a845', dark: '#d8342c', belly: '#ffe04a', beak: '#f4ead2', tip: '#2b2a2e', iris: '#f59a1c', lid: '#23803a', leg: '#6b6a70', fat: 1.06, tall: 0.94 },
  // Spatz Stibitz, der Abstauber
  { main: '#8f5a30', dark: '#4c2d18', belly: '#e3d6be', beak: '#4a4038', tip: '#2b2521', iris: '#5a3518', lid: '#7a6a5c', leg: '#c98f6a', fat: 1.16, tall: 0.9 },
  // wieder wählbar: Schwan, Wiedehopf, Kolibri, Papageitaucher, Schuhschnabel, Eisvogel, Rotkehlchen, Gans, Kasuar
  { main: '#fbfaf5', dark: '#d3d0c6', belly: '#ffffff', beak: '#f0812a', tip: '#1d1c20', iris: '#3f7fb5', lid: '#e8e2d6', leg: '#3a3a40', fat: 1, tall: 0.93 },
  { main: '#e8a262', dark: '#1d1a1c', belly: '#f8dcb4', beak: '#4a4044', tip: '#2a2428', iris: '#5a341c', lid: '#cf8544', leg: '#8a7a70', fat: 0.96, tall: 1.02 },
  { main: '#17a866', dark: '#0b5a4a', belly: '#f1efe2', beak: '#2c2b33', tip: '#17171a', iris: '#6a341c', lid: '#108553', leg: '#3a3a42', fat: 0.86, tall: 0.84 },
  { main: '#25262f', dark: '#101116', belly: '#fffdf6', beak: '#f0602a', tip: '#e04a1c', iris: '#5a3a22', lid: '#8d93a0', leg: '#f0702a', fat: 1.08, tall: 0.92 },
  { main: '#8291a6', dark: '#47566a', belly: '#c2ccd8', beak: '#dcbc8c', tip: '#a27c50', iris: '#ece24a', lid: '#64748a', leg: '#5a6370', fat: 1.08, tall: 1.08 },
  { main: '#1490cc', dark: '#0a4a86', belly: '#f28a34', beak: '#2a2a33', tip: '#17171c', iris: '#4a2c18', lid: '#0d74a6', leg: '#e8502a', fat: 0.98, tall: 0.92 },
  { main: '#80694a', dark: '#4e3d28', belly: '#f7f1e2', beak: '#4a3d32', tip: '#2b2521', iris: '#3a2418', lid: '#c8571c', leg: '#a8705a', fat: 1.16, tall: 0.84 },
  { main: '#b09f8a', dark: '#6d5d4b', belly: '#f1ebde', beak: '#f08030', tip: '#ffe2c4', iris: '#5a3a22', lid: '#93826e', leg: '#f0803a', fat: 1.1, tall: 0.94 },
  { main: '#262530', dark: '#0f0e14', belly: '#3b3846', beak: '#4a4a54', tip: '#2b2b33', iris: '#f0a020', lid: '#2470b4', leg: '#8a8f98', fat: 1.18, tall: 0.9 },
  // Feuerwehr (Wasseramsel)
  { main: '#5a4336', dark: '#33251d', belly: '#fffaf0', beak: '#4b4038', tip: '#2b2521', iris: '#5a3518', lid: '#6d5444', leg: '#a8836a', fat: 1.12, tall: 1 },
  // Doktor Würger (Raubwürger), der Bösewicht
  { main: '#8b8f9c', dark: '#1b1a20', belly: '#c9c4c4', beak: '#26242a', tip: '#0f0e12', iris: '#ff4a2a', lid: '#3a3038', leg: '#3a3a42', fat: 1.12, tall: 1.08 },
]
export const [BANK, DON, WIRT, SHERIFF, CROUPIER] = [10, 11, 12, 13, 14]
const [GOCKEL, ARA, ENTE, EULE, PFAU, FLAMINGO, TUKAN, PINGUIN, KAKADU, GEIER] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const [STRAUSS, PELIKAN, KIWI, SPECHT, MOEWE, DODO, FLATTER] = [15, 16, 17, 18, 19, 20, 21]
export const [POLIZEI, ELSTER, UHU, RICHTER, KUCKUCK, STORCH, KONDOR, PAPAGEI, SPATZ] = [22, 23, 24, 25, 26, 27, 28, 29, 30]
const [SCHWAN, WIEDEHOPF, KOLIBRI, TAUCHER, SCHUH, EISVOGEL, ROTKEHL, GANS, KASUAR] = [31, 32, 33, 34, 35, 36, 37, 38, 39]
/** Langhalsige: Kopf sitzt hoch auf einem S-förmigen Hals */
/** Kommt nach dem Molotow zum Löschen */
export const FEUER = 40
/** Superhelden-Duell */
export const HELD = 21, BOESE = 41
const LONG = [FLAMINGO, STRAUSS, SCHWAN, KASUAR, GANS]

Object.assign(HOLD, {
  [BANK]: { at: [0.33, 0.8, 0.42], rod: [1, 0, 0], face: [0, -1, 0], turn: [0, 0.35, 0] },
  [KUCKUCK]: { at: [0.17, 0.86, 0.5], rod: [1, 0, 0], face: [0, -1, 0] },
  [WIRT]: { at: [0.36, 0.98, 0.4] },
  [UHU]: { at: [0.09, 0.82, 0.49], two: [-0.12, 1.0, 0.5] },
  [STORCH]: { at: [0.1, 0.88, 0.47], two: [-0.1, 0.88, 0.47], off: [-0.1, 0.01, 0], turn: [-0.5, 0, 0] },
  [CROUPIER]: { at: [0.44, 0.86, 0.34], rod: [0, 1, 0], turn: [0.1, 0, -0.1] },
  [POLIZEI]: { at: [0.27, 0.93, 0.46], two: [-0.13, 0.87, 0.48], rod: [0, 1, 0], turn: [0, 0, 1.1] },
  [ELSTER]: { at: [0.17, 0.95, 0.46], two: [-0.27, 1.1, 0.2], rod: [0, 0, 1], face: [0, 1, 0] },
  [RICHTER]: { at: [-0.44, 1.1, 0.3], rod: [0, 1, 0], turn: [0.1, 0, 0.12], right: true },
  [KONDOR]: { at: [0.19, 0.86, 0.5], two: [-0.19, 0.86, 0.5], rod: [0, 1, 0], off: [0, -0.08, 0.02], turn: [-0.16, 0, 0] },
  [PAPAGEI]: { at: [0.26, 0.92, 0.44], rod: [0, 1, 0], turn: [0, 0.2, 0] },
  [FEUER]: { at: [0.03, 0.86, 0.52], two: [-0.03, 0.85, 0.41], rod: [0, 0, 1], face: [0, 1, 0] },
  [SPATZ]: { at: [0.32, 0.92, 0.42], rod: [0, 1, 0], turn: [0.35, 0, -0.25] },
} satisfies Record<number, Hold>)

/** Gefiederte Oberfläche: überlappende Schuppenfedern */
const plumage = (base: string, dark: string, seed: number) => canvasTex(512, 512, (g, w) => {
  const r = rng(seed), b = new T.Color(base), d = new T.Color(dark)
  g.fillStyle = base
  g.fillRect(0, 0, w, w)
  const n = 14, s = w / n
  for (let y = n + 1; y >= -1; y--) for (let x = -1; x <= n; x++) {
    const cx = (x + (y & 1 ? 0.5 : 0)) * s + s / 2, cy = w - y * s * 0.98
    const c = b.clone().lerp(d, 0.04 + r() * 0.13).offsetHSL(0, 0, r() * 0.035)
    const f = g.createRadialGradient(cx, cy - s * 0.3, 1, cx, cy, s * 0.95)
    f.addColorStop(0, '#' + c.getHexString(T.SRGBColorSpace)); f.addColorStop(0.8, '#' + c.getHexString(T.SRGBColorSpace)); f.addColorStop(1, '#' + b.clone().lerp(d, 0.62).getHexString(T.SRGBColorSpace))
    g.fillStyle = f
    g.beginPath(); g.ellipse(cx, cy, s * 0.6, s * 0.85, 0, 0, 7); g.fill()
  }
})
const soft = (p: T.MeshPhysicalMaterialParameters) => new T.MeshPhysicalMaterial({ roughness: 0.78, sheen: 0.32, sheenRoughness: 0.5, ...p })

const once = <X,>(f: () => X) => { let x: X | undefined; return () => (x ??= f()) }
/** Augapfel mit feinen Äderchen zum Rand hin */
const SCLERA = once(() => canvasTex(512, 256, (g, w, h) => {
  const r = rng(8)
  g.fillStyle = '#fdfaf2'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 70; i++) { let x = r() * w, y = r() < 0.5 ? r() * 60 : h - r() * 60; g.strokeStyle = `rgba(190,60,50,${0.08 + r() * 0.16})`; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 22; y += (h / 2 - y) * 0.1; g.lineTo(x, y) } g.stroke() }
}))
/** Iris: Fasern, heller Kranz um die Pupille, dunkler Außenring (grau, Farbe kommt je Vogel dazu) */
const IRIS = once(() => canvasTex(512, 512, (g, w) => {
  const r = rng(4), c = w / 2, a = g.createRadialGradient(c, c, c * 0.4, c, c, c)
  a.addColorStop(0, '#ffffff'); a.addColorStop(0.35, '#d2d2d2'); a.addColorStop(0.72, '#a6a6a6'); a.addColorStop(0.9, '#4a4a4a'); a.addColorStop(1, '#191919')
  g.fillStyle = a; g.fillRect(0, 0, w, w)
  for (let i = 0; i < 520; i++) { const t = r() * 6.3, q = c * (0.42 + r() * 0.14), z = c * (0.68 + r() * 0.26); g.strokeStyle = r() > 0.45 ? `rgba(255,255,255,${r() * 0.42})` : `rgba(0,0,0,${r() * 0.34})`; g.lineWidth = 0.8 + r() * 2; g.beginPath(); g.moveTo(c + Math.cos(t) * q, c + Math.sin(t) * q); g.lineTo(c + Math.cos(t + (r() - 0.5) * 0.09) * z, c + Math.sin(t + (r() - 0.5) * 0.09) * z); g.stroke() }
}))
const flatUv = (g: T.BufferGeometry, r: number) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / r / 2, 0.5 + p.getY(i) / r / 2); return g }
/** Horn: feine Längsrillen, leicht wächserner Glanz */
const HORN = once(() => canvasTex(256, 256, (g, w, h) => {
  const r = rng(14)
  g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 260; i++) { const x = r() * w; g.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.35})` : `rgba(60,40,20,${r() * 0.16})`; g.lineWidth = 0.6 + r() * 2; g.beginPath(); g.moveTo(x, r() * h); g.lineTo(x + (r() - 0.5) * 8, r() * h); g.stroke() }
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(70,45,20,${r() * 0.12})`; g.lineWidth = 1 + r() * 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 8); g.stroke() }
}))
const horn = (color: string) => new T.MeshPhysicalMaterial({ color: new T.Color(color).multiplyScalar(1.1), map: HORN(), bumpMap: HORN(), bumpScale: 0.6, roughness: 0.4, clearcoat: 0.55, clearcoatRoughness: 0.28 })
/** Faltige, nackte Haut für Geier, Strauß, Marabu und Dodo */
const HIDE = once(() => canvasTex(512, 512, (g, w) => { const r = rng(19); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, w); for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * w, l = 10 + r() * 50; g.strokeStyle = r() > 0.4 ? `rgba(90,40,30,${r() * 0.24})` : `rgba(255,255,255,${r() * 0.5})`; g.lineWidth = 0.8 + r() * 2.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 16, x + l, y + (r() - 0.5) * 8); g.stroke() } }))
/** Schuppige Vogelbeine */
const SCALES = once(() => canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x * 16 + (y % 2) * 8 + 8, y * 8 + 4, 7.4, 4.2, 0, 0, 7); g.fill() } }))

/** Schnabelhälfte: läuft entlang +z, oben gewölbt bzw. unten gewölbt, mit Krümmung nach unten */
function beakGeo(o: { w: number; h: number; len: number; bend?: number; blunt?: boolean; upper: boolean; from?: number; to?: number; flare?: number }) {
  const R = 22, A = 24, pos: number[] = [], idx: number[] = [], uvs: number[] = []
  const t0 = o.from ?? 0, t1 = o.to ?? 1
  for (let i = 0; i <= R; i++) {
    const t = t0 + ((t1 - t0) * i) / R
    const r = (o.blunt ? Math.pow(Math.max(0, 1 - Math.pow(t, 5)), 0.5) : Math.pow(1 - t, 0.62)) * (1 + (o.flare ?? 0) * Math.sin(Math.min(1, t * 1.1) * Math.PI))
    for (let j = 0; j <= A; j++) {
      const a = (j / A) * Math.PI * 2
      let y = Math.sin(a) * o.h * r
      y = o.upper ? Math.max(y, -o.h * 0.1 * r) : Math.min(y, o.h * 0.1 * r)
      pos.push(Math.cos(a) * o.w * r, y - (o.bend ?? 0) * t * t, t * o.len)
      uvs.push(j / A, t)
    }
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) {
    const p = i * (A + 1) + j, q = p + A + 1
    idx.push(p, p + 1, q, p + 1, q + 1, q)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** Kehlsack: hängt am ganzen Unterschnabel, hinten am tiefsten, nach vorn schmal auslaufend */
function pouchGeo(w: number, deep: number, len: number, bend: number) {
  const R = 30, A = 24, pos: number[] = [], idx: number[] = []
  for (let i = 0; i <= R; i++) {
    const t = i / R, d = deep * Math.pow(Math.sin(Math.PI * Math.pow(0.06 + t * 0.94, 0.62)), 0.85), q = w * (1 + 0.3 * Math.sin(t * 3)) * Math.sqrt(Math.max(0, 1 - t ** 4))
    for (let j = 0; j <= A; j++) { const a = Math.PI * (1 + j / A); pos.push(Math.cos(a) * q, Math.sin(a) * d * (1 + 0.025 * Math.sin(j * 2.6)) - bend * t * t, t * len) }
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const p = i * (A + 1) + j, q = p + A + 1; idx.push(p, p + 1, q, p + 1, q + 1, q) }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
const plain = std
/** Grobes Gewebe als Relief für Kleidung */
const WEAVE = once(() => { const t = canvasTex(128, 128, (g, w) => { const r = rng(31); g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const k = 95 + r() * 40 + ((x + y) % 2 ? 70 : 0); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x * 4, y * 4, 3.4, 3.4) } }, false); t.repeat.set(9, 5); return t })
/** Stoffbahn wie ein offener Kegel, die nach unten hin Falten wirft */
function folds(top: number, bottom: number, h: number, from: number, sweep: number) {
  const g = new T.CylinderGeometry(top, bottom, h, 150, 10, true, from, sweep), p = g.attributes.position, n = Math.round(sweep * 3.4)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), d = Math.max(0, 0.5 - p.getY(i) / h), deep = Math.min(0.022, Math.max(0, bottom - top) * 0.12) * d * d
    const k = 1 + (Math.sin(a * n) + Math.sin(a * n * 0.53 + 1.7) * 0.6) * deep / Math.hypot(x, z)
    p.setXYZ(i, x * k, p.getY(i), z * k)
  }
  g.computeVertexNormals()
  return g
}
/** Einzelne Feder, Kiel im Ursprung, zeigt nach +y */
const plume = (w: number, l: number) => new T.SphereGeometry(1, 16, 14).scale(w, l / 2, w * 0.28).translate(0, l / 2, 0)

/** Gedämpfte Feder für Nachschwingen */
class Spring {
  x = 0
  private v = 0
  constructor(private k: number, private c: number) {}
  step(goal: number, dt: number) {
    const n = Math.ceil(dt / 0.012)
    for (let i = 0; i < n; i++) { this.v += ((goal - this.x) * this.k - this.v * this.c) * (dt / n); this.x += this.v * (dt / n) }
    return this.x
  }
  kick(a: number) { this.v += a }
}

const UP = 0.3, LOW = 0.3
const COAL = std({ color: '#1b1817', roughness: 0.98, side: T.DoubleSide })
/** Flügel: Oberarm, Unterarm mit Schwungfedern und eine „Hand“ aus vier Fingerfedern */
class Wing {
  private upper = new T.Group()
  private lower = new T.Group()
  get arm() { return this.lower }
  hand = new T.Group()
  pos: V
  goal: V
  private fingers: T.Mesh[] = []
  spread = 0.3
  /** Richtung des Griffs in der Hand; dann schließen sich die Fingerfedern darum. null = offene Hand */
  rod: V | null = null
  /** Wohin die Handfläche beim Greifen zeigt */
  face = v(0, 0, 0)
  /** Handfläche nach vorn aus der Hand heraus, in Körperkoordinaten */
  normal = v(0, 0, 1)
  private grab = 0
  constructor(parent: T.Object3D, private side: number, private shoulder: V, main: T.Material, dark: T.Material, tip: T.Material) {
    const a = new Kit()
    a.add(new T.CapsuleGeometry(0.078, UP - 0.06, 8, 20), main, [0, 0, 0], [0, 0, 0], [1, 1, 0.85])
    a.build(this.upper)
    const b = new Kit()
    b.add(new T.CapsuleGeometry(0.064, LOW - 0.07, 8, 20), main, [0, 0, 0], [0, 0, 0], [1, 1, 0.8])
    for (let i = 0; i < 5; i++) b.add(plume(0.036, 0.15 + i * 0.014), i % 2 ? dark : tip, [side * 0.03, -0.1 + i * 0.048, -0.012], [0, 0, -side * (1.95 - i * 0.11)])
    b.build(this.lower)
    for (let i = 0; i < 4; i++) {
      const f = new T.Mesh(plume(0.034 - Math.abs(i - 1.5) * 0.002, 0.17 - Math.abs(i - 1.3) * 0.018), i % 2 ? dark : main)
      f.castShadow = true
      this.fingers.push(f)
      this.hand.add(f)
    }
    const palm = new T.Mesh(ball(0.056, 20).scale(1, 1, 0.7), main)
    palm.castShadow = true
    this.hand.add(palm)
    parent.add(this.upper, this.lower, this.hand)
    this.pos = v(side * 0.26, 0.86, 0.45)
    this.goal = this.pos.clone()
  }
  has(o: T.Object3D) { return o === this.upper || o === this.lower || o === this.hand }
  /** Deckfedern: Oberarm zeigt nach unten zum Ellbogen, Unterarm zur Hand */
  cover(mat: T.Material, color: () => T.Color, seed: number) {
    for (const [g, R, len, flat, half] of [[this.upper, 0.078, UP, 0.85, (UP - 0.06) / 2 + 0.078], [this.lower, 0.064, LOW, 0.8, (LOW - 0.07) / 2 + 0.064]] as const) {
      const s: Spot[] = []
      for (let row = 0; row < 10; row++) for (let i = 0; i < 9; i++) {
        const y = -half + 0.004 + (row / 9) * (half + len / 2 - 0.03), a = ((i + (row % 2) / 2) / 9) * Math.PI * 2, over = Math.max(0, Math.abs(y) - (half - R)), q = Math.sqrt(Math.max(0.03, 1 - (over / R) ** 2)) * R
        s.push({ p: v(Math.cos(a) * q, y, Math.sin(a) * q * flat), n: v(Math.cos(a) * flat, y > 0 ? 0 : -over / R, Math.sin(a)), dir: v(0, 1, 0), w: 0.056, l: 0.074, tilt: 0.02, color: color() })
      }
      coat(g, s, mat, seed + len * 10 + R * 100)
    }
  }
  step(dt: number, speed: number, raise: number) {
    this.pos.lerp(this.goal, 1 - Math.exp(-dt * speed))
    const d = this.pos.clone().sub(this.shoulder)
    const len = Math.min(d.length(), UP + LOW - 0.005)
    d.normalize()
    const tip = this.shoulder.clone().addScaledVector(d, len)
    const a = (UP * UP - LOW * LOW + len * len) / (2 * len), h = Math.sqrt(Math.max(0, UP * UP - a * a))
    const pole = v(this.side * 0.9, -0.5, -0.2)
    pole.addScaledVector(d, -pole.dot(d)).normalize()
    const elbow = this.shoulder.clone().addScaledVector(d, a).addScaledVector(pole, h)
    const put = (m: T.Object3D, p: V, q: V) => {
      m.position.copy(p).add(q).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(v(0, 1, 0), q.clone().sub(p).normalize())
    }
    put(this.upper, this.shoulder, elbow)
    put(this.lower, elbow, tip)
    this.hand.position.copy(tip)
    const dir = tip.clone().sub(elbow).normalize()
    // Auf dem Tisch liegt die Handfläche flach, in der Luft fächert sie nach vorn
    const z = v(0, 1, 0).lerp(v(0, 0, 1), raise).addScaledVector(dir, -v(0, 1, 0).lerp(v(0, 0, 1), raise).dot(dir)).normalize()
    const x = new T.Vector3().crossVectors(dir, z)
    if (this.rod) {
      // Hand so drehen, dass der Griff quer in der Handfläche liegt
      x.copy(this.rod).addScaledVector(dir, -this.rod.dot(dir))
      if (x.lengthSq() < 0.02) x.crossVectors(dir, z)
      x.normalize(); z.crossVectors(x, dir)
      if (z.dot(this.face) < 0) { x.negate(); z.negate() }
    }
    this.normal.copy(z)
    this.grab += ((this.rod ? 1 : 0) - this.grab) * (1 - Math.exp(-dt * 18))
    this.hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, dir, z))
    this.fingers.forEach((f, i) => { f.rotation.z += (-(i - 1.5) * this.spread * (1 - this.grab) - f.rotation.z) * (1 - Math.exp(-dt * 14)); f.rotation.x = this.grab * 1.95; f.position.set((i - 1.5) * (0.022 + this.grab * 0.006), 0.015 + this.grab * 0.035, 0); f.scale.y = 1 - this.grab * 0.38 })
  }
}

export class Figure {
  root = new T.Group()
  body = new T.Group()
  private neck = new T.Group()
  private head = new T.Group()
  private jaw = new T.Group()
  private crest = new T.Group()
  private dangle = new T.Group()
  private fan: T.Group[] = []
  private legs: T.Group[] = []
  private eyes: { ball: T.Group; pupil: T.Group; up: T.Mesh; low: T.Mesh }[] = []
  private L: Wing
  private R: Wing
  mood: Mood = 'idle'
  flying = 0
  /** 0 bis 1: segelt mit ausgebreiteten Flügeln herein (Auftritte, gesteuert von der Bühne) */
  soar = 0
  gone = false
  /** Zeitpunkt, an dem Federn fliegen sollen; die Bühne streut sie aus */
  shed = 0
  look = v(0, 1, 0)
  private since = 0
  private blink = 2
  private act: { kind: 'throw' | 'buzz'; t: number } | null = null
  private phase = Math.random() * 10
  private hop = new Spring(170, 11)
  private squash = new Spring(260, 13)
  private wobX = new Spring(95, 6)
  private wobZ = new Spring(95, 6)
  private yaw = 0
  private pitch = 0
  private tilt = 0
  private goal = { yaw: 0, pitch: 0, tilt: 0, next: 0 }
  private prev = { yaw: 0, pitch: 0 }
  private fanOpen = 0.12
  private spin = 0
  private hood = 0
  private bit: { kind: Bit; t: number; side: number; hits: number } | null = null
  /** Auswahl passend zur Lage im Spiel, gesetzt von der Bühne; ohne Eintrag gilt das allgemeine Repertoire */
  pool: Partial<Record<Mood, Bit[]>> = {}
  /** Stillhalten fürs Porträt */
  still = false
  private rest = 0.6 + Math.random() * 4
  private last: Bit | null = null
  /** Spielart von Jubel und Trauer, damit nicht alle dasselbe machen */
  private take = 0
  /** Glas vor dem Vogel, gesetzt von der Bühne (Koordinaten der Sitzgruppe) */
  private mug: T.Object3D | null = null
  private mugHome = v(0, 0, 0)
  serve(m: T.Object3D) { this.mug = m; this.mugHome.copy(m.position) }
  private chip: T.Mesh | null = null
  /** Eine Einlage spielen; side = 1 zur linken, -1 zur rechten Seite des Vogels */
  play(kind: Bit, side = Math.random() < 0.5 ? 1 : -1) {
    if (this.gone || this.flying || this.hit || this.armed || this.walking || this.act) return
    // Wer etwas in der Hand hält, macht nur, was mit dem freien Flügel geht
    const h = HOLD[this.kind]
    if (h && this.prop.visible) { side = h.right ? 1 : -1; if (BOTH.includes(kind)) kind = 'nod' }
    this.bit = { kind, t: 0, side, hits: 0 }
    this.last = kind
  }
  get busy() { return !!this.bit || !!this.act || this.flying > 0 || this.hit > 0 }

  constructor(public kind: number) {
    const c = BIRD[kind]
    const map = plumage(c.main, c.dark, 21 + kind)
    map.repeat.set(1.6, 1)
    const main = soft({ map, sheenColor: new T.Color(c.main).offsetHSL(0, 0, 0.2) }), wingM = soft({ color: c.main, map: vaneWrap, sheenColor: new T.Color(c.main).offsetHSL(0, 0, 0.2) })
    const dark = soft({ color: c.dark, map: vaneWrap, sheenColor: new T.Color(c.main) }), belly = soft({ color: c.belly, sheenColor: new T.Color('#ffffff') })
    const beakM = horn(c.beak), tipM = horn(c.tip), leg = std({ color: c.leg, map: SCALES(), bumpMap: SCALES(), bumpScale: 2, roughness: 0.5 })
    const black = std({ color: '#141216', roughness: 0.45 }), white = new T.MeshPhysicalMaterial({ map: SCLERA(), roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.14 }), red = soft({ color: '#e0281f', roughness: 0.5 }), gold = std({ color: '#e2ac3f', metalness: 1, roughness: 0.22 })
    const owl = kind === EULE || kind === UHU, fl = kind === FLAMINGO || kind === SCHWAN || kind === GANS, long = LONG.includes(kind), w = c.fat

    // Beine baumeln vom Stuhl
    for (const s of [-1, 1]) {
      const g = new T.Group(), k = new Kit()
      k.add(ball(0.085, 20), main, [0, 0, 0], [0, 0, 0], [1, 1, 1.15]).add(cyl(0.017, 0.015, 0.3, 12), leg, [0, -0.2, 0.02]).add(ball(0.022, 12), leg, [0, -0.19, 0.02])
      for (let i = -1; i <= 1; i++) k.add(new T.CapsuleGeometry(0.0155, 0.09, 5, 10), leg, [i * 0.036, -0.352, 0.07], [Math.PI / 2, 0, -i * 0.5])
      if (kind === ENTE || kind === PINGUIN || kind === PELIKAN || kind === MOEWE || kind === TAUCHER || fl) k.add(new T.CircleGeometry(0.115, 18, Math.PI / 2 - 0.55, 1.1), std({ color: c.leg, roughness: 0.6, side: T.DoubleSide }), [0, -0.35, 0.008], [Math.PI / 2, 0, 0])
      k.build(g)
      g.position.set(s * 0.13, 0.62, 0.24)
      this.legs.push(g)
      this.body.add(g)
    }

    // Rumpf: ein dickes Ei
    // Beim Wachtmeister ist der Rumpf selbst die blaue Uniform
    const b = new Kit(), uniform = soft({ color: kind === FEUER ? '#243049' : '#2460cc' }), cop = kind === POLIZEI || kind === FEUER
    const profile: [number, number][] = long
      ? [[0, 0], [0.13, 0.01], [0.24, 0.07], [0.29, 0.18], [0.285, 0.29], [0.23, 0.4], [0.15, 0.47], [0.08, 0.51], [0, 0.53]]
      : [[0, 0], [0.15, 0.01], [0.26, 0.07], [0.31, 0.18], [0.312, 0.28], [0.28, 0.38], [0.235, 0.46], [0.2, 0.52], [0.1, 0.56], [0, 0.57]], egg = lathe(profile, 44)
    b.add(egg, cop ? uniform : main, [0, 0.54, 0], [0, 0, 0], [w, 1, 0.94 * w])
    b.add(ball(0.26, 48), cop ? uniform : belly, [0, 0.78, 0.082 * w], [0, 0, 0], [0.94 * w, 0.98, 0.92 * w])
    for (let i = 0; i < 3; i++) b.add(ball(0.0145, 14), gold, [0, 0.69 + i * 0.085, (0.318 - Math.abs(i - 1) * 0.012) * w + (i === 2 ? -0.02 : 0)], [0, 0, 0], [1, 1, 0.6])
    // Schwanzfedern
    if (![PFAU, KIWI, DODO, KASUAR].includes(kind)) for (let i = -2; i <= 2; i++) b.add(plume(0.05, kind === GOCKEL ? 0.42 : kind === ARA || kind === CROUPIER ? 0.46 : 0.24), [dark, main, kind === ARA ? belly : dark][Math.abs(i)], [i * 0.035, 0.68, -0.24 * w], [kind === GOCKEL ? -0.7 + Math.abs(i) * 0.1 : -1.0, 0, -i * 0.22])
    const trunk = new T.Group()
    b.build(trunk)
    this.body.add(trunk)
    const sleeve = cop ? uniform : wingM
    this.L = new Wing(this.body, 1, v(0.262 * w, 0.95, 0), sleeve, dark, kind === ARA ? belly : wingM)
    this.R = new Wing(this.body, -1, v(-0.262 * w, 0.95, 0), sleeve, dark, kind === ARA ? belly : wingM)

    // Kragen und Croupier-Fliege: das gemeinsame Erkennungszeichen
    const tie = new Kit(), ty = kind === FLAMINGO ? 1.02 : long ? 1.115 : 1.035, tz = long && kind !== FLAMINGO ? 0.085 : long ? 0.1 : 0.205 * w
    tie.add(new T.TorusGeometry(long ? 0.092 : 0.205 * w, 0.022, 12, 44), white, [0, ty, 0], [Math.PI / 2, 0, 0], [1, long ? 1 : 0.94, 1.15])
    const tieM = std({ color: kind === GOCKEL ? '#1c6a45' : '#c22a2a', roughness: 0.4 })
    for (const s of [-1, 1]) tie.add(new T.ConeGeometry(0.052, 0.115, 20), tieM, [s * 0.058, ty - 0.012, tz + 0.03], [0, 0, s * Math.PI / 2], [1.15, 1, 0.5])
    tie.add(ball(0.024, 16), tieM, [0, ty - 0.012, tz + 0.036])
    if (kind === GEIER) for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; tie.add(ball(0.062, 14), soft({ color: i % 2 ? '#fff8ea' : '#efe3cc' }), [Math.sin(a) * 0.215, ty + 0.012, Math.cos(a) * 0.2 - 0.02], [0, a, 0], [1, 0.95, 0.8]) }
    const tieG = new T.Group()
    tie.build(tieG)
    this.body.add(tieG)

    // Hals und Kopf
    this.neck.position.set(0, long ? 0.99 : 1.02, 0)
    this.body.add(this.neck)
    const HR = fl ? 0.165 : long ? 0.175 : 0.245
    const skin = kind === RICHTER ? soft({ color: '#e39a86', roughness: 0.6 }) : kind === ELSTER ? std({ color: '#15161c', roughness: 0.98 }) : kind === GEIER ? soft({ color: '#eaa690', roughness: 0.6 }) : kind === STRAUSS ? soft({ color: '#f0b09a', roughness: 0.6 }) : kind === DODO ? soft({ color: '#c3c0ae', roughness: 0.6 }) : kind === SHERIFF || kind === SPECHT ? soft({ color: '#f8f3e6' }) : kind === FLATTER ? soft({ color: '#1d1838', roughness: 0.5 }) : kind === KASUAR ? soft({ color: '#2b86d0', roughness: 0.6 }) : main
    if (long) {
      const curve = new T.CatmullRomCurve3([v(0, -0.06, -0.01), v(0, 0.1, -0.055), v(0, 0.26, -0.05), v(0, 0.4, 0.02), v(0, 0.47, 0.05)])
      const n = new T.Mesh(new T.TubeGeometry(curve, 40, fl ? 0.068 : 0.056, 20), skin)
      n.castShadow = n.receiveShadow = true
      this.neck.add(n)
    }
    this.head.position.set(0, long ? 0.5 : 0.2, long ? 0.05 : 0)
    this.neck.add(this.head)
    const h = new Kit()
    h.add(ball(HR, 44), skin, [0, 0, 0], [0, 0, 0], owl ? [1.16, 0.98, 1] : [1.02, 1.03, 1])
    const E = fl ? 0.078 : kind === STRAUSS ? 0.108 : kind === KIWI ? 0.085 : kind === KASUAR ? 0.09 : owl ? 0.118 : 0.102
    const ex = E * 0.9, ey = fl ? 0.035 : 0.055, ez = HR * 0.74
    if (owl) for (const s of [-1, 1]) {
      h.add(ball(0.15, 32), belly, [s * 0.112, 0.045, 0.15], [0, s * 0.28, 0], [1.04, 1.06, 0.58])
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; h.add(plume(0.02, 0.06), dark, [s * 0.112 + Math.cos(a) * 0.118, 0.045 + Math.sin(a) * 0.12, 0.188 - Math.max(0, s * Math.cos(a)) * 0.05], [0, s * 0.3, a - Math.PI / 2]) }
    }
    if (kind === PINGUIN) for (const s of [-1, 1]) h.add(ball(0.135, 32), belly, [s * 0.088, -0.005, 0.138], [0, s * 0.35, 0], [1, 1.22, 0.72]).add(ball(0.052, 18), soft({ color: '#f7b733' }), [s * 0.205, -0.055, 0.105], [0, s * 0.9, 0], [0.8, 1.35, 0.5])
    if (kind === ARA) for (const s of [-1, 1]) {
      h.add(ball(0.125, 28), std({ color: '#fff8ea', roughness: 0.7 }), [s * 0.118, -0.025, 0.132], [0, s * 0.6, 0], [1, 1.1, 0.62])
      for (let i = 0; i < 3; i++) h.add(new T.CapsuleGeometry(0.0055, 0.06, 4, 8), black, [s * (0.186 + i * 0.005), -0.06 - i * 0.028, 0.164 - i * 0.012], [0, s * 0.9, 1.45])
      h.add(ball(0.12, 24), soft({ color: '#4faf4a' }), [0, 0.165, 0.085], [0, 0, 0], [1.3, 0.62, 0.95])
    }
    if (kind === TUKAN) h.add(ball(0.2, 32), belly, [0, -0.06, 0.084], [0, 0, 0], [0.98, 0.9, 0.86])
    if (kind === ENTE) for (const s of [-1, 1]) h.add(ball(0.045, 18), soft({ color: '#f59a4a' }), [s * 0.178, -0.055, 0.15], [0, s * 0.85, 0], [1, 0.75, 0.35])
    if (kind === GOCKEL) for (const s of [-1, 1]) h.add(ball(0.072, 22), red, [s * 0.185, -0.02, 0.105], [0, s * 0.9, 0], [0.9, 1.15, 0.35])
    if (kind === KAKADU) for (const s of [-1, 1]) h.add(ball(0.06, 20), soft({ color: '#ffb59a' }), [s * 0.19, -0.05, 0.12], [0, s * 0.9, 0], [1, 0.85, 0.35])
    if (kind === GEIER) for (const s of [-1, 1]) h.add(ball(0.06, 20), soft({ color: '#d98571' }), [s * 0.185, -0.06, 0.12], [0, s * 0.9, 0], [1, 1.2, 0.35])
    if (kind === SPECHT) for (const s of [-1, 1]) h.add(ball(0.1, 24), dark, [s * 0.16, -0.07, 0.08], [0, s * 0.8, 0.3 * s], [1.15, 0.5, 0.6]).add(ball(0.05, 18), red, [s * 0.175, -0.125, 0.125], [0, s * 0.85, 0], [1.2, 0.6, 0.35])
    if (kind === MOEWE) for (const s of [-1, 1]) h.add(ball(0.05, 18), soft({ color: '#ffb7a3' }), [s * 0.185, -0.05, 0.135], [0, s * 0.85, 0], [1, 0.7, 0.35])
    if (kind === TAUCHER) for (const s of [-1, 1]) h.add(ball(0.14, 32), belly, [s * 0.094, -0.01, 0.13], [0, s * 0.4, 0], [1, 1.12, 0.74])
    if (kind === ROTKEHL) h.add(ball(0.2, 32), soft({ color: '#ee7422' }), [0, -0.05, 0.075], [0, 0, 0], [1.02, 0.98, 0.9])
    if (kind === EISVOGEL) for (const s of [-1, 1]) h.add(ball(0.062, 20), soft({ color: '#f28a34' }), [s * 0.178, -0.05, 0.125], [0, s * 0.85, 0], [1.25, 0.8, 0.4]).add(ball(0.052, 20), soft({ color: '#fffdf4' }), [s * 0.226, -0.085, 0.02], [0, s * 1.45, 0], [1.35, 0.8, 0.4])
    if (kind === KASUAR) h.add(ball(0.13, 28), soft({ color: '#7cc4ee', roughness: 0.6 }), [0, -0.055, 0.07], [0, 0, 0], [1.05, 0.7, 0.85])
    const skull = new T.Group()
    h.build(skull)
    this.head.add(skull)

    // Augen: groß, dicht beieinander, mit Ober- und Unterlid
    const iris = new T.MeshPhysicalMaterial({ color: new T.Color(c.iris).multiplyScalar(1.25), map: IRIS(), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 }), hole = new T.MeshPhysicalMaterial({ color: '#0b090c', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02 })
    for (const s of [-1, 1]) {
      const e = new T.Group()
      e.position.set(s * ex, ey, ez)
      e.rotation.y = s * 0.14
      const eyeball = new T.Group()
      const wb = new T.Mesh(ball(E, 32), white)
      const pupil = new T.Group()
      const ir = new T.Mesh(flatUv(ball(E * 0.6, 32), E * 0.6).scale(1, 1, 0.34), iris), pu = new T.Mesh(ball(E * 0.36, 24).scale(1, 1, 0.38), hole)
      const gl = new T.Mesh(ball(E * 0.13, 12), new T.MeshBasicMaterial({ color: '#ffffff' }))
      const gl2 = new T.Mesh(ball(E * 0.06, 10), gl.material)
      gl2.position.set(-E * 0.2, -E * 0.2, E * 1.03)
      pupil.add(gl2)
      ir.position.z = E * 0.84; pu.position.z = E * 0.94; gl.position.set(E * 0.18, E * 0.22, E * 0.99)
      pupil.add(ir, pu, gl)
      eyeball.add(pupil)
      const lidM = soft({ color: c.lid, side: T.DoubleSide })
      // Die Lider müssen weiter außen liegen als Pupille und Lichtpunkt, sonst scheinen die beim Zwinkern durch
      const up = new T.Mesh(new T.SphereGeometry(E * 1.185, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM)
      const low = new T.Mesh(new T.SphereGeometry(E * 1.17, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM)
      up.castShadow = wb.castShadow = true
      e.add(wb, eyeball, up, low)
      this.head.add(e)
      this.eyes.push({ ball: eyeball, pupil, up, low })
    }

    // Schnabel
    const by = fl ? -0.04 : -0.055, bz = HR * 0.86
    const spec = [
      { w: 0.062, h: 0.056, len: 0.155, bend: 0.045 }, { w: 0.092, h: 0.115, len: 0.175, bend: 0.17 }, { w: 0.108, h: 0.046, len: 0.205, bend: -0.028, blunt: true, flare: 0.16 }, { w: 0.05, h: 0.05, len: 0.115, bend: 0.085 },
      { w: 0.05, h: 0.045, len: 0.15, bend: 0.03 }, { w: 0.058, h: 0.056, len: 0.215, bend: 0.14 }, { w: 0.088, h: 0.1, len: 0.43, bend: 0.1, flare: 0.1 }, { w: 0.062, h: 0.05, len: 0.18, bend: 0.03 },
      { w: 0.074, h: 0.095, len: 0.135, bend: 0.15 }, { w: 0.062, h: 0.07, len: 0.25, bend: 0.15 },
      { w: 0.085, h: 0.05, len: 0.36, bend: 0.05 }, { w: 0.07, h: 0.075, len: 0.24, bend: 0.06 }, { w: 0.045, h: 0.045, len: 0.3, bend: 0 }, { w: 0.075, h: 0.085, len: 0.24, bend: 0.13 }, { w: 0.05, h: 0.05, len: 0.21, bend: 0.035 },
      { w: 0.085, h: 0.036, len: 0.15, bend: 0.025, blunt: true }, { w: 0.066, h: 0.034, len: 0.47, bend: 0.035, blunt: true, flare: 0.12 }, { w: 0.038, h: 0.038, len: 0.46, bend: 0.3 }, { w: 0.05, h: 0.052, len: 0.34, bend: 0 },
      { w: 0.056, h: 0.06, len: 0.235, bend: 0.065 }, { w: 0.07, h: 0.08, len: 0.2, bend: 0.1, flare: 0.14 }, { w: 0.056, h: 0.055, len: 0.15, bend: 0.05 },
      { w: 0.05, h: 0.05, len: 0.13, bend: 0.05 }, { w: 0.05, h: 0.052, len: 0.22, bend: 0.04 }, { w: 0.052, h: 0.055, len: 0.12, bend: 0.09 }, { w: 0.075, h: 0.085, len: 0.4, bend: 0.06 },
      { w: 0.05, h: 0.048, len: 0.17, bend: 0.06 }, { w: 0.048, h: 0.055, len: 0.5, bend: 0.01 },
      { w: 0.066, h: 0.08, len: 0.3, bend: 0.16 }, { w: 0.08, h: 0.105, len: 0.17, bend: 0.17 },
      { w: 0.064, h: 0.062, len: 0.12, bend: 0.03 },
      { w: 0.055, h: 0.048, len: 0.2, bend: 0.025 }, { w: 0.03, h: 0.032, len: 0.4, bend: 0.15 }, { w: 0.021, h: 0.021, len: 0.42, bend: 0.05 }, { w: 0.062, h: 0.128, len: 0.25, bend: 0.1, flare: 0.06 },
      { w: 0.15, h: 0.125, len: 0.34, bend: 0.07, flare: 0.3, blunt: true }, { w: 0.044, h: 0.05, len: 0.42, bend: 0.01 }, { w: 0.036, h: 0.036, len: 0.115, bend: 0.02 }, { w: 0.064, h: 0.064, len: 0.2, bend: 0.035, blunt: true },
      { w: 0.05, h: 0.052, len: 0.19, bend: 0.05 },
      { w: 0.05, h: 0.048, len: 0.17, bend: 0.03 },
      { w: 0.062, h: 0.07, len: 0.21, bend: 0.13 },
    ][kind]
    const up = new Kit()
    const tipFrom = kind === FLAMINGO ? 0.62 : kind === SCHWAN || kind === GANS ? 0.86 : kind === SCHUH ? 0.9 : kind === TUKAN ? 0.74 : 0.8
    up.add(beakGeo({ ...spec, upper: true, to: tipFrom }), beakM).add(beakGeo({ ...spec, upper: true, from: tipFrom }), tipM)
    if (kind === TUKAN) up.add(beakGeo({ ...spec, w: spec.w * 1.015, h: spec.h * 1.015, upper: true, from: 0.42, to: 0.6 }), std({ color: '#f7d038', roughness: 0.3 })).add(beakGeo({ ...spec, w: spec.w * 1.03, h: spec.h * 1.03, upper: true, to: 0.07 }), black)
    // Papageitaucher: blaugrauer Schnabelgrund, gelbe Ringe
    if (kind === TAUCHER) for (const [a, b, col] of [[0, 0.34, '#4c5f7c'], [0.34, 0.42, '#f7d038'], [0.58, 0.63, '#f7d038']] as const) up.add(beakGeo({ ...spec, w: spec.w * 1.025, h: spec.h * 1.025, upper: true, from: a, to: b }), std({ color: col, roughness: 0.35 }))
    // Pelikan: Haken an der Spitze
    if (kind === PELIKAN) up.add(ball(0.03, 18), tipM, [0, -0.045, spec.len * 0.965], [0.35, 0, 0], [0.8, 1.35, 0.7])
    if (kind === SCHUH) up.add(ball(0.036, 18), tipM, [0, -0.075, spec.len * 0.97], [0.5, 0, 0], [0.9, 1.5, 0.7])
    if (kind === SCHWAN) up.add(ball(0.034, 18), black, [0, 0.05, 0.03], [0, 0, 0], [0.9, 1, 1]).add(beakGeo({ ...spec, w: spec.w * 1.03, h: spec.h * 1.03, upper: true, to: 0.12 }), black)
    for (const s of [-1, 1]) up.add(ball(0.0085, 10), black, [s * spec.w * 0.45, spec.h * 0.72, spec.len * 0.2], [0, 0, 0], [0.7, 0.5, 1.3])
    const upG = new T.Group()
    up.build(upG)
    upG.position.set(0, by, bz)
    this.head.add(upG)
    const lowK = new Kit()
    const ls = { ...spec, w: spec.w * 0.88, h: spec.h * 0.62, len: spec.len * (kind === ARA || kind === EULE ? 0.62 : 0.92), bend: spec.bend * (kind === ARA || kind === EULE ? 0.35 : 0.82) }
    if (kind === BANK) ls.h = 0.13 // Kehlsack
    lowK.add(beakGeo({ ...ls, upper: false, to: tipFrom }), beakM).add(beakGeo({ ...ls, upper: false, from: tipFrom }), tipM)
    if (kind === PELIKAN) lowK.add(pouchGeo(0.072, 0.17, spec.len * 0.9, spec.bend), soft({ color: '#f59a2e', roughness: 0.5, side: T.DoubleSide }))
    if (kind !== WIEDEHOPF && kind !== KOLIBRI) lowK.add(ball(1, 18), std({ color: '#e0566a', roughness: 0.5 }), [0, ls.h * 0.12, ls.len * 0.36], [0, 0, 0], [ls.w * 0.6, 0.012, ls.len * 0.34])
    lowK.build(this.jaw)
    this.jaw.position.set(0, by - 0.004, bz)
    this.head.add(this.jaw)

    // Kopfschmuck, schwingt nach
    const k = new Kit()
    this.crest.position.set(0, HR * 0.86, 0)
    if (kind === GOCKEL) [[0.11, 0.062], [0.045, 0.082], [-0.035, 0.085], [-0.11, 0.066]].forEach(([z, r]) => k.add(ball(r, 22), red, [0, 0.035 + r * 0.35, z], [0, 0, 0], [0.36, 1.25, 0.82]))
    if (kind === ARA) for (let i = 0; i < 4; i++) k.add(plume(0.032, 0.2 - i * 0.018), [dark, belly, main, dark][i], [0, 0.0, 0.03 - i * 0.05], [-0.75 - i * 0.22, 0, 0])
    if (kind === ENTE) for (let i = -1; i <= 1; i++) k.add(new T.TorusGeometry(0.052, 0.0135, 10, 22, 3.6), main, [i * 0.014, 0.055, -0.012 - Math.abs(i) * 0.03], [0, Math.PI / 2 + i * 0.5, -0.4])
    if (owl) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(plume(0.04, 0.2 - i * 0.035), i % 2 ? belly : dark, [s * (0.165 + i * 0.012), -0.04, 0.03 + i * 0.022], [0.1, 0, -s * (0.42 + i * 0.16)])
    if (kind === PFAU) for (let i = -2; i <= 2; i++) {
      const a = i * 0.27
      k.add(cyl(0.0055, 0.0065, 0.2, 8), dark, [Math.sin(a) * 0.1, Math.cos(a) * 0.1, -0.02], [0, 0, -a]).add(ball(0.029, 16), std({ color: '#3158c9', roughness: 0.3 }), [Math.sin(a) * 0.21, Math.cos(a) * 0.21, -0.02]).add(ball(0.014, 10), gold, [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0.006])
    }
    if (kind === FLAMINGO) for (let i = 0; i < 3; i++) k.add(plume(0.025, 0.13 - i * 0.02), dark, [0, -0.005, -0.02 - i * 0.035], [-0.9 - i * 0.3, 0, 0])
    if (kind === TUKAN) for (let i = 0; i < 4; i++) k.add(plume(0.027, 0.15), i % 2 ? dark : main, [(i - 1.5) * 0.028, 0, -0.03], [-0.6, 0, -(i - 1.5) * 0.35])
    if (kind === PINGUIN) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(plume(0.016, 0.17 - i * 0.025), soft({ color: '#ffc93a' }), [s * 0.085, -0.02, 0.1 - i * 0.02], [-0.35 - i * 0.2, 0, -s * (1.0 + i * 0.2)])
    if (kind === KAKADU) for (let i = 0; i < 6; i++) k.add(plume(0.034, 0.27 - Math.abs(i - 2) * 0.024), soft({ color: i % 2 ? '#f5b81f' : '#ffd23e' }), [(i % 2 ? 1 : -1) * 0.012, -0.015, 0.1 - i * 0.04], [0.2 - i * 0.3, 0, (i % 2 ? -1 : 1) * 0.08])
    if (kind === GEIER) for (let i = 0; i < 5; i++) k.add(cyl(0.0028, 0.004, 0.11 + (i % 2) * 0.03, 6), dark, [(i - 2) * 0.03, 0.06, -0.02], [-0.2 + i * 0.06, 0, -(i - 2) * 0.3])
    if (kind === STRAUSS) for (let i = 0; i < 9; i++) k.add(cyl(0.003, 0.0045, 0.13 + (i % 3) * 0.03, 6), dark, [(i - 4) * 0.02, 0.05, -0.02 - (i % 2) * 0.03], [-0.3 + (i % 3) * 0.2, 0, -(i - 4) * 0.2])
    if (kind === KIWI) for (let i = 0; i < 9; i++) k.add(plume(0.02, 0.13 - (i % 2) * 0.03), i % 2 ? dark : main, [(i - 4) * 0.026, -0.02, -0.02 - (i % 3) * 0.02], [-0.5, 0, -(i - 4) * 0.2])
    if (kind === SPECHT) for (let i = 0; i < 8; i++) k.add(plume(0.05, 0.36 - Math.abs(i - 2) * 0.03), red, [0, -0.04, 0.14 - i * 0.045], [0.35 - i * 0.28, 0, (i % 2 ? 1 : -1) * 0.07])
    if (kind === DODO) for (let i = -1; i <= 1; i++) k.add(new T.TorusGeometry(0.06, 0.017, 10, 22, 4), main, [i * 0.03, 0.06, -0.03], [0, Math.PI / 2 + i * 0.6, -0.4])
    if (kind === KOLIBRI) for (let i = 0; i < 5; i++) k.add(plume(0.022, 0.12 - Math.abs(i - 2) * 0.014), i % 2 ? dark : main, [(i - 2) * 0.02, -0.01, -0.03], [-0.95, 0, -(i - 2) * 0.25])
    if (kind === SCHUH) for (let i = 0; i < 5; i++) k.add(plume(0.026, 0.17 - Math.abs(i - 2) * 0.02), i % 2 ? dark : main, [(i - 2) * 0.022, -0.05, -0.12], [-0.75, 0, -(i - 2) * 0.28])
    if (kind === EISVOGEL) for (let i = 0; i < 9; i++) k.add(plume(0.026, 0.16 - (i % 3) * 0.022), i % 2 ? dark : main, [((i % 3) - 1) * 0.045, -0.02, 0.04 - Math.floor(i / 3) * 0.06], [-0.8 - Math.floor(i / 3) * 0.3, 0, -((i % 3) - 1) * 0.3])
    if (kind === KASUAR) { const helm = horn('#b98a5a'); k.add(ball(0.1, 32), helm, [0, 0.05, -0.02], [-0.22, 0, 0], [0.36, 1.35, 1.05]).add(ball(0.06, 24), helm, [0, -0.005, 0.07], [0.3, 0, 0], [0.5, 0.75, 1]) }
    // Wiedehopf: aufgestellte Federhaube mit schwarzen Spitzen
    if (kind === WIEDEHOPF) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      const n = i + (s > 0 ? 0.5 : 0) - 4.25, a = s > 0 ? 0.05 : -0.32, l = 0.33 - Math.abs(n) * 0.018, g = [n * 0.026, -0.02 - Math.abs(n) * 0.004, s > 0 ? 0.05 : -0.02] as [number, number, number], tilt = -n * 0.25, u = v(0, 1, 0).applyEuler(new T.Euler(a, 0, tilt)).multiplyScalar(l * 0.8)
      k.add(plume(0.034, l), main, g, [a, 0, tilt]).add(plume(0.032, l * 0.25), black, [g[0] + u.x, g[1] + u.y, g[2] + u.z], [a, 0, tilt], [1.04, 1.04, 1.2]).add(plume(0.034, l * 0.1), belly, [g[0] + u.x * 0.9, g[1] + u.y * 0.9, g[2] + u.z * 0.9], [a, 0, tilt])
    }
    k.build(this.crest)
    this.head.add(this.crest)
    if (kind === GOCKEL) {
      const d = new Kit()
      for (const s of [-1, 1]) d.add(ball(0.044, 18), red, [s * 0.032, -0.055, 0], [0, 0, s * 0.1], [0.75, 1.5, 0.5])
      d.build(this.dangle)
      this.dangle.position.set(0, by - 0.05, bz + 0.035)
      this.head.add(this.dangle)
    }
    // Kasuar: zwei Kehllappen
    if (kind === KASUAR) {
      const d = new Kit()
      for (const s of [-1, 1]) d.add(ball(0.03, 16), red, [s * 0.026, -0.09, -0.04], [0, 0, s * 0.12], [0.8, 2.1, 0.6])
      d.build(this.dangle)
      this.dangle.position.set(0, by, bz + 0.01)
      this.head.add(this.dangle)
    }
    // Pfauenrad
    if (kind === PFAU) {
      const eyeT = canvasTex(128, 256, (g) => {
        g.fillStyle = '#17806a'; g.fillRect(0, 0, 128, 256)
        for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? '#2fae86' : '#0d5a50'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 256 - i * 2.6); g.lineTo(i % 2 ? 0 : 128, 200 - i * 2.6); g.stroke() }
        for (const [r, col] of [[46, '#c9a13a'], [38, '#1f9a7c'], [28, '#e8b84a'], [21, '#2246b8'], [11, '#0f1c4a']] as const) { g.fillStyle = col; g.beginPath(); g.ellipse(64, 62, r, r * 1.1, 0, 0, 7); g.fill() }
      })
      const m = std({ map: eyeT, roughness: 0.5, side: T.DoubleSide })
      for (let i = 0; i < 13; i++) {
        const g = new T.Group(), s = new T.Shape()
        s.moveTo(0, 0); s.bezierCurveTo(0.04, 0.2, 0.125, 0.5, 0.1, 0.66); s.bezierCurveTo(0.075, 0.79, -0.075, 0.79, -0.1, 0.66); s.bezierCurveTo(-0.125, 0.5, -0.04, 0.2, 0, 0)
        const sg = new T.ShapeGeometry(s, 14)
        const p = sg.attributes.position, u = sg.attributes.uv
        for (let j = 0; j < p.count; j++) { u.setXY(j, p.getX(j) / 0.23 + 0.5, p.getY(j) / 0.78); p.setZ(j, -p.getY(j) * p.getY(j) * 0.16) }
        sg.computeVertexNormals()
        const mesh = new T.Mesh(sg, m)
        mesh.castShadow = true
        g.add(mesh)
        g.position.set(0, 0.8, -0.37 - (i % 2) * 0.016)
        this.fan.push(g)
        this.body.add(g)
      }
    }

    if (kind >= BANK) this.dress(kind, HR, by, bz, gold, black, red)
    this.plume(profile, HR, owl, cop, ![RICHTER, GEIER, STRAUSS, DODO, KASUAR].includes(kind), skin)

    const all = new T.Group()
    all.add(this.body)
    all.scale.setScalar(1.12 * c.tall)
    this.root.add(all)
  }

  private air = { lift: { value: 0 }, time: { value: 0 } }
  private ruffle = new Spring(70, 7)
  /** Gefieder über Rumpf, Kopf und Flügel legen; unter Kleidung, Schnabel und Augen bleibt die Haut frei */
  private plume(profile: [number, number][], HR: number, owl: boolean, cop: boolean, hairy: boolean, skin: T.MeshPhysicalMaterial | T.MeshStandardMaterial) {
    const { kind } = this, c = BIRD[kind], w = c.fat, r = rng(kind * 31 + 7), mat = featherMat(this.air), m = new T.Color(c.main), d = new T.Color(c.dark), y0 = 0.54
    // Rückenfarbe und Zeichnung: Möwen haben graue Flügel, Störche schwarze, Eulen und Spatzen sind gestrichelt
    const back = new T.Color(({ [MOEWE]: '#9fb0c2', [PELIKAN]: '#e2dccd', [STORCH]: '#f4f0e6' } as Record<number, string>)[kind] ?? c.main), wing = new T.Color(({ [MOEWE]: '#93a5b8', [STORCH]: '#24242b', [PELIKAN]: '#d9d3c6', [PINGUIN]: '#22252f' } as Record<number, string>)[kind] ?? c.main)
    const streak = [EULE, UHU, KIWI, SPATZ, SHERIFF].includes(kind) ? 0.3 : [DODO, SPECHT, KUCKUCK, ROTKEHL, GANS].includes(kind) ? 0.16 : 0.05
    const shade = (base: T.Color, dirt = streak) => { const q = base.clone().lerp(d, r() < dirt ? 0.5 + r() * 0.3 : r() * 0.16).offsetHSL((r() - 0.5) * 0.018, 0, (r() - 0.5) * 0.045); return q.multiplyScalar(1.22) }
    // Zeichnung: Rotkehlchen mit oranger Brust, Wellensittich mit gelbem Kopf und Wellen, Wiedehopf mit Zebraflügeln
    const breast = kind === ROTKEHL ? new T.Color('#ee7422') : null
    const wingTone = () => (kind === WIEDEHOPF ? new T.Color(r() < 0.42 ? '#f6efe0' : '#26211f').multiplyScalar(1.1) : kind === KOLIBRI ? shade(r() < 0.3 ? new T.Color('#0f8fa0') : wing) : shade(wing))
    const spots: Spot[] = []
    const at = (y: number) => { for (let i = 1; i < profile.length; i++) if (y <= profile[i][1]) { const [a, b] = [profile[i - 1], profile[i]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / Math.max(1e-6, b[1] - a[1]) } return 0 }
    /** Abstand der Haut von der Körpermitte in Richtung a (0 = vorn) und ob dort der Bauch liegt */
    const hull = (y: number, a: number): [number, boolean] => {
      const R = at(y - y0), sx = Math.sin(a), sz = Math.cos(a), e = R ? 1 / Math.hypot(sx / (R * w), sz / (R * 0.94 * w)) : 0
      const k = 1 - ((y - 0.78) / 0.2548) ** 2
      if (k <= 0 || cop) return [e, false]
      const A = 0.2444 * w * Math.sqrt(k), B = 0.2392 * w * Math.sqrt(k), zc = 0.082 * w, qa = (sx / A) ** 2 + (sz / B) ** 2, qb = (-2 * sz * zc) / (B * B), qc = (zc / B) ** 2 - 1, disc = qb * qb - 4 * qa * qc
      const o = disc > 0 ? (-qb + Math.sqrt(disc)) / (2 * qa) : 0
      return o > e ? [o, true] : [e, false]
    }
    const pt = (y: number, a: number) => { const q = hull(y, a)[0]; return v(Math.sin(a) * q, y, Math.cos(a) * q) }
    if (!cop) {
      const cover = new Cover(), inside = (p: V) => Math.hypot(p.x, p.z) < hull(p.y, Math.atan2(p.x, p.z))[0] + 0.007
      for (const o of this.body.children) if (!this.legs.includes(o as T.Group) && !this.fan.includes(o as T.Group) && o !== this.neck && !this.L.has(o) && !this.R.has(o)) cover.add(this.body, o, inside)
      for (let row = 0, y = 0.575; y < (kind === SCHWAN || kind === KASUAR || kind === GANS ? 1.03 : profile[4][0] < 0.3 ? 0.99 : 1.03); y += 0.0275, row++) {
        const n = Math.round((Math.PI * 2 * Math.max(0.09, hull(y, 1.6)[0])) / 0.037)
        for (let i = 0; i < n; i++) {
          const a = ((i + (row % 2) / 2 + (r() - 0.5) * 0.3) / n) * Math.PI * 2, yy = y + (r() - 0.5) * 0.01, [, front] = hull(yy, a), p = pt(yy, a)
          const up = pt(yy + 0.012, a).sub(pt(yy - 0.012, a)), side = pt(yy, a + 0.03).sub(pt(yy, a - 0.03)), nn = side.cross(up).normalize()
          if (nn.dot(p.clone().setY(0)) < 0) nn.negate()
          const far = yy > (kind < BANK || kind > CROUPIER ? 0.93 : 0.955) ? 0.028 : 0.1
          if (cover.hides(p, nn, far) || cover.hides(p.clone().addScaledVector(up, -0.045 / Math.max(1e-4, up.length())), nn, far)) continue
          const rear = Math.max(0, -Math.cos(a)), size = front ? 0.92 : 1 + rear * 0.22
          spots.push({ p, n: nn, dir: up.negate(), w: 0.06 * size, l: 0.088 * size, color: front ? shade(breast && yy > 0.78 ? breast : new T.Color(c.belly), 0) : shade(m.clone().lerp(back, rear)) })
        }
      }
      coat(this.body, spots, mat, kind)
    }
    // Kopf: Federn laufen vom Schnabel nach hinten
    if (hairy) {
      const big = v(owl ? 1.16 : 1.02, owl ? 0.98 : 1.03, 1).multiplyScalar(HR), cover = new Cover(), hs: Spot[] = [], k = HR / 0.245, tone = new T.Color(kind === FLATTER ? '#2a2350' : kind === ELSTER ? '#191c28' : kind === SHERIFF || kind === SPECHT ? '#f8f3e6' : c.main)
      cover.add(this.head, this.head, (p) => Math.hypot(p.x / big.x, p.y / big.y, p.z / big.z) < 1.03)
      const src = v(0, 0.42, 1).normalize(), ux = v(1, 0, 0), uy = src.clone().cross(ux).normalize()
      for (let row = 0, th = 0.42; th < 3.05; th += 0.1, row++) {
        const n = Math.max(3, Math.round((Math.PI * 2 * Math.sin(th)) / 0.14))
        for (let i = 0; i < n; i++) {
          const a = ((i + (row % 2) / 2 + (r() - 0.5) * 0.3) / n) * Math.PI * 2, ring = ux.clone().multiplyScalar(Math.cos(a)).addScaledVector(uy, Math.sin(a)), u = src.clone().multiplyScalar(Math.cos(th)).addScaledVector(ring, Math.sin(th))
          const p = u.clone().multiply(big), nn = u.clone().divide(big).normalize(), dir = src.clone().multiplyScalar(-Math.sin(th)).addScaledVector(ring, Math.cos(th))
          dir.y -= 0.35 * Math.sin(th)
          if (cover.hides(p, nn, 0.045)) continue
          const s = (0.72 + Math.min(1, th / 1.8) * 0.4) * k
          hs.push({ p, n: nn, dir, w: 0.05 * s, l: 0.07 * s, tilt: 0.06, color: kind === ROTKEHL && p.z > 0.04 && p.y < 0.13 ? shade(breast!, 0) : kind === TAUCHER && Math.abs(p.x) > 0.06 && p.z > -0.02 && p.y < 0.1 ? shade(new T.Color('#f4f1ea'), 0) : shade(tone) })
        }
      }
      coat(this.head, hs, mat, kind + 40)
      // Flamingohals
      if (kind === FLAMINGO || kind === SCHWAN || kind === GANS) {
        const cv = new T.CatmullRomCurve3([v(0, -0.06, -0.01), v(0, 0.1, -0.055), v(0, 0.26, -0.05), v(0, 0.4, 0.02), v(0, 0.47, 0.05)]), ns: Spot[] = []
        for (let row = 0; row < 24; row++) for (let i = 0; i < 9; i++) {
          const t = 0.04 + (row / 24) * 0.9, a = ((i + (row % 2) / 2) / 9) * Math.PI * 2, o = cv.getPointAt(t), tg = cv.getTangentAt(t), sx = v(1, 0, 0), sz = sx.clone().cross(tg).normalize(), nn = sx.multiplyScalar(Math.cos(a)).addScaledVector(sz, Math.sin(a))
          ns.push({ p: o.addScaledVector(nn, 0.067), n: nn, dir: tg.negate(), w: 0.054, l: 0.066, color: shade(m) })
        }
        coat(this.neck, ns, mat, 77)
      }
    } else if (skin instanceof T.MeshStandardMaterial) { skin.map = HIDE(); skin.bumpMap = HIDE(); skin.bumpScale = 1.4; skin.needsUpdate = true }
    // Schenkel
    for (const g of this.legs) {
      const s: Spot[] = []
      for (let row = 0; row < 7; row++) { const th = 0.25 + row * 0.38, n = Math.max(4, Math.round(Math.sin(th) * 14)); for (let i = 0; i < n; i++) { const a = ((i + (row % 2) / 2) / n) * Math.PI * 2, u = v(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)); s.push({ p: u.clone().multiply(v(0.085, 0.085, 0.098)), n: u, dir: v(0, -1, 0.05), w: 0.046, l: 0.06, tilt: 0.06, color: shade(cop ? new T.Color(c.main) : m) }) } }
      coat(g, s, mat, kind + 60)
    }
    // Flügel: Deckfedern auf Ober- und Unterarm
    if (!cop) for (const x of [this.L, this.R]) x.cover(mat, wingTone, kind)
  }
  /** Kleidung der Sonderfiguren und einiger Spielfiguren */
  private dress(kind: number, HR: number, by: number, bz: number, gold: T.Material, black: T.Material, red: T.Material) {
    const hat = new Kit(), face = new Kit(), chest = new Kit(), hold = new Kit()
    // Stoffe bekommen ein Gewebe, Mäntel und Roben echte Falten
    const std = (o: T.MeshStandardMaterialParameters) => plain((o.roughness ?? 0) >= 0.5 && !o.metalness && !o.emissive && !o.map ? { ...o, bumpMap: WEAVE(), bumpScale: 0.9 } : o)
    const band = std({ color: '#a3271f', roughness: 0.6 }), felt = std({ color: '#17171c', roughness: 0.85 })
    if (kind === BANK) {
      hat.add(lathe([[0, 0], [0.21, 0], [0.222, 0.012], [0.205, 0.022], [0.128, 0.024], [0.122, 0.12], [0.14, 0.27], [0.136, 0.28], [0, 0.28]], 40), felt, [0, 0.005, -0.02], [-0.08, 0, 0.06])
      hat.add(cyl(0.129, 0.13, 0.045, 40), band, [0, 0.052, -0.02], [-0.08, 0, 0.06])
      face.add(new T.TorusGeometry(0.107, 0.009, 10, 40), gold, [-0.092, 0.055, HR * 0.74 + 0.075], [0, -0.14, 0]).add(cyl(0.004, 0.004, 0.3, 6), gold, [-0.21, -0.09, 0.2], [0.1, 0, -0.1])
      // Geldkoffer
      const bag = std({ color: '#6b3d1c', roughness: 0.45 })
      hold.add(box(0.36, 0.24, 0.1, 0.025), bag, [0, -0.185, 0]).add(box(0.13, 0.02, 0.022, 0.008), black, [0, 0, 0])
      for (const x of [-0.06, 0.06]) hold.add(box(0.016, 0.075, 0.018, 0.005), gold, [x, -0.035, 0])
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) hold.add(box(0.05, 0.045, 0.108, 0.012), gold, [x * 0.158, -0.185 + y * 0.1, 0])
      for (const x of [-0.1, 0.1]) hold.add(box(0.035, 0.05, 0.11, 0.008), gold, [x, -0.1, 0])
      hold.add(cyl(0.05, 0.05, 0.012, 28), gold, [0, -0.2, 0.053], [Math.PI / 2, 0, 0])
    }
    if (kind === DON) {
      hat.add(lathe([[0, 0.02], [0.2, 0.005], [0.265, 0.022], [0.268, 0.032], [0.2, 0.022], [0.15, 0.035], [0.142, 0.13], [0.118, 0.175], [0.05, 0.155], [0, 0.145]], 44), felt, [0, -0.01, -0.015], [0.1, 0, -0.07], [1, 1, 1.08])
      hat.add(cyl(0.149, 0.153, 0.042, 40), band, [0, 0.055, -0.012], [0.1, 0, -0.07], [1, 1, 1.08])
      // Zigarre im Schnabelwinkel, Goldkette, Revers mit Einstecktuch
      face.add(cyl(0.017, 0.019, 0.17, 14), std({ color: '#6a4022', roughness: 0.8 }), [-0.1, by - 0.04, bz + 0.16], [Math.PI / 2 - 0.15, 0, 0.35]).add(ball(0.0185, 12), std({ color: '#ff6a1f', emissive: '#ff4a10', emissiveIntensity: 2.4 }), [-0.129, by - 0.028, bz + 0.245])
      for (let i = 0; i < 15; i++) { const a = -1.15 + (i / 14) * 2.3; chest.add(ball(0.013, 10), gold, [Math.sin(a) * 0.2, 1.0 - Math.cos(a) * 0.13, 0.235 + Math.cos(a) * 0.1]) }
      for (const s of [-1, 1]) chest.add(box(0.1, 0.33, 0.02, 0.01), felt, [s * 0.165, 0.83, 0.3], [-0.06, s * 0.5, s * -0.32])
      chest.add(box(0.06, 0.045, 0.02, 0.006), red, [0.215, 0.86, 0.315], [0, 0.6, 0.3])
      // Mantel über den Schultern mit Pelzkragen, Narbe, Goldzahn, Siegelringe
      const coat = std({ color: '#1a1a20', roughness: 0.9, side: T.DoubleSide }), lining = std({ color: '#7d1620', roughness: 0.6, side: T.DoubleSide })
      const cape = (r: number) => new T.CylinderGeometry(0.25 + r, 0.47 + r, 0.78, 40, 1, true, Math.PI * 0.42, Math.PI * 1.16)
      chest.add(cape(0), lining, [0, 0.67, 0]).add(cape(0.014), coat, [0, 0.67, 0])
      const fur = [soft({ color: '#6d6258' }), soft({ color: '#4a423c' })]
      for (let i = 0; i < 22; i++) { const a = Math.PI * 0.3 + (i / 21) * Math.PI * 1.4; chest.add(ball(0.072, 12), fur[i % 2], [Math.sin(a) * 0.29, 1.05 - Math.max(0, Math.cos(a)) * 0.1, Math.cos(a) * 0.27], [a, i, 0], [1, 0.85, 1]) }
      face.add(new T.CapsuleGeometry(0.0065, 0.15, 4, 8), std({ color: '#c97f76', roughness: 0.6 }), [0.168, 0.085, HR * 0.72], [0.1, 0.7, 0.25])
      face.add(box(0.022, 0.03, 0.012, 0.004), gold, [0.035, by - 0.035, bz + 0.12])
    }
    if (kind === SHERIFF) {
      const suede = std({ color: '#a87640', roughness: 0.95 }), vest = std({ color: '#3d2a1c', roughness: 0.9, side: T.DoubleSide }), hair = soft({ color: '#8d867a' })
      // Cowboyhut mit hochgebogener Krempe
      const rim = new T.RingGeometry(0.1, 0.33, 48, 6), q = rim.attributes.position as T.BufferAttribute
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setXYZ(i, x * 0.95, Math.pow(Math.abs(x) / 0.33, 2.4) * 0.14, y * 1.08) }
      rim.computeVertexNormals()
      const two = std({ color: '#a87640', roughness: 0.95, side: T.DoubleSide })
      hat.add(rim, two, [0, 0.01, 0], [0.08, 0, 0.04])
      hat.add(lathe([[0.155, 0], [0.152, 0.1], [0.135, 0.17], [0.09, 0.195], [0.04, 0.175], [0, 0.17]], 40), suede, [0, 0.005, 0], [0.08, 0, 0.04], [0.92, 1, 1.12])
      hat.add(cyl(0.158, 0.16, 0.034, 40), band, [0, 0.028, 0], [0.08, 0, 0.04], [0.92, 1, 1.12])
      // Schnauzer, Halstuch, Weste, Stern
      for (const s of [-1, 1]) face.add(ball(0.05, 16), hair, [s * 0.06, by - 0.045, bz + 0.06], [0, 0, s * -0.55], [1.5, 0.55, 0.6]).add(ball(0.034, 14), hair, [s * 0.125, by - 0.095, bz + 0.035], [0, 0, s * -1.15], [1.5, 0.5, 0.6])
      for (const s of [-1, 1]) chest.add(plume(0.028, 0.13), hair, [s * 0.04, 1.36, 0.2], [0, 0, s * 4.4])
      chest.add(folds(0.245, 0.365, 0.46, Math.PI * 0.16, Math.PI * 1.68), vest, [0, 0.82, 0])
      chest.add(new T.ConeGeometry(0.15, 0.2, 3), band, [0, 0.95, 0.25], [Math.PI - 0.35, 0, 0], [1.1, 1, 0.35])
      const sh = new T.Shape()
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.034 : 0.075; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
      const badge = new T.ExtrudeGeometry(sh, { depth: 0.012, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 })
      chest.add(badge, gold, [0.2, 0.84, 0.3], [-0.2, 0.55, 0])
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; chest.add(ball(0.012, 10), gold, [0.2 + Math.cos(a) * 0.076, 0.84 + Math.sin(a) * 0.076, 0.31 - Math.cos(a) * 0.04]) }
      // Patronengurt
      for (let i = 0; i < 13; i++) { const a = -1.2 + (i / 12) * 2.4; chest.add(cyl(0.012, 0.012, 0.055, 8), gold, [Math.sin(a) * 0.375, 0.64, Math.cos(a) * 0.36]) }
    }
    if (kind === STRAUSS) {
      // Lange Wimpern, weiße Puschel an Schultern und Schwanz
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) face.add(new T.CapsuleGeometry(0.0055, 0.055, 4, 8), black, [s * (0.05 + i * 0.042), 0.155 + Math.sin(i * 0.9 + 0.5) * 0.012, 0.21 - i * 0.012], [0.6, 0, -s * (i * 0.32 - 0.1)])
      const puff = soft({ color: '#fbf6ea' })
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) chest.add(ball(0.075, 14), puff, [s * (0.27 + (i % 2) * 0.04), 0.86 - i * 0.055, 0.12 - i * 0.07], [i, i * 2, 0], [1, 0.85, 1])
      for (let i = 0; i < 9; i++) chest.add(ball(0.09, 14), puff, [(i % 3 - 1) * 0.1, 0.7 + Math.floor(i / 3) * 0.08, -0.35], [i, 0, 0])
    }
    if (kind === PELIKAN) {
      // Struppiger Schopf im Nacken und gelbe Haut um die Augen
      const tuft = soft({ color: '#f4e3b4' })
      for (let i = 0; i < 9; i++) hat.add(plume(0.02, 0.2 - (i % 3) * 0.03), tuft, [(i - 4) * 0.022, 0.0 - Math.abs(i - 4) * 0.008, -0.06 - (i % 3) * 0.03], [-1.0 - (i % 3) * 0.3, 0, -(i - 4) * 0.16])
    }
    if (kind === KIWI) {
      // Fliegerbrille und Schal, obwohl er gar nicht fliegen kann
      const strap = std({ color: '#5a2f1a', roughness: 0.7 }), glass = std({ color: '#9fd8ee', roughness: 0.05, transparent: true, opacity: 0.35 })
      hat.add(cyl(0.232, 0.238, 0.045, 40), strap, [0, -0.085, -0.004], [-0.16, 0, 0])
      for (const s of [-1, 1]) hat.add(new T.TorusGeometry(0.066, 0.017, 12, 32), gold, [s * 0.078, -0.045, 0.232], [-0.35, s * 0.25, 0]).add(ball(0.062, 22), glass, [s * 0.078, -0.045, 0.23], [-0.35, s * 0.25, 0], [1, 1, 0.35])
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; chest.add(ball(0.062, 12), red, [Math.sin(a) * 0.22, 1.03, Math.cos(a) * 0.215], [0, a, 0], [1.1, 0.8, 0.8]) }
      chest.add(box(0.1, 0.34, 0.03, 0.014), red, [0.17, 0.87, 0.26], [-0.3, 0.45, 0.18])
      // Zotteliges Fell
      for (let i = 0; i < 46; i++) { const a = 0.9 + (i / 46) * 4.5 + (i % 2) * 0.08, y = 0.62 + (i % 5) * 0.075; chest.add(plume(0.022, 0.13), i % 3 ? std({ color: '#7a4f2b', roughness: 1 }) : std({ color: '#5c3a1d', roughness: 1 }), [Math.sin(a) * 0.335, y + 0.08, Math.cos(a) * 0.31], [Math.PI - 0.25 * Math.cos(a), 0, 0.25 * Math.sin(a)]) }
    }
    if (kind === MOEWE) {
      // Matrosenmütze, geklaute Pommes im Schnabel
      const cloth = std({ color: '#fffdf6', roughness: 0.9 }), navy = std({ color: '#1f3d7a', roughness: 0.7 }), fry = std({ color: '#f3c24a', roughness: 0.6 })
      hat.add(lathe([[0, 0.09], [0.1, 0.085], [0.155, 0.05], [0.17, 0], [0.19, 0], [0.2, 0.075], [0.188, 0.078], [0.165, 0.02]], 40), cloth, [0.02, 0.01, -0.02], [-0.12, 0, -0.16])
      hat.add(cyl(0.2, 0.196, 0.02, 40), navy, [0.02, 0.045, -0.02], [-0.12, 0, -0.16])
      face.add(box(0.28, 0.026, 0.026, 0.004), fry, [0.02, by - 0.028, bz + 0.135], [0, 0.12, 0.06]).add(box(0.2, 0.026, 0.026, 0.004), fry, [0.05, by - 0.02, bz + 0.1], [0, -0.3, -0.16])
      for (const s of [-1, 1]) chest.add(new T.ConeGeometry(0.1, 0.19, 3), navy, [s * 0.1, 0.96, 0.24], [Math.PI - 0.35, s * 0.35, s * 0.2], [1, 1, 0.25])
    }
    if (kind === DODO) {
      // Ringelschwanz und ein viel zu kleiner Partyhut
      const curl = soft({ color: '#f0eedc' })
      for (let i = -1; i <= 1; i++) chest.add(new T.TorusGeometry(0.075, 0.026, 10, 24, 4.2), curl, [i * 0.07, 0.84, -0.4], [0, Math.PI / 2 + i * 0.4, 1.2])
      const paper = std({ color: '#e2483a', roughness: 0.6 }), dot = std({ color: '#ffe07a', roughness: 0.6 })
      hat.add(new T.ConeGeometry(0.075, 0.2, 28), paper, [0.1, 0.07, 0.04], [0.12, 0, -0.38]).add(ball(0.026, 14), dot, [0.14, 0.17, 0.052]).add(new T.TorusGeometry(0.074, 0.01, 8, 28), dot, [0.063, -0.022, 0.028], [Math.PI / 2 + 0.12, 0.38, 0])
    }
    if (kind === FLATTER) {
      // Eigener Superheld: Maske mit Federohren, giftgrüner Umhang, Blitz auf der Brust
      const suit = std({ color: '#1d1838', roughness: 0.45, side: T.DoubleSide }), lime = std({ color: '#b6e23a', roughness: 0.5, side: T.DoubleSide })
      for (const s of [-1, 1]) {
        hat.add(new T.ConeGeometry(0.06, 0.27, 20), suit, [s * 0.14, 0.05, 0], [0, 0, -s * 0.2], [1, 1, 0.5])
        face.add(new T.TorusGeometry(0.11, 0.02, 10, 34), lime, [s * 0.1, 0.055, HR * 0.74 + 0.045], [0, s * 0.18, 0], [1.02, 1.05, 1])
      }
      chest.add(folds(0.24, 0.52, 0.86, Math.PI * 0.45, Math.PI * 1.1), suit, [0, 0.64, -0.01]).add(folds(0.23, 0.505, 0.86, Math.PI * 0.45, Math.PI * 1.1), lime, [0, 0.64, -0.005])
      const sh = new T.Shape(); [[0.03, 0.11], [-0.06, -0.01], [-0.005, -0.01], [-0.03, -0.11], [0.06, 0.02], [0.008, 0.02]].forEach(([x, y], i) => sh[i ? 'lineTo' : 'moveTo'](x, y))
      chest.add(new T.CircleGeometry(0.1, 36), lime, [0, 0.83, 0.366], [-0.12, 0, 0], [1.15, 1, 1]).add(new T.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), suit, [0, 0.83, 0.368], [-0.12, 0, 0], [0.75, 0.75, 1])
      chest.add(new T.TorusGeometry(0.335, 0.026, 10, 48), lime, [0, 0.68, 0.01], [Math.PI / 2, 0, 0])
    }
    if (kind === WIRT) {
      // Tablett mit Schnapsgläsern auf der Hand
      const silver = std({ color: '#c9ccd2', metalness: 1, roughness: 0.2 }), booze = std({ color: '#e0901c', emissive: '#b05c08', emissiveIntensity: 0.7, roughness: 0.1 })
      hold.add(cyl(0.2, 0.18, 0.014, 40), silver, [0, 0.007, 0]).add(new T.TorusGeometry(0.198, 0.008, 8, 44), silver, [0, 0.016, 0], [Math.PI / 2, 0, 0])
      for (const [x, z] of [[-0.09, 0.05], [0.09, 0.05], [0, -0.09]]) hold.add(cyl(0.03, 0.023, 0.08, 18), booze, [x, 0.055, z])
      hold.add(cyl(0.03, 0.034, 0.12, 18), std({ color: '#2f5a2a', roughness: 0.12 }), [0, 0.075, 0.02]).add(cyl(0.012, 0.024, 0.07, 14), std({ color: '#2f5a2a', roughness: 0.12 }), [0, 0.165, 0.02]).add(cyl(0.014, 0.014, 0.02, 12), gold, [0, 0.205, 0.02]).add(cyl(0.0345, 0.0348, 0.05, 18), std({ color: '#f1e3bd', roughness: 0.7 }), [0, 0.075, 0.02])
      // Ärmelhalter und Nickelbrille
      for (const s of [-1, 1]) face.add(new T.TorusGeometry(0.1, 0.006, 8, 36), gold, [s * 0.092, 0.05, HR * 0.74 + 0.082], [0, s * 0.14, 0])
      // Rote Spechthaube, Schnauzbart, Schürze, Geschirrtuch
      for (let i = 0; i < 6; i++) hat.add(plume(0.045, 0.24 - i * 0.02), red, [0, -0.02, 0.1 - i * 0.045], [0.35 - i * 0.36, 0, 0])
      const hair = soft({ color: '#b8551e' })
      for (const s of [-1, 1]) face.add(ball(0.05, 16), hair, [s * 0.052, by - 0.035, bz + 0.07], [0, 0, s * -0.3], [1.25, 0.55, 0.6]).add(new T.TorusGeometry(0.03, 0.013, 8, 18, 4), hair, [s * 0.128, by - 0.02, bz + 0.055], [0, 0, s > 0 ? -2.6 : 1.74])
      const cloth = std({ color: '#f2ead8', roughness: 0.95 }), green = std({ color: '#1f5a3c', roughness: 0.85 })
      chest.add(ball(0.275, 36), green, [0, 0.71, 0.095], [0, 0, 0], [0.98, 0.72, 0.95])
      // Geschirrtuch: liegt über dem rechten Unterarm und fällt an beiden Seiten herunter
      const towel = new Kit().add(new T.CylinderGeometry(0.086, 0.086, 0.17, 24, 1, true, Math.PI / 2, Math.PI), cloth)
      for (const s of [-1, 1]) towel.add(box(0.012, 0.17, s > 0 ? 0.2 : 0.15, 0.005), cloth, [s * 0.082, 0, s > 0 ? 0.1 : 0.075]).add(box(0.0135, 0.018, s > 0 ? 0.2 : 0.15, 0.003), band, [s * 0.082, 0.055, s > 0 ? 0.1 : 0.075])
      const drape = new T.Group(); drape.position.y = 0.02; towel.build(drape); this.R.arm.add(drape); this.towel = drape
    }
    if (kind === CROUPIER) {
      // Grüner Blendschirm, rote Weste mit Goldknöpfen, Perlenohrringe und ein Chipschieber
      const glass = std({ color: '#1fa05a', roughness: 0.12, transparent: true, opacity: 0.82, side: T.DoubleSide }), vest = std({ color: '#9c1f24', roughness: 0.7, side: T.DoubleSide }), pearl = std({ color: '#fffaf2', roughness: 0.15 }), w = woodM()
      face.add(new T.TorusGeometry(HR * 1.0, 0.02, 10, 48), black, [0, 0.168, -0.01], [Math.PI / 2 - 0.1, 0, 0], [0.84, 0.84, 1.5])
      const rim = new T.RingGeometry(HR * 0.8, HR * 1.62, 40, 4, Math.PI * 1.08, Math.PI * 0.84)
      face.add(rim, glass, [0, 0.18, 0.0], [-Math.PI / 2 - 0.06, 0, 0])
      for (const s of [-1, 1]) face.add(ball(0.021, 16), pearl, [s * (HR + 0.004), -0.085, 0.03]).add(ball(0.0065, 8), gold, [s * (HR + 0.002), -0.06, 0.03])
      chest.add(folds(0.235, 0.345, 0.44, Math.PI * 0.14, Math.PI * 1.72), vest, [0, 0.81, 0])
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) chest.add(ball(0.014, 12), gold, [s * 0.135, 0.71 + i * 0.09, 0.305 - i * 0.022])
      hold.add(cyl(0.011, 0.013, 0.78, 12), w, [0, 0.1, 0]).add(box(0.2, 0.05, 0.016, 0.005), w, [0, 0.5, 0]).add(cyl(0.017, 0.017, 0.03, 14), gold, [0, 0.46, 0]).add(ball(0.019, 14), gold, [0, -0.29, 0])
      for (let i = 0; i < 4; i++) hat.add(plume(0.026, 0.17 - i * 0.02), i % 2 ? std({ color: '#2f86c0', roughness: 0.35 }) : std({ color: '#171b2c', roughness: 0.6 }), [0, 0.0, -0.03 - i * 0.035], [-0.75 - i * 0.25, 0, 0])
    }
    if (kind === POLIZEI) {
      // Schirmmütze mit Stern, Uniform mit Schulterklappen, dicker Schnauzer, Schlagstock
      const navy = std({ color: '#1d4fb4', roughness: 0.7 }), shiny = std({ color: '#101218', roughness: 0.15, side: T.DoubleSide }), coat = std({ color: '#2460cc', roughness: 0.8, side: T.DoubleSide }), hair = soft({ color: '#4d3a2a' })
      hat.add(lathe([[0, -0.01], [0.195, -0.01], [0.2, 0.05], [0.27, 0.08], [0.275, 0.105], [0.2, 0.135], [0, 0.14]], 44), navy, [0, 0, -0.01], [0.1, 0, -0.05]).add(cyl(0.201, 0.2, 0.034, 44), shiny, [0, 0.012, -0.008], [0.1, 0, -0.05])
      hat.add(new T.RingGeometry(0.15, 0.31, 36, 3, Math.PI * 1.23, Math.PI * 0.54), shiny, [0, -0.0, 0], [-Math.PI / 2 + 0.2, 0, 0], [0.95, 0.95, 1])
      const star = new T.Shape()
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, q = i % 2 ? 0.03 : 0.055; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) }
      const badge = new T.ExtrudeGeometry(star, { depth: 0.01, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 })
      hat.add(badge, gold, [0, 0.075, 0.268], [0.12, 0, 0], 1.15)
      for (const s of [-1, 1]) face.add(ball(0.055, 16), hair, [s * 0.055, by - 0.045, bz + 0.05], [0, 0, s * -0.35], [1.5, 0.62, 0.65])
      chest.add(folds(0.25, 0.378, 0.5, Math.PI * 0.07, Math.PI * 1.86), coat, [0, 0.8, 0]).add(ball(0.268, 40), coat, [0, 0.79, 0.105], [0, 0, 0], [1.08, 0.98, 1.05])
      for (const s of [-1, 1]) { chest.add(box(0.13, 0.025, 0.09, 0.01), gold, [s * 0.255, 1.035, 0.02], [0, 0, -s * 0.5]); for (let i = 0; i < 3; i++) chest.add(ball(0.015, 12), gold, [s * 0.085, 0.68 + i * 0.1, 0.378 - Math.abs(i - 1) * 0.022]) }
      chest.add(badge, gold, [0.2, 0.9, 0.262], [-0.2, 0.6, 0], 1.25).add(new T.TorusGeometry(0.385, 0.022, 10, 48), black, [0, 0.6, 0.005], [Math.PI / 2, 0, 0]).add(box(0.07, 0.055, 0.02, 0.006), gold, [0, 0.6, 0.39])
      hold.add(cyl(0.023, 0.018, 0.48, 16), black, [0, 0.17, 0]).add(ball(0.023, 14), black, [0, 0.41, 0]).add(ball(0.024, 14), black, [0, -0.07, 0]).add(new T.TorusGeometry(0.0205, 0.005, 8, 20), gold, [0, 0.055, 0], [Math.PI / 2, 0, 0])
    }
    if (kind === BOESE) {
      // Schwarzer Umhang mit rotem Futter und hohem Zackenkragen, Hörnerhelm, Augenmaske, gezwirbelter Bart, Kralle auf der Brust
      const cloak = std({ color: '#141218', roughness: 0.6, side: T.DoubleSide }), blood = std({ color: '#c01f2e', roughness: 0.55, side: T.DoubleSide }), steel = std({ color: '#4a4e5c', roughness: 0.28, metalness: 0.8, side: T.DoubleSide }), bone = std({ color: '#efe3c8', roughness: 0.5 })
      hat.add(lathe([[0, 0.092], [0.04, 0.09], [0.08, 0.082], [0.118, 0.068], [0.152, 0.047], [0.182, 0.019], [0.204, -0.013], [0.216, -0.042], [0.222, -0.05], [0.205, -0.05]], 48), steel, [0, 0.015, -0.02], [-0.16, 0, 0], [1.05, 1, 1.1]).add(new T.ConeGeometry(0.03, 0.12, 16), blood, [0, 0.14, -0.03], [-0.16, 0, 0])
      for (const s of [-1, 1]) {
        const c = new T.CatmullRomCurve3([v(s * 0.18, 0.0, -0.01), v(s * 0.29, 0.04, 0), v(s * 0.34, 0.15, 0.02), v(s * 0.3, 0.27, 0.05)])
        hat.add(new T.TubeGeometry(c, 24, 0.034, 14), bone).add(new T.ConeGeometry(0.034, 0.13, 14), bone, [s * 0.279, 0.318, 0.058], [0.15, 0, s * 0.36]).add(new T.TorusGeometry(0.04, 0.012, 8, 24), steel, [s * 0.2, 0.005, -0.008], [0, Math.PI / 2, 0])
        face.add(new T.TorusGeometry(0.112, 0.028, 10, 36), cloak, [s * 0.096, 0.055, HR * 0.74 + 0.03], [0, s * 0.18, 0]).add(plume(0.035, 0.2), cloak, [s * 0.19, 0.07, 0.14], [-0.5, 0, -s * 1.15])
        const m = new T.CatmullRomCurve3([v(s * 0.02, by - 0.045, bz + 0.05), v(s * 0.1, by - 0.075, bz + 0.055), v(s * 0.17, by - 0.045, bz + 0.03), v(s * 0.185, by + 0.012, bz + 0.02), v(s * 0.15, by + 0.02, bz + 0.03)])
        face.add(new T.TubeGeometry(m, 30, 0.013, 10), black)
      }
      chest.add(folds(0.25, 0.56, 0.9, Math.PI * 0.42, Math.PI * 1.16), cloak, [0, 0.62, -0.015]).add(folds(0.238, 0.545, 0.9, Math.PI * 0.42, Math.PI * 1.16), blood, [0, 0.62, -0.01])
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.5 + (i / 8) * 1.0); chest.add(new T.ConeGeometry(0.075, 0.3 - Math.abs(i - 4) * 0.012, 4), i % 2 ? blood : cloak, [Math.sin(a) * 0.3, 1.13, Math.cos(a) * 0.28 - 0.02], [-Math.cos(a) * -0.32, 0, -Math.sin(a) * 0.32], [1.1, 1, 0.5]) }
      chest.add(new T.CircleGeometry(0.105, 36), cloak, [0, 0.83, 0.372], [-0.12, 0, 0], [1.15, 1, 1])
      for (let i = -1; i <= 1; i++) chest.add(new T.ConeGeometry(0.014, 0.15, 8), blood, [i * 0.045, 0.83, 0.378], [-0.12, 0, Math.PI - 0.25], [1, 1, 0.5])
      chest.add(new T.TorusGeometry(0.35, 0.026, 10, 48), blood, [0, 0.67, 0.01], [Math.PI / 2, 0, 0])
    }
    if (kind === FEUER) {
      // Roter Helm mit Nackenschutz und 112-Schild, dunkle Einsatzjacke mit Leuchtstreifen, Strahlrohr mit Schlauch
      const helm = std({ color: '#c8231c', roughness: 0.22, side: T.DoubleSide }), coat = std({ color: '#243049', roughness: 0.85, side: T.DoubleSide }), neon = std({ color: '#e6f04a', roughness: 0.45, emissive: '#9aa81a', emissiveIntensity: 0.35, side: T.DoubleSide }), silver = std({ color: '#dfe4ea', roughness: 0.3, metalness: 0.5, side: T.DoubleSide }), hose = std({ color: '#d9cdb2', roughness: 0.95 }), brass = std({ color: '#d9a441', roughness: 0.25, metalness: 0.85 })
      hat.add(lathe([[0, 0.2], [0.07, 0.194], [0.15, 0.155], [0.2, 0.08], [0.216, 0], [0.216, -0.03]], 48), helm, [0, -0.03, -0.01], [-0.08, 0, 0], [1.06, 1, 1.12])
      hat.add(lathe([[0.205, -0.02], [0.3, -0.05], [0.306, -0.058], [0.3, -0.064], [0.205, -0.036]], 48), helm, [0, -0.03, -0.045], [-0.17, 0, 0], [1.02, 1, 1.22])
      for (const a of [-0.8, 0, 0.8]) hat.add(new T.TorusGeometry(0.2, 0.011, 8, 36, Math.PI), helm, [0, -0.028, -0.01], [-0.08, Math.PI / 2 + a, 0], [1.09, 1.01, 1])
      hat.add(new T.TorusGeometry(0.219, 0.012, 8, 48), silver, [0, -0.04, -0.01], [Math.PI / 2 - 0.08, 0, 0], [1.06, 1.12, 1])
      const sign = canvasTex(256, 256, (g) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c8231c'; g.lineWidth = 16; g.strokeRect(14, 14, 228, 228); g.fillStyle = '#c8231c'; g.font = '800 118px "Bricolage Grotesque Variable", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('112', 128, 134) })
      hat.add(box(0.13, 0.13, 0.014, 0.006), silver, [0, 0.065, 0.224], [-0.42, 0, 0]).add(new T.PlaneGeometry(0.115, 0.115), std({ map: sign, roughness: 0.5 }), [0, 0.068, 0.2325], [-0.42, 0, 0])
      chest.add(folds(0.25, 0.38, 0.5, Math.PI * 0.07, Math.PI * 1.86), coat, [0, 0.8, 0]).add(ball(0.268, 40), coat, [0, 0.79, 0.105], [0, 0, 0], [1.08, 0.98, 1.05])
      chest.add(new T.CylinderGeometry(0.375, 0.386, 0.07, 60, 1, true), neon, [0, 0.62, 0.006]).add(new T.CylinderGeometry(0.381, 0.385, 0.024, 60, 1, true), silver, [0, 0.62, 0.006])
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = 0.67 + i * 0.038, d = (y - 0.79) / 0.263; chest.add(box(0.05, 0.043, 0.014, 0.004), neon, [s * 0.15, y, 0.105 + 0.281 * Math.sqrt(Math.max(0.05, 1 - d * d - 0.27))], [-d * 0.9, s * 0.5, 0]) }
      // Strahlrohr liegt in Blickrichtung, der Schlauch läuft unter dem Flügel nach hinten auf den Boden
      const curve = new T.CatmullRomCurve3([v(0, 0, -0.12), v(0.05, -0.06, -0.17), v(0.3, -0.22, -0.22), v(0.47, -0.42, -0.5), v(0.4, -0.7, -0.85), v(0.1, -0.84, -1.2)])
      hold.add(cyl(0.024, 0.024, 0.26, 18), black, [0, 0, 0], [Math.PI / 2, 0, 0]).add(cyl(0.022, 0.03, 0.12, 20), brass, [0, 0, 0.17], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.024, 0.008, 8, 24), brass, [0, 0, 0.232]).add(cyl(0.034, 0.034, 0.03, 20), brass, [0, 0, -0.12], [Math.PI / 2, 0, 0]).add(new T.TubeGeometry(curve, 50, 0.026, 12), hose)
    }
    if (kind === ELSTER) {
      // Sturmmaske mit Augenlöchern, Ringelhemd, Beutesack über der Schulter
      const knit = std({ color: '#15161c', roughness: 1 }), rim = std({ color: '#f3ead6', roughness: 0.9 }), dark = std({ color: '#1b1d26', roughness: 0.95 }), cream = std({ color: '#f4ecd9', roughness: 0.95 }), sack = std({ color: '#b08d57', roughness: 1 }), rope = std({ color: '#6d5128', roughness: 1 })
      for (const s of [-1, 1]) face.add(new T.TorusGeometry(0.112, 0.016, 10, 36), rim, [s * 0.096, 0.055, HR * 0.74 + 0.035], [0, s * 0.18, 0])
      face.add(new T.TorusGeometry(0.072, 0.014, 10, 30), rim, [0, by, bz + 0.012], [0, 0, 0], [1.1, 0.9, 1])
      for (let i = 0; i < 4; i++) face.add(new T.TorusGeometry(HR * (0.97 - i * 0.035), 0.01, 8, 40), knit, [0, -0.11 - i * 0.03, 0], [Math.PI / 2, 0, 0])
      // Eine einzelne weiße Feder guckt oben heraus
      hat.add(ball(0.04, 16), knit, [0, 0.035, 0]).add(plume(0.026, 0.15), cream, [0.01, 0.04, -0.01], [-0.4, 0, -0.35])
      for (let i = 0; i < 6; i++) { const y = 0.6 + i * 0.075, rr = [0.352, 0.35, 0.337, 0.315, 0.28, 0.247][i]; chest.add(cyl(rr - 0.012, rr, 0.076, 44), i % 2 ? cream : dark, [0, y, 0.006], [0, 0, 0], [1, 1, 1.03]) }
      chest.add(new T.SphereGeometry(0.27, 30, 22), sack, [-0.26, 0.84, -0.4], [0.2, 0, 0.35], [0.95, 1.1, 0.9]).add(cyl(0.05, 0.13, 0.26, 20), sack, [-0.27, 1.075, -0.17], [1.05, 0, 0]).add(cyl(0.045, 0.05, 0.16, 18), sack, [-0.27, 1.14, 0.02], [1.35, 0, 0]).add(new T.TorusGeometry(0.052, 0.014, 10, 24), rope, [-0.27, 1.135, -0.045], [-0.3, 0, 0]).add(new T.CylinderGeometry(0.06, 0.036, 0.07, 18, 1, true), std({ color: '#96754a', roughness: 1, side: T.DoubleSide }), [-0.27, 1.12, 0.25], [1.7, 0, 0])
      chest.add(cyl(0.11, 0.11, 0.012, 30), gold, [-0.32, 0.9, -0.64], [Math.PI / 2 - 0.1, 0, 0.1])
      for (let i = 0; i < 4; i++) chest.add(cyl(0.04, 0.04, 0.014, 20), i % 2 ? gold : red, [-0.42 + i * 0.09, 1.06 - Math.abs(i - 1.5) * 0.02, -0.46], [0.5 + i * 0.3, 0.4, i * 0.7])
      hold.add(cyl(0.02, 0.02, 0.2, 16), black, [0, 0, 0.02], [Math.PI / 2, 0, 0]).add(cyl(0.042, 0.022, 0.07, 22), black, [0, 0, 0.15], [Math.PI / 2, 0, 0]).add(cyl(0.036, 0.036, 0.008, 22), std({ color: '#fff3c0', emissive: '#ffe08a', emissiveIntensity: 2.5 }), [0, 0, 0.186], [Math.PI / 2, 0, 0])
      // Lichtkegel
      const cone = new T.CylinderGeometry(0.3, 0.036, 1.3, 32, 8, true), fade: number[] = []
      for (let i = 0; i < cone.attributes.position.count; i++) { const f = Math.pow(0.5 - cone.attributes.position.getY(i) / 1.3, 1.6); fade.push(f, f * 0.9, f * 0.62) }
      cone.setAttribute('color', new T.Float32BufferAttribute(fade, 3))
      const beam = new T.Mesh(cone.rotateX(Math.PI / 2).translate(0, 0, 0.84), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }))
      this.prop.add(beam)
    }
    if (kind === UHU) {
      // Turban mit Edelstein und Feder, Sternenmantel, Glaskugel
      const silk = std({ color: '#6b2f9c', roughness: 0.5 }), silk2 = std({ color: '#8a48c4', roughness: 0.5 }), robe = std({ color: '#2e1a5c', roughness: 0.7, side: T.DoubleSide }), gem = std({ color: '#1fd6a0', emissive: '#0f9c70', emissiveIntensity: 0.9, roughness: 0.08 })
      for (let i = 0; i < 6; i++) hat.add(new T.TorusGeometry(0.172 - i * 0.022, 0.05, 12, 44), i % 2 ? silk : silk2, [0, 0.015 + i * 0.04, -0.015], [Math.PI / 2 + (i % 2 ? 0.16 : -0.12), (i % 3 - 1) * 0.12, 0])
      hat.add(ball(0.07, 20), silk, [0, 0.25, -0.015]).add(new T.OctahedronGeometry(0.045, 1), gem, [0, 0.07, 0.215], [0, 0, 0], [0.85, 1.2, 0.5]).add(new T.TorusGeometry(0.047, 0.009, 10, 28), gold, [0, 0.07, 0.212], [0, 0, 0], [0.9, 1.2, 1])
      hat.add(plume(0.035, 0.28), std({ color: '#f7d774', roughness: 0.8 }), [0, 0.1, 0.19], [-0.25, 0, -0.12])
      for (const s of [-1, 1]) face.add(new T.TorusGeometry(0.026, 0.006, 8, 24), gold, [s * 0.278, -0.1, 0.03], [0, Math.PI / 2, 0])
      chest.add(folds(0.245, 0.46, 0.74, Math.PI * 0.17, Math.PI * 1.66), robe, [0, 0.69, 0]).add(new T.TorusGeometry(0.235, 0.03, 10, 40), gold, [0, 1.05, 0], [Math.PI / 2, 0, 0])
      const st = new T.Shape()
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? 0.014 : 0.034; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) }
      const sg = new T.ExtrudeGeometry(st, { depth: 0.004, bevelEnabled: false })
      for (let i = 0; i < 18; i++) { const a = 0.75 + (i / 17) * 4.8, y = 0.42 + ((i * 5) % 7) * 0.085, q = 0.46 - ((y - 0.32) / 0.74) * 0.215; chest.add(sg, gold, [Math.sin(a) * q, y, Math.cos(a) * q], [0, a, 0], 1 + (i % 3) * 0.3) }
      hold.add(ball(0.125, 36), std({ color: '#b98cff', emissive: '#7a3cff', emissiveIntensity: 0.9, roughness: 0.05, transparent: true, opacity: 0.72 }), [0, 0.155, 0]).add(ball(0.06, 20), std({ color: '#ffffff', emissive: '#e0c8ff', emissiveIntensity: 2 }), [0, 0.155, 0]).add(new T.TorusGeometry(0.082, 0.018, 10, 30), gold, [0, 0.055, 0], [Math.PI / 2, 0, 0]).add(cyl(0.05, 0.085, 0.045, 28), gold, [0, 0.022, 0])
    }
    if (kind === RICHTER) {
      // Lockenperücke, schwarze Robe mit Beffchen, halbe Brille, riesiger Hammer
      const wig = soft({ color: '#f7f3ea', roughness: 0.95 }), robe = std({ color: '#17161c', roughness: 0.9, side: T.DoubleSide }), trim = std({ color: '#8d1c28', roughness: 0.7, side: T.DoubleSide }), lace = std({ color: '#fffdf8', roughness: 0.9 }), w = woodM()
      hat.add(ball(0.255, 36), wig, [0, -0.115, -0.035], [0, 0, 0], [1.1, 0.83, 1.02])
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const a = Math.PI * 0.42 + (i / 8) * Math.PI * 1.16; hat.add(new T.TorusGeometry(0.036, 0.021, 8, 18), wig, [Math.sin(a) * 0.275, -0.07 - j * 0.085, Math.cos(a) * 0.25 - 0.03], [0, a, 0]) }
      for (const s of [-1, 1]) for (let j = 0; j < 6; j++) face.add(cyl(0.05, 0.05, 0.095, 18), wig, [s * 0.27, 0.05 - j * 0.085, 0.045 + j * 0.016], [0, 0, Math.PI / 2 + s * 0.12]).add(new T.TorusGeometry(0.03, 0.009, 8, 20), lace, [s * 0.318, 0.05 - j * 0.085, 0.045 + j * 0.016], [0, Math.PI / 2, 0])
      for (let i = 0; i < 5; i++) hat.add(cyl(0.04, 0.04, 0.085, 16), wig, [(i - 2) * 0.082, 0.04 - Math.abs(i - 2) * 0.022, 0.135], [0, 0, Math.PI / 2 - (i - 2) * 0.2])
      for (const s of [-1, 1]) face.add(new T.TorusGeometry(0.072, 0.0075, 8, 30, Math.PI), gold, [s * 0.078, by + 0.04, bz + 0.085], [0, 0, Math.PI])
      face.add(cyl(0.0055, 0.0055, 0.3, 8), gold, [0, by + 0.04, bz + 0.085], [0, 0, Math.PI / 2])
      chest.add(folds(0.25, 0.48, 0.8, Math.PI * 0.06, Math.PI * 1.88), robe, [0, 0.67, 0])
      for (const s of [-1, 1]) chest.add(box(0.06, 0.6, 0.025, 0.01), trim, [s * 0.1, 0.76, 0.335], [-0.28, s * 0.22, s * 0.06]).add(box(0.085, 0.22, 0.016, 0.006), lace, [s * 0.047, 0.925, 0.315], [-0.28, 0, s * 0.13])
      hold.add(cyl(0.02, 0.026, 0.46, 16), w, [0, 0.14, 0]).add(cyl(0.1, 0.1, 0.27, 30), w, [0, 0.4, 0], [Math.PI / 2, 0, 0]).add(ball(0.028, 14), gold, [0, -0.09, 0])
      for (const z of [-0.12, 0.12]) hold.add(cyl(0.107, 0.107, 0.026, 30), gold, [0, 0.4, z], [Math.PI / 2, 0, 0])
    }
    if (kind === KUCKUCK) {
      // Schlapphut, offener Trenchcoat voller geklauter Uhren, hochgestellter Kragen
      const tan = std({ color: '#a98a56', roughness: 0.9, side: T.DoubleSide }), lining = std({ color: '#6d1f2c', roughness: 0.6, side: T.DoubleSide }), hatM = std({ color: '#3b3128', roughness: 0.95 }), dial = std({ color: '#fffaf0', roughness: 0.3 }), strap = std({ color: '#2a1a10', roughness: 0.6 })
      hat.add(lathe([[0, 0.0], [0.2, 0.0], [0.3, -0.03], [0.305, -0.018], [0.2, 0.018], [0.152, 0.03], [0.144, 0.13], [0.115, 0.17], [0.05, 0.15], [0, 0.14]], 44), hatM, [0, 0.0, 0.01], [0.2, 0, 0.1], [1, 1, 1.08]).add(cyl(0.152, 0.156, 0.04, 40), std({ color: '#c99a3f', roughness: 0.6 }), [0.002, 0.052, 0.02], [0.2, 0, 0.1], [1, 1, 1.08])
      chest.add(folds(0.26, 0.45, 0.74, Math.PI * 0.2, Math.PI * 1.6), tan, [0, 0.7, 0])
      for (const s of [-1, 1]) {
        // Kragen und aufgeklappte Mantelseite mit Uhren
        chest.add(box(0.15, 0.17, 0.022, 0.01), tan, [s * 0.17, 1.05, 0.14], [-0.15, s * 0.85, s * 0.3])
        chest.add(box(0.25, 0.62, 0.016, 0.006), lining, [s * 0.37, 0.69, 0.33], [-0.12, s * -0.5, s * 0.12]).add(box(0.26, 0.63, 0.012, 0.005), tan, [s * 0.378, 0.69, 0.315], [-0.12, s * -0.5, s * 0.12])
        for (let i = 0; i < 6; i++) {
          const x = s * (0.32 + (i % 2) * 0.1), y = 0.86 - Math.floor(i / 2) * 0.16, z = 0.345 + (i % 2) * 0.05 - (0.69 - y) * 0.12
          chest.add(box(0.026, 0.12, 0.008, 0.003), strap, [x, y, z], [-0.12, s * -0.5, s * 0.12]).add(cyl(0.034, 0.034, 0.016, 24), gold, [x, y, z + 0.006], [Math.PI / 2 - 0.12, 0, s * 0.5]).add(cyl(0.026, 0.026, 0.02, 24), dial, [x, y, z + 0.008], [Math.PI / 2 - 0.12, 0, s * 0.5])
        }
      }
      const bag = std({ color: '#1f2024', roughness: 0.35 })
      hold.add(box(0.4, 0.27, 0.12, 0.02), bag, [0, -0.2, 0]).add(box(0.13, 0.022, 0.024, 0.008), black, [0, 0, 0])
      for (const x of [-0.06, 0.06]) hold.add(box(0.016, 0.075, 0.018, 0.005), gold, [x, -0.035, 0])
      for (const x of [-0.12, 0.12]) hold.add(box(0.04, 0.05, 0.13, 0.008), gold, [x, -0.11, 0])
    }
    if (kind === STORCH) {
      // Schwarzer Talar, weißer Kragen, goldene Stola, kleiner runder Hut, Trauungsbuch
      const robe = std({ color: '#1a1a20', roughness: 0.9, side: T.DoubleSide }), silk = std({ color: '#f6efdc', roughness: 0.6 }), rose = soft({ color: '#f07f9c' }), leaf = std({ color: '#4c8a3c', roughness: 0.8 })
      hat.add(lathe([[0, 0.0], [0.15, 0.0], [0.16, 0.012], [0.155, 0.075], [0.14, 0.088], [0, 0.092]], 44), robe, [0, 0.015, -0.02], [-0.06, 0, 0]).add(ball(0.022, 14), gold, [0, 0.115, -0.026])
      chest.add(folds(0.245, 0.47, 0.78, Math.PI * 0.03, Math.PI * 1.94), robe, [0, 0.68, 0]).add(ball(0.262, 40), robe, [0, 0.78, 0.09], [0, 0, 0], [0.98, 1, 0.98])
      chest.add(new T.TorusGeometry(0.212, 0.036, 12, 44), silk, [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 0.94, 1.2]).add(box(0.1, 0.06, 0.02, 0.006), silk, [0, 1.0, 0.232], [-0.3, 0, 0])
      for (const s of [-1, 1]) {
        chest.add(box(0.07, 0.56, 0.018, 0.006), silk, [s * 0.13, 0.75, 0.345], [-0.16, s * 0.22, s * 0.05])
        for (const y of [0.52, 0.56]) chest.add(box(0.074, 0.012, 0.022, 0.004), gold, [s * 0.142, y, 0.375], [-0.16, s * 0.22, s * 0.05])
        chest.add(ball(0.03, 14), rose, [s * 0.12, 0.9, 0.335]).add(ball(0.016, 10), leaf, [s * 0.15, 0.885, 0.335])
      }
      const cover = std({ color: '#7d1f2c', roughness: 0.5 })
      for (const s of [-1, 1]) {
        hold.add(box(0.17, 0.014, 0.23, 0.005), cover, [s * 0.083, 0.012, 0], [0, 0, s * 0.14]).add(box(0.155, 0.028, 0.21, 0.006), silk, [s * 0.079, 0.032, 0], [0, 0, s * 0.14])
        for (let i = 0; i < 6; i++) hold.add(box(0.11, 0.003, 0.006, 0.001), std({ color: '#6a5a48' }), [s * 0.079, 0.0475, 0.07 - i * 0.027], [0, 0, s * 0.14])
      }
      hold.add(box(0.016, 0.018, 0.232, 0.004), cover, [0, 0.004, 0]).add(box(0.02, 0.006, 0.12, 0.002), gold, [0.085, 0.003, 0], [0, 0, 0.14]).add(box(0.07, 0.006, 0.02, 0.002), gold, [0.085, 0.003, 0.02], [0, 0, 0.14]).add(box(0.014, 0.004, 0.3, 0.001), red, [0.004, 0.036, -0.02])
    }
    if (kind === KONDOR) {
      // Heiligenschein, weiße Halskrause, buschige Brauen, Monokel, Samtmantel, Testamentsrolle
      const velvet = std({ color: '#7d1f3a', roughness: 0.8, side: T.DoubleSide }), hair = soft({ color: '#f6f3ea' }), paper = std({ color: '#f7ecd0', roughness: 0.8 }), glow = std({ color: '#ffe9a0', emissive: '#ffc93a', emissiveIntensity: 1.7 })
      hat.add(new T.TorusGeometry(0.17, 0.018, 14, 48), glow, [0, 0.21, -0.02], [Math.PI / 2 - 0.18, 0, 0])
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; hat.add(new T.CapsuleGeometry(0.009, 0.1, 4, 8), hair, [Math.sin(a) * 0.09, 0.03 - Math.abs(i - 3) * 0.008, -0.04], [-0.5, 0, -a * 1.3]) }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) face.add(ball(0.032 - i * 0.003, 12), hair, [s * (0.055 + i * 0.036), 0.165 + (i < 2 ? i * 0.012 : 0.024 - i * 0.012), HR * 0.88 - i * 0.022], [0, 0, s * 0.3], [1.35, 0.8, 0.8])
      }
      face.add(new T.TorusGeometry(0.107, 0.009, 10, 40), gold, [0.092, 0.055, HR * 0.74 + 0.075], [0, 0.14, 0]).add(cyl(0.004, 0.004, 0.3, 6), gold, [0.21, -0.09, 0.2], [0.1, 0, 0.1])
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; chest.add(ball(0.082, 14), hair, [Math.sin(a) * 0.235, 1.045, Math.cos(a) * 0.22], [0, a, 0], [1, 0.85, 0.9]) }
      chest.add(folds(0.27, 0.49, 0.78, Math.PI * 0.12, Math.PI * 1.76), velvet, [0, 0.67, 0])
      // Testament: links und rechts eine Rolle, an jeder hält ein Flügel; beschriftet auf beiden Seiten
      hold.add(box(0.38, 0.3, 0.006, 0.002), paper, [-0.19, 0.06, 0])
      for (const x of [0, -0.38]) { hold.add(cyl(0.024, 0.024, 0.32, 18), paper, [x, 0.06, 0]); for (const y of [-0.12, 0.24]) hold.add(cyl(0.014, 0.014, 0.05, 12), gold, [x, y, 0]).add(ball(0.02, 14), gold, [x, y + Math.sign(y) * 0.03, 0]) }
      for (const z of [-0.004, 0.004]) {
        hold.add(box(0.16, 0.02, 0.003, 0.001), black, [-0.19, 0.17, z])
        for (let i = 0; i < 5; i++) hold.add(box(0.27 - (i === 4 ? 0.1 : 0), 0.009, 0.003, 0.001), black, [-0.19 - (i === 4 ? 0.05 : 0), 0.13 - i * 0.036, z])
        hold.add(cyl(0.028, 0.028, 0.01, 20), red, [-0.08, -0.035, z], [Math.PI / 2, 0, 0])
      }
    }
    if (kind === PAPAGEI) {
      // Piratenkopftuch, Augenklappe, Ohrring, Weste und ein Megafon
      const cloth = std({ color: '#c8202c', roughness: 0.8 }), dot = std({ color: '#fff6e0', roughness: 0.8 }), vest = std({ color: '#26324f', roughness: 0.85, side: T.DoubleSide }), horn = std({ color: '#f4f1ea', roughness: 0.4, side: T.DoubleSide })
      hat.add(new T.SphereGeometry(0.262, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.36), cloth, [0, -0.215, -0.012], [-0.14, 0, 0], [1.02, 1.06, 1.02])
      for (let i = 0; i < 11; i++) { const a = i * 2.4, p = 0.25 + (i % 3) * 0.3; hat.add(ball(0.017, 10), dot, [Math.sin(a) * Math.sin(p) * 0.268, -0.215 + Math.cos(p) * 0.279, Math.cos(a) * Math.sin(p) * 0.268 - 0.012], [0, 0, 0], [1, 0.6, 1]) }
      hat.add(ball(0.04, 14), cloth, [-0.2, -0.09, -0.13]).add(plume(0.035, 0.18), cloth, [-0.21, -0.1, -0.14], [-0.4, 0, 2.3]).add(plume(0.035, 0.16), cloth, [-0.21, -0.1, -0.14], [-0.6, 0, 2.8])
      face.add(new T.SphereGeometry(0.098, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), black, [-0.092, 0.055, HR * 0.74 + 0.03], [Math.PI / 2, 0, 0.14]).add(new T.TorusGeometry(0.256, 0.0085, 8, 48), black, [0, 0.07, 0], [Math.PI / 2 - 0.06, 0.16, 0])
      face.add(new T.TorusGeometry(0.036, 0.008, 8, 24), gold, [0.262, -0.09, 0.02], [0, Math.PI / 2, 0])
      chest.add(folds(0.25, 0.4, 0.5, Math.PI * 0.2, Math.PI * 1.6), vest, [0, 0.8, 0])
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) chest.add(ball(0.018, 12), gold, [s * (0.215 + i * 0.022), 0.95 - i * 0.12, 0.225 + i * 0.045], [0, 0, 0], [1, 1, 0.6])
      hold.add(new T.CylinderGeometry(0.13, 0.034, 0.27, 32, 1, true), horn, [0, 0.085, 0.13], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.13, 0.012, 10, 36), cloth, [0, 0.085, 0.265]).add(cyl(0.038, 0.03, 0.07, 20), cloth, [0, 0.085, -0.03], [Math.PI / 2, 0, 0]).add(box(0.03, 0.12, 0.035, 0.01), black, [0, 0.0, 0]).add(box(0.012, 0.03, 0.012, 0.004), cloth, [0, 0.03, 0.022])
    }
    if (kind === SPATZ) {
      // Schiebermütze, helle Wangen, schwarzer Latz, Putzschürze und ein bunter Staubwedel
      const tweed = std({ map: speckle('#77705c', 0.16, 9, 256), roughness: 0.95 }), apron = std({ color: '#2f6f8f', roughness: 0.85, side: T.DoubleSide }), cheek = soft({ color: '#f3ead8' }), bib = soft({ color: '#241c18' })
      hat.add(ball(0.215, 40), tweed, [0, 0.0, -0.035], [-0.1, 0, 0.08], [1.12, 0.42, 1.12]).add(new T.SphereGeometry(0.17, 36, 10, Math.PI * 1.1, Math.PI * 0.8, Math.PI * 0.32, Math.PI * 0.2), tweed, [0, -0.09, 0.09], [0.12, Math.PI, 0], [1.15, 0.75, 1.3]).add(ball(0.02, 14), tweed, [0.01, 0.09, -0.04])
      for (const s of [-1, 1]) face.add(ball(0.078, 24), cheek, [s * 0.172, -0.07, 0.112], [0, s * 0.85, 0], [1, 0.82, 0.4]).add(ball(0.034, 16), bib, [s * 0.2, -0.085, 0.135], [0, s * 0.85, 0], [1, 0.8, 0.35])
      face.add(ball(0.1, 26), bib, [0, -0.185, 0.14], [0.5, 0, 0], [1.05, 0.7, 0.62])
      chest.add(folds(0.315, 0.4, 0.42, -Math.PI * 0.42, Math.PI * 0.84), apron, [0, 0.72, 0.02]).add(new T.TorusGeometry(0.335, 0.014, 8, 48), apron, [0, 0.9, 0.02], [Math.PI / 2, 0, 0])
      for (const s of [-1, 1]) chest.add(box(0.1, 0.1, 0.012, 0.012), std({ color: '#3d86ab', roughness: 0.85 }), [s * 0.13, 0.68, 0.385], [-0.2, s * 0.32, 0])
      hold.add(cyl(0.013, 0.016, 0.34, 12), std({ color: '#c89455', roughness: 0.5 }), [0, 0.08, 0]).add(cyl(0.024, 0.02, 0.05, 14), gold, [0, 0.25, 0]).add(ball(0.019, 12), gold, [0, -0.1, 0])
      for (let i = 0; i < 26; i++) { const a = i * 2.4, w = 0.35 + (i % 4) * 0.27; hold.add(plume(0.03, 0.2 - (i % 4) * 0.02), soft({ color: ['#f2c33a', '#e0574a', '#3aa6a0', '#f6efe0'][i % 4] }), [Math.cos(a) * 0.012, 0.26, Math.sin(a) * 0.012], [Math.sin(a) * w, 0, -Math.cos(a) * w]) }
    }
    if (kind === SCHWAN) {
      // Kleine Krone, schwarze Zügel vom Schnabel zu den Augen
      hat.add(new T.CylinderGeometry(0.088, 0.078, 0.05, 36, 1, true), std({ color: '#eab13a', metalness: 0.55, roughness: 0.3, side: T.DoubleSide }), [0, 0.03, -0.01], [-0.08, 0, 0.1])
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; hat.add(new T.ConeGeometry(0.024, 0.07, 4), gold, [Math.sin(a) * 0.084 - 0.006, 0.082, Math.cos(a) * 0.084 - 0.01], [-0.08, a, 0.1]).add(ball(0.0125, 12), i % 2 ? red : std({ color: '#3f7fe0', roughness: 0.15 }), [Math.sin(a) * 0.088 - 0.009, 0.124, Math.cos(a) * 0.088 - 0.012]) }
      for (const s of [-1, 1]) face.add(ball(0.026, 16), black, [s * 0.05, by + 0.03, bz - 0.005], [0, s * 0.5, 0], [1.4, 0.8, 0.5])
    }
    if (kind === KOLIBRI) {
      // Schillernder Kehlfleck
      const shine = [new T.MeshStandardMaterial({ color: '#ff3d9e', metalness: 0.35, roughness: 0.25 }), new T.MeshStandardMaterial({ color: '#d22cc0', metalness: 0.35, roughness: 0.25 })]
      for (let y = 0; y < 4; y++) for (let i = -2; i <= 2; i++) { const a = (i + (y % 2) * 0.5) * 0.25, q = -0.5 - y * 0.19; face.add(ball(0.034, 14), shine[(i + y) & 1], [Math.sin(a) * Math.cos(q) * HR * 1.02, Math.sin(q) * HR * 1.03, Math.cos(a) * Math.cos(q) * HR * 1.02], [-q, a, 0], [1, 1.1, 0.4]) }
    }
    if (kind === TAUCHER) {
      // Drei Sardinen quer im Schnabel
      const fish = std({ color: '#a9bccb', roughness: 0.2, metalness: 0.5 }), back = std({ color: '#466a88', roughness: 0.25, metalness: 0.4 })
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const z = bz + 0.075 + i * 0.045, y = by - 0.035 - i * 0.012
        face.add(new T.SphereGeometry(1, 14, 10), fish, [s * 0.075, y - 0.018, z], [0, 0, s * -0.4], [0.075, 0.02, 0.013]).add(new T.SphereGeometry(1, 12, 8), back, [s * 0.075, y - 0.011, z], [0, 0, s * -0.4], [0.066, 0.015, 0.011])
        if (s > 0) face.add(new T.ConeGeometry(0.022, 0.04, 10), back, [0.155, y - 0.052, z], [0, 0, 1.17], [1, 1, 0.3]); else face.add(ball(0.0045, 8), black, [-0.122, y - 0.032, z + 0.011])
      }
    }
    if (kind === ROTKEHL) {
      // Bommelmütze und Ringelschal
      const wool = std({ color: '#2f6a4f', roughness: 0.95 }), cream = std({ color: '#f5ead2', roughness: 0.95 })
      hat.add(new T.SphereGeometry(0.218, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), wool, [0, -0.055, -0.02], [-0.18, 0, 0.05], [1.05, 0.85, 1.05]).add(new T.TorusGeometry(0.222, 0.03, 14, 44), cream, [0, -0.05, -0.02], [Math.PI / 2 - 0.18, 0.05, 0])
      for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.acos(1 - (2 * (i + 0.5)) / 26); hat.add(ball(0.021, 10), cream, [Math.sin(q) * Math.cos(a) * 0.036 - 0.01, 0.158 + Math.cos(q) * 0.036, Math.sin(q) * Math.sin(a) * 0.036 - 0.055]) }
      hat.add(ball(0.038, 14), cream, [-0.01, 0.158, -0.055])
      for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; chest.add(ball(0.06, 12), i % 2 ? wool : cream, [Math.sin(a) * 0.235, 1.03, Math.cos(a) * 0.225], [0, a, 0], [0.95, 0.85, 0.8]) }
      for (let i = 0; i < 5; i++) chest.add(box(0.1, 0.062, 0.032, 0.014), i % 2 ? wool : cream, [0.17 + i * 0.008, 0.985 - i * 0.056, 0.29 + i * 0.016], [-0.3, 0.45, 0.12])
    }
    if (kind === GANS) {
      // Blaues Kopftuch mit weißen Punkten, unterm Schnabel geknotet
      const cloth = std({ color: '#2f62b8', roughness: 0.85, side: T.DoubleSide }), dot = std({ color: '#fbf6ea', roughness: 0.85 })
      hat.add(new T.SphereGeometry(0.182, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), cloth, [0, -HR * 0.86, -0.012], [-0.62, 0, 0], [1.03, 1.04, 1.03])
      for (let i = 0; i < 20; i++) { const a = i * 2.4, q = Math.acos(1 - ((i + 0.5) / 20) * 0.95), u = v(Math.sin(q) * Math.cos(a), Math.cos(q), Math.sin(q) * Math.sin(a)).applyEuler(new T.Euler(-0.62, 0, 0)).multiplyScalar(0.186); hat.add(ball(0.013, 12), dot, [u.x * 1.03, u.y * 1.03 - HR * 0.86, u.z * 1.03 - 0.012]) }
      for (const s of [-1, 1]) face.add(new T.ConeGeometry(0.035, 0.09, 16), cloth, [s * 0.045, -0.178, 0.085], [0, 0, s * 1.9], [1, 1, 0.45])
      face.add(ball(0.024, 14), cloth, [0, -0.17, 0.09])
    }
    hat.build(this.crest)
    const f = new T.Group(), c = new T.Group()
    face.build(f); chest.build(c); hold.build(this.prop)
    this.head.add(f); this.body.add(c)
    this.body.add(this.prop)
  }
  // ---------- Hochzeit ----------
  private finery: { g: T.Group; kind: 'veil' | 'hat' } | null = null
  /** Zylinder oder Schleier mit Blumenkranz, solange die Ehe hält */
  wed(kind: 'veil' | 'hat' | null) {
    if ((this.finery?.kind ?? null) === kind) return false
    this.finery?.g.removeFromParent()
    this.finery = null
    this.crest.visible = !kind
    if (!kind) return true
    const g = new T.Group(), k = new Kit(), size = this.crest.position.y / 0.86 / 0.245
    if (kind === 'hat') {
      const silk = std({ color: '#17171c', roughness: 0.3 })
      k.add(lathe([[0, 0], [0.23, 0], [0.25, 0.018], [0.235, 0.028], [0.15, 0.022], [0.14, 0.2], [0.158, 0.31], [0.15, 0.318], [0, 0.318]], 48), silk, [0, 0.0, -0.015], [0.04, 0, -0.14]).add(cyl(0.15, 0.152, 0.055, 40), std({ color: '#f4efe4', roughness: 0.5 }), [0.006, 0.055, -0.015], [0.04, 0, -0.14])
    } else {
      const tulle = new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.62, roughness: 0.9, side: T.DoubleSide, depthWrite: false }), petals = [soft({ color: '#ffffff' }), soft({ color: '#f59ab4' }), soft({ color: '#fff1c2' })], leaf = std({ color: '#5c9a48', roughness: 0.8 })
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, x = Math.sin(a) * 0.18, z = Math.cos(a) * 0.18 - 0.01; k.add(ball(0.04, 12), petals[i % 3], [x, 0.015 + Math.cos(a) * -0.01, z]).add(ball(0.014, 8), std({ color: '#e2ac3f' }), [x * 1.16, 0.03, z * 1.16]).add(ball(0.024, 8), leaf, [x * 0.98, -0.012, z * 0.98], [0, a, 0], [1.7, 0.5, 1]) }
      k.add(new T.CylinderGeometry(0.15, 0.36, 0.62, 40, 6, true, Math.PI * 0.56, Math.PI * 0.88), tulle, [0, -0.28, -0.03]).add(new T.SphereGeometry(0.175, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2), tulle, [0, 0.01, -0.02], [0, 0, 0], [1, 0.6, 1])
    }
    k.build(g)
    g.position.copy(this.crest.position)
    g.scale.setScalar(size)
    this.head.add(g)
    this.finery = { g, kind }
    return true
  }
  /** Koffer aus der Hand geben */
  empty(on: boolean) { this.bare = on; this.prop.visible = !on }
  private bare = false

  // ---------- Boxen ----------
  private jabT = 9
  private jabS = 1
  /** Dicke rote Boxhandschuhe */
  gloves() {
    this.empty(true)
    const leather = std({ color: '#d22b24', roughness: 0.28 }), cuff = std({ color: '#fff6e6', roughness: 0.6 })
    for (const [w, s] of [[this.L, 1], [this.R, -1]] as const) {
      const g = new T.Group()
      new Kit().add(ball(0.125, 26), leather, [0, 0.09, 0], [0, 0, 0], [0.95, 1.12, 0.9]).add(ball(0.055, 16), leather, [s * -0.1, 0.06, 0.03]).add(cyl(0.085, 0.08, 0.075, 24), cuff, [0, -0.035, 0]).build(g)
      w.hand.add(g)
    }
  }
  /** Ein Schlag, abwechselnd links und rechts */
  jab() { this.jabT = 0; this.jabS *= -1 }
  ouch() { this.squash.kick(-2.4); this.hop.kick(0.8); this.shed = 2 }
  /** Was die Figur trägt (Koffer) */
  private prop = new T.Group()
  walking = false

  // ---------- Schrotflinte ----------
  private gun: T.Group | null = null
  private kickback = new Spring(120, 9)
  armed = false
  arm(on: boolean) {
    this.armed = on
    this.prop.visible = !on && !this.bare
    this.drawT = this.smokeT = 0
    if (on && !this.gun && this.kind === SHERIFF) this.revolver()
    if (on && !this.gun) {
      const k = new Kit(), w = woodM(), steel = std({ color: '#3a3d45', metalness: 0.85, roughness: 0.3 }), br = std({ color: '#d4a040', metalness: 1, roughness: 0.25 })
      for (const s of [-1, 1]) k.add(cyl(0.023, 0.023, 0.56, 20), steel, [s * 0.023, 0.02, 0.36], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.0225, 0.006, 8, 20), br, [s * 0.023, 0.02, 0.64]).add(cyl(0.017, 0.017, 0.01, 16), std({ color: '#050505' }), [s * 0.023, 0.02, 0.641], [Math.PI / 2, 0, 0])
      k.add(box(0.075, 0.085, 0.17, 0.02), br, [0, 0.008, 0.04]).add(box(0.072, 0.05, 0.22, 0.022), w, [0, -0.022, 0.25])
      k.add(box(0.05, 0.085, 0.24, 0.022), w, [0, -0.04, -0.13], [0.28, 0, 0]).add(new T.TorusGeometry(0.03, 0.006, 8, 18), br, [0, -0.055, 0.02], [0, Math.PI / 2, 0])
      for (const s of [-1, 1]) k.add(box(0.012, 0.035, 0.016, 0.004), steel, [s * 0.02, 0.06, -0.03], [-0.5, 0, 0])
      this.gun = new T.Group()
      k.build(this.gun)
      this.body.add(this.gun)
    }
    if (on) this.gun!.scale.setScalar(0.01)
    if (this.gun) this.gun.visible = on
  }
  /** Sechsschüssiger Revolver: Trommel dreht sich, Hahn spannt sich */
  private revolver() {
    const steel = std({ color: '#565b66', metalness: 0.95, roughness: 0.22 }), dark = std({ color: '#22242a', metalness: 0.8, roughness: 0.35 }), br = std({ color: '#d4a040', metalness: 1, roughness: 0.25 }), grip = woodM(), hole = std({ color: '#050505' })
    const k = new Kit(), d = new Kit(), h = new Kit()
    k.add(cyl(0.026, 0.03, 0.36, 24), steel, [0, 0.055, 0.29], [Math.PI / 2, 0, 0]).add(cyl(0.0175, 0.0175, 0.01, 18), hole, [0, 0.055, 0.467], [Math.PI / 2, 0, 0]).add(new T.TorusGeometry(0.0245, 0.0065, 10, 26), br, [0, 0.055, 0.465])
    k.add(cyl(0.012, 0.012, 0.28, 12), dark, [0, 0.016, 0.25], [Math.PI / 2, 0, 0]).add(box(0.01, 0.026, 0.035, 0.004), br, [0, 0.092, 0.44]).add(box(0.032, 0.022, 0.2, 0.008), steel, [0, 0.083, 0.06])
    k.add(box(0.044, 0.05, 0.07, 0.012), steel, [0, 0.0, -0.035]).add(box(0.044, 0.1, 0.035, 0.012), steel, [0, 0.04, -0.045]).add(box(0.036, 0.026, 0.2, 0.01), steel, [0, -0.022, 0.05])
    k.add(new T.TorusGeometry(0.036, 0.0065, 8, 22), br, [0, -0.05, 0.005], [0, Math.PI / 2, 0]).add(box(0.009, 0.036, 0.011, 0.003), dark, [0, -0.045, 0.004], [0.25, 0, 0])
    k.add(new T.CapsuleGeometry(0.031, 0.1, 8, 18), grip, [0, -0.07, -0.085], [0.5, 0, 0], [0.85, 1, 1.15]).add(ball(0.034, 18), br, [0, -0.135, -0.122], [0, 0, 0], [0.9, 0.5, 1.15])
    d.add(cyl(0.056, 0.056, 0.105, 30), steel, [0, 0, 0], [Math.PI / 2, 0, 0]).add(cyl(0.014, 0.014, 0.112, 14), dark, [0, 0, 0], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; d.add(cyl(0.0135, 0.0135, 0.112, 14), i ? br : hole, [Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0], [Math.PI / 2, 0, 0]).add(cyl(0.011, 0.011, 0.075, 12), dark, [Math.cos(a + 0.52) * 0.055, Math.sin(a + 0.52) * 0.055, 0.018], [Math.PI / 2, 0, 0]) }
    h.add(box(0.015, 0.055, 0.018, 0.005), dark, [0, 0.026, 0]).add(box(0.022, 0.013, 0.034, 0.005), dark, [0, 0.054, -0.012], [0.35, 0, 0])
    this.gun = new T.Group()
    k.build(this.gun); d.build(this.drum); h.build(this.hammer)
    this.drum.position.set(0, 0.04, 0.045); this.hammer.position.set(0, 0.07, -0.05)
    this.gun.add(this.drum, this.hammer)
    this.body.add(this.gun)
  }
  private drum = new T.Group()
  private hammer = new T.Group()
  private drawT = 0
  private smokeT = 0
  private cocked = 0
  private turnTo = 0
  /** Hahn spannen: Die Trommel dreht sich eine Kammer weiter */
  cock() { this.cocked = 1; this.turnTo += Math.PI / 3 }
  recoil() { this.kickback.kick(this.kind === SHERIFF ? 15 : 9); this.squash.kick(-3); this.cocked = 0; if (this.kind === SHERIFF) this.smokeT = 0.001 }
  muzzle() { return this.gun!.localToWorld(this.kind === SHERIFF ? v(0, 0.055, 0.49) : v(0, 0.02, 0.7)) }
  /** Wo etwas zwischen beiden Flügeln liegt */
  holdWorld() { return this.handWorld().lerp(this.L.hand.getWorldPosition(v(0, 0, 0)), 0.5) }

  // ---------- Getroffen ----------
  /** Sekunden seit dem Treffer, 0 = nichts */
  hit = 0
  blast() { this.bit = null; this.hit = 0.001; this.shed = 34; this.soot(true) }
  /** Verkohlt: alles schwarz bis auf die Augen */
  soot(on: boolean) {
    const eyes = new Set<T.Object3D>()
    this.eyes.forEach((e) => [e.up.parent!].forEach((g) => g.traverse((o) => { if (o !== e.up && o !== e.low) eyes.add(o) })))
    this.body.traverse((o) => {
      const m = o as T.Mesh
      if (!m.isMesh || eyes.has(o) || o.parent === this.gun || o.parent === this.drum || o.parent === this.hammer) return
      m.userData.clean ??= m.material
      m.material = on ? COAL : m.userData.clean
    })
  }

  set(m: Mood) {
    if (m === this.mood) return
    // Reaktionen dürfen einen Stimmungswechsel überdauern, Marotten nicht
    if (this.bit && !['idle', 'think'].includes(m)) this.bit = null
    this.take = Math.floor(Math.random() * 4)
    this.rest = m === 'idle' ? 0.8 + Math.random() * 3 : 0.8 + Math.random() * 1.8
    this.mood = m
    this.since = 0
    if (m === 'cheer') { this.squash.kick(-3.2); this.shed = 5 }
    if (m === 'sad') { this.squash.kick(-2.4); this.shed = 9 }
    if (m === 'wave') this.hop.kick(2.2)
  }
  throwChips() { this.bit = null; this.act = { kind: 'throw', t: 0 } }
  buzz() { this.bit = null; this.act = { kind: 'buzz', t: 0 }; this.shed = 3 }
  fly() { if (!this.flying && !this.gone) { this.bit = null; this.flying = 0.001; this.shed = 16 } }
  back() { this.hit = 0; this.arm(false); this.soot(false); this.flying = 0; this.gone = false; this.root.visible = true; this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this.body.rotation.set(0, 0, 0) }
  /** Mitte dessen, was die Figur trägt (Tablett, Sack, Koffer) */
  propWorld() { return this.prop.getWorldPosition(v(0, 0, 0)) }
  handWorld() { return this.R.hand.getWorldPosition(v(0, 0, 0)) }
  headWorld() { return this.head.getWorldPosition(v(0, 0, 0)) }

  update(dt: number, t: number) {
    if (this.gone) return
    this.since += dt
    const p = t + this.phase, s = this.since, m = this.mood
    let lean = 0.07, bob = 0, speed = 8, jaw = 0.02, lidUp = 0.26, lidLow = 0.08, angry = 0, roll = 0, big = 1, fan = 0.12, spread = 0.2, raiseL = 0, raiseR = 0, sway = 0
    let gaze: { yaw?: number; pitch?: number } | null = null, mug: V | null = null, tip = 0, shut = false, hatTip = 0
    const own = HOLD[this.kind], holding = !!own && this.prop.visible && !this.armed && !this.hit && !this.flying
    let saccade = 1, nod = 0, kick = Math.sin(p * 1.5) * 0.12, shiver = 0
    const l = v(0.25, 0.8 + Math.sin(p * 1.8) * 0.004, 0.45), r = v(-0.25, 0.8 + Math.sin(p * 1.8) * 0.004, 0.45)
    switch (m) {
      case 'idle': {
        break
      }
      case 'think':
        r.set(-0.07 + Math.sin(p * 2) * 0.012, 1.05 + Math.abs(Math.sin(p * 5.5)) * 0.03, 0.4); raiseR = 1
        roll = 0.24; nod = -0.12; lidUp = 0.34; lidLow = 0.2; jaw = Math.max(0, Math.sin(p * 11)) * 0.07 * (Math.sin(p * 0.9) > 0 ? 1 : 0); kick = Math.sin(p * 5) * 0.3
        break
      case 'nervous':
        l.set(0.09 + Math.sin(p * 13) * 0.02, 0.83, 0.47); r.set(-0.09 + Math.cos(p * 12) * 0.02, 0.83, 0.47)
        shiver = 0.5; lidUp = 0.02; lidLow = 0; jaw = Math.abs(Math.sin(p * 17)) * 0.07; saccade = 3; big = 0.965; kick = Math.sin(p * 14) * 0.2
        break
      case 'cheer': {
        const j = Math.abs(Math.sin(s * 7.4)), f = Math.sin(s * 22)
        l.set(0.52, 1.32 + f * 0.2, 0.06); r.set(-0.52, 1.32 + f * 0.2, 0.06)
        if (this.take === 1) { const a = Math.sin(s * 9) > 0; l.set(0.2, a ? 1.42 : 1.02, 0.28); r.set(-0.2, a ? 1.02 : 1.42, 0.28) } // Siegerfäuste im Wechsel
        if (this.take === 2) { const a = Math.sin(s * 6.5); l.set(0.34 + a * 0.2, 1.3 + a * 0.12, 0.2); r.set(-0.34 + a * 0.2, 1.3 - a * 0.12, 0.2); roll = a * 0.4; sway = a * 0.16 } // Tanz im Sitzen
        if (this.take === 3 && s % 2.4 > 1.1) { const a = Math.abs(Math.sin(s * 16)); l.set(0.05 + a * 0.13, 1.12, 0.46); r.set(-0.05 - a * 0.13, 1.12, 0.46) } // zwischendurch Applaus
        raiseL = raiseR = 1; spread = 0.42; bob = j * 0.2; jaw = 0.35 + Math.abs(Math.sin(s * 11)) * 0.4; speed = 26; fan = 1; nod = -0.2; lidUp = 0.02; lidLow = 0.5; kick = Math.sin(s * 15) * 0.8; lean = -0.05
        break
      }
      case 'sad':
        lean = s < 0.5 ? -0.12 : 0.24; nod = s < 0.5 ? -0.2 : 0.42; big = s < 0.5 ? 1.05 : 0.93; jaw = s < 0.7 ? 0.5 : 0.05; lidUp = s < 0.5 ? 0 : 1.05; lidLow = 0.18; fan = 0; saccade = 0
        if (s < 1.9) { l.set(0.17, 1.28, 0.2); r.set(-0.17, 1.28, 0.2); raiseL = raiseR = 1; speed = 14 } else { l.set(0.2, 0.8, 0.46); r.set(-0.2, 0.8, 0.46) }
        angry = -0.5; kick = 0
        break
      case 'hot':
        // Heiße Kartoffel: von Flügel zu Flügel jonglieren, bloß weg damit
        l.set(0.11, 0.97 + Math.sin(p * 15) * 0.05, 0.5); r.set(-0.11, 0.97 - Math.sin(p * 15) * 0.05, 0.5); raiseL = raiseR = 0.35
        speed = 26; spread = 0.4; shiver = 1; lidUp = -0.1; lidLow = 0; jaw = 0.45 + Math.abs(Math.sin(p * 19)) * 0.45; saccade = 3; angry = -0.5; big = 1.04; kick = Math.sin(p * 21) * 0.7; bob = Math.abs(Math.sin(p * 10)) * 0.04; fan = 0.8
        break
      case 'box': {
        this.jabT += dt
        const k = this.jabT < 0.07 ? 1 : Math.max(0, 1 - (this.jabT - 0.07) / 0.12)
        l.set(0.15, 1.1 + Math.sin(p * 8) * 0.02, 0.4); r.set(-0.15, 1.1 - Math.sin(p * 8) * 0.02, 0.4)
        ;(this.jabS > 0 ? l : r).set(0.03 * this.jabS, 1.14, 0.4 + k * 0.4)
        raiseL = raiseR = 0.6; speed = 40; lean = 0.12 + k * 0.12; angry = 0.8; lidUp = 0.5; lidLow = 0.3; saccade = 0; kick = Math.sin(p * 12) * 0.35; bob = Math.abs(Math.sin(p * 8)) * 0.06; jaw = k * 0.25
        break
      }
      case 'ready': r.set(-0.02, 1.0 + Math.sin(p * 7) * 0.014, 0.5); raiseR = 0.2; lean = 0.2; angry = 0.65; lidUp = 0.62; lidLow = 0.34; saccade = 0; kick = Math.sin(p * 9) * 0.12; break
      case 'wave':
        r.set(-0.46 + Math.sin(s * 13) * 0.13, 1.34, 0.18); raiseR = 1; spread = 0.4; jaw = 0.25 + Math.abs(Math.sin(s * 9)) * 0.3; speed = 14; lidLow = 0.35; bob = Math.abs(Math.sin(s * 6)) * 0.05; fan = 0.7
        if (s > 2.3) this.mood = 'idle'
        break
    }
    // ---- Einlagen ----
    const pause = PAUSE[m]
    if (!this.bit && pause && !this.still && !this.armed && !this.walking && !this.hit && !this.flying && !this.act && (m !== 'sad' || s > 2) && (this.rest -= dt) < 0) {
      // Besucher haben Requisiten in der Hand und einen Auftritt: keine großen Flügelnummern
      const visitor = (this.kind >= BANK && this.kind <= CROUPIER) || (this.kind >= POLIZEI && this.kind <= SPATZ) || this.kind === FEUER
      const pool = (visitor ? VISITOR : this.pool[m] ?? REPERTOIRE[m]!).filter((x) => x !== this.last && (this.mug || (x !== 'sip' && x !== 'toast')))
      this.play(pool[Math.floor(Math.random() * pool.length)])
      this.rest = pause[0] + Math.random() * pause[1]
    }
    const chipOn = this.bit?.kind === 'coin'
    if (this.chip) this.chip.visible = chipOn
    if (this.bit) {
      const b = this.bit, q = (b.t += dt), k = q / LEN[b.kind], sd = b.side, tall = LONG.includes(this.kind) ? 0.24 : 0
      // on: weich rein und raus; H: der Flügel auf der gewählten Seite
      const on = T.MathUtils.smoothstep(k, 0, 0.16) * (1 - T.MathUtils.smoothstep(k, 0.86, 1)), H = sd > 0 ? l : r
      const lift = (x: number) => { if (sd > 0) raiseL = x; else raiseR = x }
      const beat = (at: number, f: () => void) => { if (q >= at && b.hits < 1) { b.hits++; f() } }
      switch (b.kind) {
        case 'puff': shiver = Math.sin(k * Math.PI); big = 1 + shiver * 0.08; lidUp = 0.9; break
        case 'scratch': H.set(sd * 0.12, 1.16 + tall + Math.sin(q * 22) * 0.03, 0.22); lift(1); roll = -sd * 0.35; lidUp = 0.75; speed = 14; break
        case 'yawn': jaw = Math.sin(k * Math.PI) * 0.8; nod = -jaw * 0.4; lidUp = 0.3 + jaw; if (k > 0.25 && k < 0.85) { H.set(sd * 0.05, 1.08 + tall, 0.46); lift(0.8) } break
        case 'drum': l.y += Math.max(0, Math.sin(q * 16)) * 0.055; r.y += Math.max(0, Math.sin(q * 16 + 2.4)) * 0.055; spread = 0.3; speed = 26; lidUp = 0.4; gaze = { pitch: -0.18 }; break
        case 'tap': H.y += Math.max(0, Math.sin(q * 11)) * 0.06; speed = 26; lidUp = 0.55; angry = 0.35; roll = sd * 0.16; bob = Math.max(0, Math.sin(q * 5.5)) * 0.012; break
        case 'around': gaze = { yaw: k < 0.38 ? sd * 0.95 : k < 0.76 ? -sd * 0.95 : 0, pitch: 0 }; lidUp = m === 'nervous' ? -0.02 : 0.16; lean = 0.1; break
        case 'stretch': { const u = Math.sin(k * Math.PI); l.set(0.26 + u * 0.3, 0.85 + u * 0.55, 0.3 - u * 0.25); r.set(-0.26 - u * 0.3, 0.85 + u * 0.55, 0.3 - u * 0.25); raiseL = raiseR = u; spread = 0.2 + u * 0.3; big = 1 + u * 0.05; lean = 0.07 - u * 0.2; nod = -u * 0.35; lidUp = 0.3 + u * 0.8; jaw = u * 0.3; fan = 0.12 + u * 0.7; speed = 7; break }
        case 'preen': gaze = { yaw: sd * 1.15, pitch: 0.42 }; nod = 0.12 * on; H.set(sd * 0.4, 1.0 + 0.1 * on, 0.22); lift(0.7); jaw = Math.abs(Math.sin(q * 15)) * 0.16 * on; lidUp = 0.8; roll = -sd * 0.25; if (k > 0.5) beat(1.3, () => (this.shed = 1)); break
        case 'sip': case 'toast': {
          // Glas greifen, heben, kippen, absetzen. Beim Prost wird es erst in die Runde gehalten.
          const hold = b.kind === 'toast', up = T.MathUtils.smoothstep(k, 0.16, 0.36) * (1 - T.MathUtils.smoothstep(k, 0.74, 0.9)), out = hold ? 1 - T.MathUtils.smoothstep(k, 0.42, 0.52) : 0
          const base = this.body.worldToLocal(this.mug!.parent!.localToWorld(this.mugHome.clone().setY(this.mugHome.y + 0.08)))
          const lips = v(-0.09, 1.15 + tall, 0.42).lerp(v(-0.2, 1.2, 0.56), out)
          r.copy(base).lerp(lips, up); raiseR = up * 0.35; spread = 0.12; speed = 18
          tip = up * (1 - out) * T.MathUtils.smoothstep(k, hold ? 0.5 : 0.34, 0.6); nod = -tip * 0.45; lidUp = 0.3 + tip * 0.75; jaw = hold && out > 0.5 ? 0.35 : tip * 0.12; lidLow = 0.1 + tip * 0.3
          if (k < 0.16) gaze = { yaw: -0.5, pitch: 0.35 }
          if (k > 0.12 && k < 0.92) mug = this.handWorld()
          if (k > 0.9) { jaw = 0.3; lidLow = 0.45 }
          break
        }
        case 'coin': {
          // Chip hochschnippen, hinterherschauen, auffangen
          const u = T.MathUtils.clamp((q - 0.3) / 0.8, 0, 1), y = Math.sin(u * Math.PI)
          l.set(0.2, 0.96 + (q > 0.2 && q < 0.34 ? 0.1 : 0), 0.46); raiseL = 0.15; speed = 26; gaze = { yaw: 0.4, pitch: 0.15 - y * 0.55 }; lidUp = 0.14
          if (!this.chip) { this.chip = new T.Mesh(chipGeo, chipMat(this.kind)); this.chip.castShadow = true; this.body.add(this.chip) }
          this.chip.position.copy(this.L.pos).add(v(0, 0.05 + y * 0.42, 0.03)); this.chip.rotation.set(u * Math.PI * 9, 0, 0.3)
          if (k > 0.85) { lidLow = 0.4; jaw = 0.15 }
          break
        }
        case 'whisper': sway = -sd * 0.13 * on; roll = -sd * 0.12; gaze = { yaw: sd * 1.05, pitch: 0.05 }; H.set(sd * 0.2, 1.1 + tall, 0.42); lift(1); jaw = Math.max(0, Math.sin(q * 15)) * 0.2 * (Math.sin(q * 4) > -0.4 ? 1 : 0); lidUp = 0.5; angry = 0.2; break
        case 'giggle': { const u = Math.abs(Math.sin(q * 15)); bob = u * 0.022 * on; jaw = 0.2 + u * 0.4; lidLow = 0.62; lidUp = 0.45; nod = -0.12 + u * 0.08; if (this.take % 2) { H.set(sd * 0.04, 1.06 + tall, 0.45); lift(0.8) } else l.set(0.16, 0.78, 0.36), r.set(-0.16, 0.78, 0.36); speed = 16; break }
        case 'groove': { const u = Math.sin(q * 6.6); roll = u * 0.3 * on; sway = u * 0.05 * on; nod = Math.abs(u) * 0.12; H.y += Math.max(0, Math.sin(q * 13.2)) * 0.03; lidUp = 0.55; lidLow = 0.32; kick = u * 0.5; break }
        case 'doze': {
          const u = T.MathUtils.smoothstep(k, 0, 0.62), up = k > 0.74
          lidUp = up ? -0.05 : 0.3 + u * 0.85; nod = up ? -0.12 : u * 0.5 + Math.sin(q * 3) * 0.03; lean = up ? 0.02 : 0.07 + u * 0.13; jaw = up ? 0.3 : u * 0.12; gaze = up ? { yaw: k > 0.87 ? -sd * 0.7 : sd * 0.7 } : { yaw: 0, pitch: 0.1 }
          if (up) beat(0, () => { this.squash.kick(-3.4); this.hop.kick(0.9); this.shed = 3 }); speed = 14
          break
        }
        case 'shrug': l.set(0.42, 1.0 + 0.08 * on, 0.36); r.set(-0.42, 1.0 + 0.08 * on, 0.36); raiseL = raiseR = 0.15; spread = 0.4; roll = sd * 0.25; angry = -0.35; lidUp = 0.35; big = 1.02; break
        case 'sneeze': { const go = k > 0.52; nod = go ? 0.5 : -0.35 * T.MathUtils.smoothstep(k, 0, 0.5); lean = go ? 0.3 : -0.04; jaw = go ? 0.7 : 0.35 * k; shut = go && k < 0.75; lidUp = 0.7; speed = 18; if (go) beat(0, () => { this.squash.kick(-4.5); this.shed = 5 }); if (go) { H.set(sd * 0.04, 1.08 + tall, 0.45); lift(0.8) } break }
        case 'clap': { const u = Math.abs(Math.sin(q * 15)); l.set(0.05 + u * 0.15, 1.02, 0.48); r.set(-0.05 - u * 0.15, 1.02, 0.48); raiseL = raiseR = 0.6; speed = 40; spread = 0.12; lidLow = 0.42; jaw = 0.25; bob = u * 0.012; break }
        case 'smug': lean = -0.06; l.set(-0.05, 0.92, 0.44); r.set(0.05, 0.97, 0.46); speed = 9; lidUp = 0.6; lidLow = 0.42; roll = sd * 0.16; nod = -0.1; angry = 0.2; break
        case 'nod': nod = Math.sin(q * 12) * 0.17 * on; lidLow = 0.3; break
        case 'shake': gaze = { yaw: Math.sin(q * 11) * 0.4 * on }; lidUp = Math.max(lidUp, 0.7); break
        case 'head': H.set(sd * 0.13, 1.3 + tall + Math.sin(q * 20) * 0.022, 0.08); lift(1); if (sd > 0) r.set(-0.25, 0.8, 0.45), raiseR = 0; roll = -sd * 0.28; lidUp = 0.2; speed = 13; break
        case 'count': { const n = Math.floor(q / 0.42); l.set(0.09, 1.0, 0.46); raiseL = 1; spread = 0.4; r.set(-0.02 + (n % 4) * 0.035, 1.05 + Math.abs(Math.sin(q * 7.5)) * 0.05, 0.5); raiseR = 0.4; gaze = { yaw: 0.12, pitch: 0.32 }; jaw = Math.max(0, Math.sin(q * 15)) * 0.12; lidUp = 0.42; roll = 0.08; speed = 20; break }
        case 'spark': H.set(sd * 0.24, k < 0.12 ? 0.95 : 1.42 + tall * 0.4, 0.2); lift(1); if (sd > 0) r.set(-0.25, 0.8, 0.45), raiseR = 0; spread = 0.08; speed = 24; lidUp = -0.12; lidLow = 0; jaw = 0.45; nod = -0.2; roll = 0; beat(0.14, () => { this.hop.kick(1.5); this.squash.kick(-1.6) }); break
        case 'peek': gaze = { yaw: sd * 1.1, pitch: 0.2 }; sway = -sd * 0.1 * on; lean = 0.13; lidUp = 0.68; lidLow = 0.42; roll = -sd * 0.1; r.set(-0.25, 0.8, 0.45); raiseR = 0; break
        case 'brood': l.set(0.15, 1.14 + tall, 0.24); r.set(-0.15, 1.14 + tall, 0.24); raiseL = raiseR = 1; nod = 0.24; lean = 0.2; lidUp = 0.8; roll = Math.sin(q * 2.2) * 0.06; gaze = { yaw: 0, pitch: 0.2 }; break
        case 'chew': l.set(0.045, 1.08 + tall + Math.sin(q * 24) * 0.012, 0.44); r.set(-0.045, 1.08 + tall - Math.sin(q * 24) * 0.012, 0.44); raiseL = raiseR = 0.7; jaw = Math.abs(Math.sin(q * 19)) * 0.2; lidUp = -0.02; speed = 18; angry = -0.4; break
        case 'sweat': H.set(sd * (0.2 - k * 0.34), 1.29 + tall, 0.24); lift(1); lidUp = 0.72; jaw = 0.28; roll = sd * 0.1; speed = 16; angry = -0.45; break
        case 'duck': big = 1 - 0.15 * on; lean = 0.24; nod = 0.12; lidUp = 0.32; l.set(0.12, 0.84, 0.46); r.set(-0.12, 0.84, 0.46); gaze = { yaw: Math.sin(q * 5) * 0.6 }; angry = -0.5; break
        case 'hide': { const open = k > 0.5 && k < 0.72; l.set(open ? 0.2 : 0.085, 1.2 + tall, 0.4); r.set(-0.085, 1.2 + tall, 0.4); raiseL = raiseR = 1; spread = 0.12; speed = 16; lidUp = 0.1; lean = 0.02; break }
        case 'pray': l.set(0.025, 0.99, 0.44); r.set(-0.025, 0.99, 0.44); raiseL = raiseR = 1; spread = 0.02; lidUp = k < 0.55 ? 1.05 : 0; gaze = { yaw: 0, pitch: k < 0.55 ? 0.2 : -0.4 }; jaw = Math.max(0, Math.sin(q * 17)) * 0.13; lean = 0.07 + Math.sin(q * 5) * 0.05; angry = -0.45; break
        case 'gasp': lean = -0.08; lidUp = -0.15; lidLow = 0; jaw = 0.75 * on; H.set(sd * 0.06, 1.05 + tall, 0.45); lift(0.8); big = 1.06; nod = -0.08; speed = 24; beat(0.02, () => this.squash.kick(-2.6)); break
        case 'point': r.set(0.02, 1.05, 0.56); raiseR = 0.4; spread = 0.03; lidLow = 0.6; lidUp = 0.4; jaw = 0.25 + Math.abs(Math.sin(q * 14)) * 0.4; l.set(0.12, 0.8, 0.34); bob = Math.abs(Math.sin(q * 14)) * 0.02; speed = 18; break
        case 'facepalm': H.set(sd * 0.05, 1.2 + tall, 0.36); lift(1); if (sd > 0) r.set(-0.2, 0.8, 0.46), raiseR = 0; else l.set(0.2, 0.8, 0.46), raiseL = 0; nod = 0.3; shut = k > 0.12 && k < 0.8; gaze = { yaw: Math.sin(q * 6) * 0.18, pitch: 0.3 }; speed = 16; break
        case 'wring': { const u = Math.sin(q * 15) * 0.035; l.set(0.03 + u, 0.95, 0.5); r.set(-0.03 - u, 0.95, 0.5); raiseL = raiseR = 0.4; speed = 28; lidLow = 0.45; break }
        case 'pound': { const u = Math.max(0, Math.sin(q * 14)); l.set(0.18, 0.8 + u * 0.24, 0.48); r.set(-0.18, 0.8 + u * 0.24, 0.48); speed = 34; angry = 0.9; lidUp = 0.55; jaw = 0.5; lean = 0.18; nod = 0.05; if (u < 0.05 && Math.sin((q - dt) * 14) >= 0.05) this.squash.kick(-1.3); break }
        case 'sob': { const u = Math.abs(Math.sin(q * 8)); l.set(0.1, 1.17 + tall, 0.36); r.set(-0.1, 1.17 + tall, 0.36); raiseL = raiseR = 1; bob = u * 0.022; shut = true; jaw = 0.12 + u * 0.18; speed = 14; break }
      }
      if (k >= 1) this.bit = null
    }
    if (this.mug) {
      const at = mug ? this.mug.parent!.worldToLocal(mug).add(v(0.05, -0.1, 0.05)) : this.mugHome
      this.mug.position.lerp(at, 1 - Math.exp(-dt * (mug ? 40 : 16)))
      this.mug.rotation.x += (-tip * 1.0 - this.mug.rotation.x) * (1 - Math.exp(-dt * 16))
    }
    this.L.rod = this.R.rod = null
    if (mug) { this.R.rod = v(0, 1, 0); this.R.face.set(1, 0, 0) }
    const turn = new T.Euler()
    if (holding) {
      const h = own!, at = v(...h.at), two = h.two && !this.act && (!this.bit || this.bit.kind === 'solo') && m !== 'wave' && m !== 'cheer' && m !== 'sad' ? v(...h.two) : null
      turn.set(...(h.turn ?? [0, 0, 0]))
      raiseL = h.right ? raiseL : 0
      const joy = m === 'cheer' ? 1 : 0
      if (joy && this.kind === KONDOR) at.set(0.26, 0.8 + Math.abs(Math.sin(s * 9)) * 0.03, 0.52)
      else if (joy) at.add(v(0.04, 0.1 + Math.abs(Math.sin(s * 9)) * 0.07, 0))
      const b = this.bit?.kind === 'solo' ? this.bit : null, k = b ? b.t / LEN.solo : 0, q = b?.t ?? 0, on = b ? T.MathUtils.smoothstep(k, 0, 0.14) * (1 - T.MathUtils.smoothstep(k, 0.86, 1)) : 0
      let palm = 0
      const free = (x: number, y: number, z: number, up = 1) => { r.lerp(v(x, y, z), on); raiseR = up * on; speed = 14 }
      switch (this.kind) {
        case BANK: if (b) { free(-0.2, 1.42, 0.16); hatTip = Math.sin(T.MathUtils.clamp(q / 1.6 - 0.3, 0, 1) * Math.PI) * 0.45; nod = hatTip * 0.6; lidLow = 0.4 * on } break
        case KUCKUCK: if (b) { free(-0.05, 1.12, 0.46); spread = 0.05; gaze = { yaw: k < 0.4 ? 0.8 : k < 0.7 ? -0.8 : 0, pitch: 0 }; lidUp = 0.55; lean = 0.18 } break
        case WIRT: at.y += on * 0.26 + Math.sin(p * 2.1) * 0.008; at.x += on * (0.06 + Math.sin(q * 6) * 0.05); at.z += on * (Math.cos(q * 6) * 0.05 - 0.1); turn.y = on * q * 3; turn.z = on * Math.sin(q * 6) * 0.07; if (b) { gaze = { yaw: 0.5, pitch: -0.3 }; lidLow = 0.3; sway = Math.sin(q * 6) * 0.05 } break
        case UHU: {
          // Eine Hand trägt die Kugel, die andere streicht beschwörend darüber
          const w = p * (1.6 + on * 4)
          two?.set(at.x - 0.25 + Math.sin(w) * 0.05, 0.99 + Math.cos(w) * 0.09, at.z + 0.02 + Math.sin(w) * 0.06)
          palm = 1; gaze = b ? { yaw: 0.05, pitch: 0.42 } : gaze; lidUp = b ? 0.55 : lidUp; if (b) { shiver = on * 0.4; this.prop.children.forEach((c) => (c.scale.setScalar(1 + on * 0.05 * Math.sin(q * 9)))) }
          break
        }
        case STORCH: if (b) { if (k < 0.5) { gaze = { yaw: 0, pitch: 0.45 }; jaw = Math.abs(Math.sin(q * 9)) * 0.2 } else { two?.set(-0.12 + Math.sin(q * 3.4) * 0.12, 1.2 + Math.cos(q * 6.8) * 0.1, 0.44); palm = 1; nod = 0.1 } } break
        case CROUPIER: turn.z += on * Math.sin(q * 5) * 0.35; if (b) { free(-0.18 + Math.sin(q * 5) * 0.16, 0.98, 0.5, 0); lidLow = 0.35 } break
        case POLIZEI: {
          // Schlagstock klopft in die freie Hand
          const u = Math.max(0, Math.sin(p * 5.2)) ** 2
          turn.z = two && !joy ? 1.42 - u * 0.75 : 0.3; if (b) { angry = 0.6 * on; lidUp = 0.55; lean = 0.16 }
          break
        }
        // Schlauch: gegen den Wasserdruck stemmen
        case FEUER: turn.x = this.spraying ? -0.05 + Math.sin(p * 31) * 0.02 : 0.25; if (this.spraying) { shiver = 0.45; lean = 0.16; angry = 0.5; lidUp = 0.45 } break
        case ELSTER: turn.y = Math.sin(p * 1.4) * 0.5; turn.x = 0.12; gaze = b ? { yaw: Math.sin(p * 1.4) * 0.7, pitch: 0.1 } : gaze; if (b) { big = 1 - 0.07 * on; lean = 0.2; lidUp = 0.45 } break
        case RICHTER: { const down = this.act && this.act.t > 0.09 && this.act.t < 0.6 ? 1 : 0; this.swing += (down * 1.3 - this.swing) * (1 - Math.exp(-dt * 28)); turn.x += this.swing; at.y += Math.sin(p * 1.8) * 0.01; angry = 0.35; lidUp = 0.45; if (b) { l.set(0.12 + Math.sin(q * 11) * 0.05 * on, 1.12, 0.48); raiseL = on; spread = 0.03; angry = 0.9 * on; jaw = Math.abs(Math.sin(q * 8)) * 0.25 * on } break }
        case KONDOR: if (b) { gaze = { yaw: Math.sin(q * 5) * 0.25, pitch: 0.4 }; jaw = Math.abs(Math.sin(q * 9)) * 0.22 * on; lidUp = 0.45 } bob += 0.05 + Math.sin(p * 1.5) * 0.045; break
        case PAPAGEI: {
          const say = joy || m === 'wave' ? 1 : on
          at.lerp(v(0.08, 1.12, 0.5), say); turn.set(-0.08 * say, 0.2 * (1 - say), 0)
          if (say > 0.5) { jaw = 0.2 + Math.abs(Math.sin(p * 13)) * 0.6; gaze = { yaw: 0, pitch: 0 }; roll = 0; this.goal.tilt = 0; bob = Math.abs(Math.sin(p * 7)) * 0.05 }
          break
        }
        case SPATZ: { const go = b ? on : joy * 0.6; turn.z += Math.sin(p * 11) * 0.5 * go; turn.x += 0.55 * on; at.add(v(Math.sin(p * 5.5) * 0.1 * go, -0.04 * on, 0.05 * on)); if (b) { gaze = { yaw: 0.45, pitch: 0.4 }; if (k > 0.72) { nod = 0.4; jaw = 0.6; shut = true } } break }
      }
      if (this.act?.kind === 'buzz' && h.right) at.set(-0.06, 0.92, 0.26)
      ;(h.right ? r : l).copy(at)
      if (h.right) raiseR = 0
      if (two) { r.lerp(two, this.bit ? 1 : 0.999); raiseR = palm; if (palm) spread = 0.3; speed = Math.max(speed, 12) }
      const w = h.right ? this.R : this.L
      if (h.rod) {
        w.rod = v(...h.rod).applyEuler(turn)
        w.face.set(...(h.face ?? [h.right ? 1 : -1, 0.2, 0.2]))
        if (two && (this.kind === KONDOR || this.kind === ELSTER || this.kind === FEUER)) { this.R.rod = this.kind !== ELSTER ? w.rod.clone() : v(0, -0.2, 1); this.R.face.set(this.kind === KONDOR ? 1 : 0, this.kind === KONDOR ? 0.2 : 1, 0.2) }
      }
    }
    if (this.kind === DON && this.bit?.kind === 'solo' && !this.armed) {
      // Zigarre: nehmen, ziehen, genüsslich Rauch auspusten
      const q = this.bit.t, on = T.MathUtils.smoothstep(q, 0, 0.4) * (1 - T.MathUtils.smoothstep(q, 1.2, 1.6))
      r.lerp(v(-0.12, 1.16, 0.46), on); raiseR = on; spread = 0.06; lidUp = 0.85
      if (q > 1.6) { nod = -0.2; jaw = 0.22; if (q > 1.7 && q < 2.6 && Math.random() < dt * 14) this.fume = this.head.localToWorld(v(0, -0.06, 0.5)) }
    }
    if (this.kind === SHERIFF && this.bit?.kind === 'solo' && !this.armed) {
      const q = this.bit.t, on = T.MathUtils.smoothstep(q, 0, 0.4) * (1 - T.MathUtils.smoothstep(q, 2.6, 3.4))
      r.lerp(v(-0.2, 1.4, 0.2), on); raiseR = on; hatTip = Math.sin(T.MathUtils.clamp((q - 0.6) / 1.6, 0, 1) * Math.PI) * -0.25; nod = 0.12 * on; l.lerp(v(0.3, 0.72, 0.28), on)
    }

    // Volle Flasche in der rechten Hand, wurfbereit
    const flask = this.carry && !this.hit && !this.flying ? this.carry : null
    if (flask) { r.set(-0.31, 1.0 + Math.sin(p * 2.1) * 0.012, 0.43); raiseR = 0.4; speed = 16; this.R.rod = v(0, 1, 0); this.R.face.set(1, 0.1, 0.3) }
    if (this.panic > 0) {
      this.panic -= dt
      const f = Math.sin(p * 32)
      l.set(0.5, 1.2 + f * 0.24, 0.12); r.set(-0.5, 1.2 - f * 0.24, 0.12); raiseL = raiseR = 1; speed = 34; spread = 0.45; jaw = 0.85; lidUp = -0.1; lidLow = 0; kick = Math.sin(p * 26); saccade = 3; bob = Math.abs(Math.sin(p * 11)) * 0.09; angry = -0.5
    }
    if (this.act) {
      this.act.t += dt
      const a = this.act.t
      if (this.act.kind === 'throw') {
        if (a < 0.17) { r.set(-0.34, 1.08, 0.02); lean = -0.06 } else { r.set(-0.08, 1.04, 0.57); lean = 0.24 }
        raiseR = 0.5; speed = 22; lidLow = 0.4; spread = a < 0.17 ? 0 : 0.45
        if (a > 0.65) this.act = null
      } else {
        if (a < 0.09 && this.kind !== RICHTER) r.set(-0.02, 1.3, 0.36)
        else if (this.kind !== RICHTER) r.set(-0.02, 0.83, 0.54)
        if (a > 0.09 && a - dt <= 0.09) this.squash.kick(-3)
        lean = this.kind === RICHTER ? 0.1 : 0.32; jaw = 0.8; speed = 32; lidUp = 0
        if (a > 0.8) this.act = null
      }
    }
    if (this.kind === DON || this.kind === SHERIFF) { angry = 0.8; lidUp = Math.max(lidUp, this.kind === DON ? 0.6 : 0.48); lidLow = Math.max(lidLow, 0.28) }
    if (this.walking) { kick = Math.sin(p * 13) * 0.75; bob = Math.abs(Math.sin(p * 13)) * 0.045; roll = Math.sin(p * 6.5) * 0.12; saccade = 0.6 }
    if (this.armed) { const low = this.kind === PELIKAN ? 0.15 : this.kind === KIWI ? 0.08 : this.kind === SCHUH ? 0.13 : [KOLIBRI, EISVOGEL, WIEDEHOPF, TAUCHER].includes(this.kind) ? 0.09 : 0; l.set(-0.06, 0.9 - low, 0.5); r.set(-0.12, 0.9 - low, 0.2); if (this.kind !== SHERIFF) { this.L.rod = this.R.rod = v(0, 0, 1); this.L.face.set(0, 1, 0); this.R.face.set(0.6, 0.8, 0) } else { this.R.rod = v(0, 1, 0); this.R.face.set(1, 0, 0) } raiseL = raiseR = 0.25; spread = 0.08; speed = 20; lean = 0.06; angry = 0.75; lidUp = 0.6; lidLow = 0.36; saccade = 0; nod = 0; jaw = 0.02; if (!this.walking) { roll = 0; kick = 0 } }
    if (this.armed && this.kind === SHERIFF) {
      // Ziehen und drehen, zielen, nach dem Schuss den Rauch wegpusten
      this.drawT += dt
      if (this.smokeT) this.smokeT += dt
      const blow = this.smokeT > 1.5 && this.smokeT < 7
      l.set(0.33, 0.74, 0.26); raiseL = 0.1; r.set(-0.15, this.drawT < 0.85 ? 0.86 : blow ? 0.95 : 1.0, 0.4); raiseR = 0.2
      if (blow) { jaw = this.smokeT > 2.6 && this.smokeT < 4 ? 0.3 : 0.05; nod = 0.12; lidUp = 0.75 }
    }
    if (this.hit) {
      const was = this.hit
      this.hit += dt
      if (this.hit < 1.5) { const f = Math.sin(this.hit * 34); l.set(0.5, 1.25 + f * 0.25, 0.1); r.set(-0.5, 1.25 - f * 0.25, 0.1); raiseL = raiseR = 1; speed = 36; spread = 0.45; jaw = 0.95; lidUp = -0.1; lidLow = 0; kick = Math.sin(this.hit * 28); saccade = 0; lean = 0 }
      else if (this.hit < 5) { l.set(0.24, 0.8, 0.44); r.set(-0.24, 0.8, 0.44); raiseL = raiseR = 0; lidUp = 0; lidLow = 0; jaw = this.hit > 2.7 && this.hit < 3.2 ? 0.8 : 0.04; saccade = 0; lean = 0.03; nod = 0; angry = -0.3; shiver = this.hit < 2.6 ? 1 : 0 }
      if (was < 2.1 && this.hit >= 2.1) { this.squash.kick(-5); this.shed = 6 }
      if (this.hit > 5) this.hit = 0
    }
    if (this.soar > 0.02) {
      // Flügelschlag: kräftig nach unten, langsam hoch, vor der Landung schneller
      const f = Math.sin(p * (this.soar < 0.45 ? 26 : 13)), k = Math.min(1, this.soar * 2.2)
      l.lerp(v(0.62, 1.12 + f * 0.34, 0), k); r.lerp(v(-0.62, 1.12 + f * 0.34, 0), k)
      raiseL = raiseR = k; speed = 30; spread = 0.45 * k; lean = 0.35 * k; kick = 0.5 * k; fan = 0.35 * k
    }
    if (this.flying) {
      this.flying += dt
      const f = Math.sin(this.flying * 30)
      l.set(0.56, 1.08 + f * 0.36, 0.02); r.set(-0.56, 1.08 + f * 0.36, 0.02)
      raiseL = raiseR = 1; speed = 40; spread = 0.45; jaw = 0.6 + Math.sin(this.flying * 24) * 0.22; lidUp = -0.1; lidLow = 0; angry = -0.4; nod = -0.1; lean = 0.3; kick = Math.sin(this.flying * 26) * 1.1; saccade = 4; fan = 0.35
      if (Math.random() < dt * 9) this.shed = 1
    }
    const e = (k: number) => 1 - Math.exp(-dt * k)
    // Gefieder: angelegt vor Angst, gesträubt beim Aufplustern, Jubeln und Schreck
    this.air.time.value = p
    this.air.lift.value = this.ruffle.step(this.hit || this.flying ? 0.7 : m === 'cheer' ? 0.35 : m === 'nervous' || m === 'sad' ? -0.06 : Math.max(0, big - 1) * 7, dt)
    // Der Pleitegeier guckt immer etwas müde auf fremde Chips
    if (this.kind === GEIER && (m === 'idle' || m === 'think')) { lidUp += 0.22; nod += 0.08 }
    // Der Schuhschnabel starrt grimmig
    if (this.kind === SCHUH && (m === 'idle' || m === 'think')) { lidUp += 0.2; angry = Math.max(angry, 0.45) }

    // Körper: Hüpfen, Stauchen, Atmen, Zittern
    const y = this.hop.step(bob, dt)
    const sq = this.squash.step(0, dt) * 0.09 + Math.sin(p * 1.8) * 0.007 + (y - bob) * 0.12
    const cb = this.body.scale
    const g = (cb.y + (big - cb.y) * e(9))
    cb.set(g * (1 - sq * 0.6), g * (1 + sq), g * (1 - sq * 0.6))
    this.body.position.set(Math.sin(p * 71) * 0.004 * shiver, Math.max(-0.03, y) + (1 - g) * 0.5, Math.cos(p * 63) * 0.003 * shiver)
    this.body.rotation.x += (lean - this.body.rotation.x) * e(8)
    this.body.rotation.z += (Math.sin(p * 0.7) * 0.02 + sway - this.body.rotation.z) * e(5)
    this.L.goal.copy(l); this.R.goal.copy(r)
    this.L.spread = this.R.spread = spread
    this.lift.l += (raiseL - this.lift.l) * e(14); this.lift.r += (raiseR - this.lift.r) * e(14)
    this.L.step(dt, speed, this.lift.l); this.R.step(dt, speed, this.lift.r)
    // Der Gegenstand sitzt genau im Griff und kippt nicht mit der Hand mit
    if (holding) {
      const h = own!, w = h.right ? this.R : this.L
      this.prop.quaternion.slerp(new T.Quaternion().setFromEuler(turn), e(26))
      const off = v(...(h.off ?? [0, 0, 0]))
      this.prop.position.copy(w.hand.position).add(off)
      if (h.rod) this.prop.position.addScaledVector(w.normal, 0.05)
      else this.prop.position.y += 0.042
    }
    if (flask && flask.parent === this.body) { flask.position.copy(this.R.hand.position).addScaledVector(this.R.normal, 0.075); flask.rotation.set(0, 0, 0) }
    if (this.towel) { const d = v(0, -1, 0).applyQuaternion(this.R.arm.quaternion.clone().invert()); this.towel.rotation.y = Math.atan2(d.x, d.z) }
    if (this.mug && mug) {
      const p2 = this.R.hand.position.clone().addScaledVector(this.R.normal, 0.075)
      this.mug.position.copy(this.mug.parent!.worldToLocal(this.body.localToWorld(p2)).add(v(0, -0.065, 0)))
    }
    this.legs.forEach((x, i) => { x.rotation.x += ((i ? kick : -kick) - 0.12 - x.rotation.x) * e(16) })

    if (this.gun?.visible) {
      const k = this.kickback.step(0, dt)
      if (this.kind === SHERIFF) {
        const blow = this.smokeT > 1.5 && this.smokeT < 7, spin = this.drawT < 0.85 ? (1 - Math.pow(1 - this.drawT / 0.85, 2)) * Math.PI * 6 : 0
        this.aimX += ((blow ? -1.35 : 0) - this.aimX) * e(10)
        this.gun.scale.setScalar(this.gun.scale.x + (0.72 - this.gun.scale.x) * e(14))
        const hand = this.body.worldToLocal(this.handWorld())
        this.gun.position.set(hand.x + 0.005, hand.y + 0.075 + k * 0.05, hand.z + 0.06 - k * 0.05)
        this.gun.rotation.x = this.aimX - spin - Math.max(-0.1, k) * 1.5
        this.hammer.rotation.x += (this.cocked * -0.85 - this.hammer.rotation.x) * e(this.cocked ? 14 : 60)
        this.drum.rotation.z += (this.turnTo - this.drum.rotation.z) * e(11)
      } else {
      this.gun.scale.setScalar(this.gun.scale.x + ((this.kind >= BANK && this.kind <= CROUPIER ? 0.78 : 1) - this.gun.scale.x) * e(12))
      this.gun.position.set(-0.1, 0.96 - (this.kind === PELIKAN ? 0.15 : this.kind === KIWI ? 0.08 : 0) + k * 0.1, 0.3 - k * 0.16)
      this.gun.rotation.x = -k * 0.7
      }
    }

    // Vogelkopf: ruckt von Blickpunkt zu Blickpunkt, hält still, ruckt weiter
    this.root.updateWorldMatrix(true, false)
    const local = this.body.worldToLocal(this.look.clone()).sub(this.neck.position)
    const yaw = T.MathUtils.clamp(Math.atan2(local.x, Math.max(0.05, local.z)), -1.25, 1.25), pitch = T.MathUtils.clamp(-Math.atan2(local.y - this.head.position.y, Math.hypot(local.x, local.z)), -0.45, 0.5)
    this.goal.next -= dt * Math.max(0.6, saccade)
    const look = gaze as { yaw?: number; pitch?: number } | null
    if (look) this.goal = { yaw: look.yaw ?? this.goal.yaw, pitch: look.pitch ?? this.goal.pitch, tilt: this.goal.tilt * 0.9, next: 0.15 }
    else if (this.goal.next < 0 || Math.abs(yaw - this.goal.yaw) > 0.7) {
      const j = m === 'think' ? 0.4 : saccade > 1 ? 0.35 : 0.1
      this.goal = { yaw: yaw + (saccade ? (Math.random() - 0.5) * j * 2 : 0), pitch: pitch + (saccade ? (Math.random() - 0.5) * j * 0.6 : 0) - (m === 'think' ? 0.12 : 0), tilt: saccade ? (Math.random() - 0.5) * 0.42 : 0, next: 0.5 + Math.random() * 1.5 }
    }
    this.yaw += (this.goal.yaw - this.yaw) * e(15)
    this.pitch += (this.goal.pitch + nod - this.pitch) * e(11)
    this.tilt += (this.goal.tilt + roll - this.tilt) * e(12)
    // Eulen können das: voller Kreis beim Jubeln
    if (this.kind === EULE && m === 'cheer') this.spin += dt * 9
    else if (this.spin) { const full = Math.ceil(this.spin / 6.2832) * 6.2832; this.spin += (full - this.spin) * e(9); if (full - this.spin < 0.01) this.spin = 0 }
    const long = LONG.includes(this.kind)
    this.neck.rotation.set(long ? this.pitch * 0.35 + lean * 0.4 + (m === 'sad' ? 0.35 : 0) : 0, long ? this.yaw * 0.5 : 0, long ? this.tilt * 0.6 + Math.sin(p * 1.1) * 0.05 + (m === 'cheer' ? Math.sin(s * 11) * 0.3 : 0) : 0)
    this.head.rotation.set(this.pitch * (long ? 0.75 : 1) - lean * 0.6, this.yaw * (long ? 0.5 : 1) + this.spin, this.tilt * (long ? 0.5 : 1), 'YXZ')

    // Kopfschmuck und Kehllappen schwingen nach
    const vy = (this.yaw - this.prev.yaw) / dt, vp = (this.pitch - this.prev.pitch) / dt
    this.prev = { yaw: this.yaw, pitch: this.pitch }
    const wz = this.wobZ.step(T.MathUtils.clamp(vy * 0.08, -0.5, 0.5), dt), wx = this.wobX.step(T.MathUtils.clamp(-vp * 0.07 - (y - bob) * 2.5, -0.5, 0.5), dt)
    // Der Kakadu stellt die Haube auf, sobald es spannend wird
    this.hood += ((this.kind !== KAKADU ? 0 : m === 'idle' || m === 'sad' ? -0.75 : 0.12) - this.hood) * e(10)
    this.crest.rotation.set(this.hood + wx + hatTip + (m === 'sad' && s > 0.5 ? -0.5 : 0) + (m === 'nervous' ? 0.15 : 0), 0, wz)
    this.crest.scale.y += ((m === 'cheer' || this.flying ? 1.25 : m === 'sad' ? 0.75 : 1) - this.crest.scale.y) * e(8)
    this.dangle.rotation.set(wx * 1.4 - this.pitch * 0.7, 0, wz * 1.5)
    this.jaw.rotation.x += (Math.max(0, jaw) * (this.kind === TUKAN ? 0.6 : 0.85) - this.jaw.rotation.x) * e(28)

    this.fanOpen += (fan - this.fanOpen) * e(m === 'cheer' ? 7 : 4)
    this.fan.forEach((f, i) => {
      const a = (i - 6) / 6
      f.rotation.set(-0.16 - (1 - this.fanOpen) * 0.42 + Math.sin(p * 18 + i) * 0.012 * this.fanOpen, 0, -a * (0.2 + this.fanOpen * 1.42))
      f.scale.setScalar(0.74 + this.fanOpen * 0.4)
    })

    // Augen
    if (!this.still) this.blink -= dt
    if (this.blink < -0.12) this.blink = Math.random() < 0.2 ? 0.14 : 1.4 + Math.random() * 3.4
    const closed = shut || this.blink < 0
    const px = T.MathUtils.clamp(((look?.yaw ?? yaw) - this.yaw) * 0.9, -0.42, 0.42) + (m === 'think' ? Math.sin(p * 1.3) * 0.38 : 0), py = T.MathUtils.clamp((pitch - this.pitch) * 0.7, -0.32, 0.32) - (m === 'think' ? 0.34 : 0)
    const ps = this.bit?.kind === 'gasp' ? 0.55 : this.bit?.kind === 'spark' ? 1.2 : m === 'nervous' || this.flying ? 0.62 : m === 'cheer' || m === 'wave' ? 1.14 : 1
    this.eyes.forEach((x, i) => {
      const sd = i ? 1 : -1
      x.ball.rotation.set(x.ball.rotation.x + (py - x.ball.rotation.x) * e(22), x.ball.rotation.y + (px - sd * 0.1 - x.ball.rotation.y) * e(22), 0)
      const pz = x.pupil.scale.x + (ps - x.pupil.scale.x) * e(12)
      x.pupil.scale.set(pz, pz, 1)
      // Lider sind Halbkugeln: 0 = offen (nach hinten gedreht), 1.57 = zu
      const a = -0.95 + (closed ? 1.5 : lidUp), b = Math.PI + 0.98 - (closed ? 0.85 : lidLow)
      x.up.rotation.x += (a - x.up.rotation.x) * e(34)
      x.up.rotation.z += (sd * angry * 0.55 - x.up.rotation.z) * e(14)
      if (x.low.rotation.x === 0) x.low.rotation.x = b
      x.low.rotation.x += (b - x.low.rotation.x) * e(30)
    })
  }
  private lift = { l: 0, r: 0 }
  /** Molotow in der Hand, Sekunden Gezappel (es brennt!), Feuerwehr spritzt gerade */
  carry: T.Object3D | null = null
  panic = 0
  spraying = false
  hold(o: T.Object3D | null) { this.carry = o; if (o) { this.bit = null; this.body.add(o) } }
  private swing = 0
  private towel: T.Group | null = null
  /** Hier soll die Bühne ein Rauchwölkchen setzen */
  fume: V | null = null
  private aimX = 0
}
