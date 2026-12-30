/** Kleine, selbst erzeugte Klänge (keine Dateien, keine Rechtefragen). */
let ctx: AudioContext | null = null
let muted = false
try {
  muted = localStorage.getItem('diequote.mute') === '1'
} catch { /* egal */ }
export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  try {
    localStorage.setItem('diequote.mute', m ? '1' : '0')
  } catch { /* egal */ }
}
/** Browser erlauben Ton erst nach einem Klick. */
export function unlock() {
  ctx ??= new AudioContext()
  void ctx.resume()
}
function tone(f: number, at: number, len: number, vol = 0.08, type: OscillatorType = 'sine') {
  if (muted || !ctx || ctx.state !== 'running') return
  const t = ctx.currentTime + at
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = f
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + len + 0.02)
}
/** Tonchip auf Tonchip: kurzer, heller Doppelklick */
const clink = (at: number) => {
  const f = 2600 + Math.random() * 1400
  tone(f, at, 0.05, 0.035, 'triangle')
  tone(f * 1.51, at + 0.004, 0.03, 0.02, 'triangle')
}
/** Rauschen durch einen Tiefpass: Knall, Einschenken */
function noise(at: number, len: number, vol: number, from: number, to: number) {
  if (muted || !ctx || ctx.state !== 'running') return
  const t = ctx.currentTime + at
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = b
  f.type = 'lowpass'
  f.frequency.setValueAtTime(from, t)
  f.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  s.connect(f).connect(g).connect(ctx.destination)
  s.start(t)
}
export const sfx = {
  pump: () => { noise(0, 0.07, 0.25, 5000, 1800); tone(240, 0, 0.05, 0.05, 'square'); noise(0.2, 0.09, 0.3, 4200, 1200); tone(170, 0.2, 0.06, 0.06, 'square') },
  bang: () => { noise(0, 0.9, 0.6, 7000, 120); noise(0.02, 0.25, 0.4, 2500, 300); tone(62, 0, 0.5, 0.35); tone(41, 0.02, 0.7, 0.25) },
  // Revolver: am Finger drehen, Hahn spannen, peitschender Schuss, Kugel zischt
  twirl: () => { for (let i = 0; i < 7; i++) noise(i * 0.085, 0.05, 0.1 + i * 0.012, 2600, 900) },
  cock: () => { noise(0, 0.03, 0.28, 7000, 3000); tone(1250, 0, 0.03, 0.06, 'square'); noise(0.11, 0.04, 0.34, 5200, 1800); tone(640, 0.11, 0.05, 0.07, 'square') },
  revolver: () => { noise(0, 0.09, 0.7, 12000, 2500); noise(0.01, 0.7, 0.45, 5200, 160); tone(95, 0, 0.28, 0.32); for (let i = 1; i < 4; i++) noise(i * 0.17, 0.35, 0.1 / i, 1800, 200) },
  whizz: () => { noise(0, 0.5, 0.12, 9000, 1500); tone(1900, 0, 0.1, 0.02) },
  // Dynamit: plumpst auf den Tisch, Streichholz und Lunte zischen, fliegt, knistert, explodiert
  step: () => { noise(0, 0.07, 0.16, 520, 120); tone(82, 0, 0.09, 0.12) },
  thud: () => { noise(0, 0.12, 0.35, 900, 90); tone(120, 0, 0.14, 0.2) },
  pin: () => { noise(0, 0.12, 0.2, 9000, 2500); noise(0.14, 1.3, 0.11, 12000, 5000) },
  toss: () => noise(0, 0.22, 0.14, 700, 2600),
  beep: () => { tone(980, 0, 0.035, 0.06, 'square'); for (let i = 0; i < 4; i++) noise(Math.random() * 0.25, 0.02 + Math.random() * 0.05, 0.07, 12000, 4000) },
  boom: () => { noise(0, 2.2, 0.85, 4200, 45); noise(0.03, 0.5, 0.5, 9000, 400); tone(52, 0, 1.2, 0.4); tone(34, 0.03, 1.6, 0.35); for (let i = 0; i < 10; i++) clink(0.7 + Math.random() * 1.3) },
  // Fensterscheibe birst: Schlag, helles Splittern, nachrieselnde Scherben
  smash: () => { noise(0, 0.3, 0.6, 3500, 300); noise(0.01, 0.9, 0.55, 14000, 5000); tone(75, 0, 0.3, 0.25); for (let i = 0; i < 26; i++) clink(0.02 + Math.random() ** 2 * 1.5) },
  // Molotow: Glas splittert, das Feuer faucht auf; später zischt das Löschwasser
  ignite: () => { for (let i = 0; i < 9; i++) clink(i * 0.035 + Math.random() * 0.05); noise(0, 0.15, 0.4, 9000, 3000); noise(0.08, 1.5, 0.5, 350, 2600); noise(0.5, 2.2, 0.16, 2400, 500) },
  hiss: () => { noise(0, 3, 0.3, 5200, 4200); noise(0.4, 3.2, 0.16, 11000, 6000) },
  cash: () => { noise(0, 0.06, 0.15, 6000, 3000); [1568, 2093].forEach((f, i) => tone(f, 0.08 + i * 0.07, 0.7, 0.05)) },
  don: () => [[110, 0], [131, 0.42], [156, 0.84], [104, 1.26]].forEach(([f, at]) => { tone(f, at, 0.9, 0.1, 'triangle'); tone(f * 1.5, at, 0.7, 0.03) }),
  click: () => { noise(0, 0.03, 0.3, 6000, 2500); tone(900, 0, 0.04, 0.05, 'square') },
  sheriff: () => [[587, 0, 0.16], [784, 0.17, 0.16], [587, 0.34, 0.16], [880, 0.51, 0.7], [698, 1.3, 0.16], [587, 1.47, 0.9]].forEach(([f, at, d]) => { tone(f, at, d + 0.1, 0.07); tone(f / 4, at, d, 0.05, 'triangle') }),
  pour: () => { noise(0, 0.8, 0.07, 1400, 3200); clink(0.85); clink(0.9) },
  punch: () => { noise(0, 0.09, 0.4, 2600, 200); tone(110, 0, 0.1, 0.22) },
  // Überraschungen: Martinshorn, Richterhammer, Ringglocke, Käfig, Zauber, Schleichen, Abpraller
  siren: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 587 : 440, i * 0.42, 0.44, 0.05, 'triangle') },
  gavel: () => { noise(0, 0.07, 0.5, 2200, 250); tone(190, 0, 0.12, 0.28); tone(95, 0, 0.18, 0.2) },
  gong: () => { [830, 1245, 2080].forEach((f, i) => tone(f, 0, 1.3 - i * 0.3, 0.07 / (i + 1))); noise(0, 0.04, 0.15, 8000, 3000) },
  clang: () => { noise(0, 0.25, 0.4, 5000, 500); [220, 347, 523, 911].forEach((f, i) => tone(f, i * 0.006, 1.1 - i * 0.15, 0.08, 'triangle')) },
  magic: () => [659, 831, 988, 1319, 1661].forEach((f, i) => tone(f, i * 0.09, 0.9, 0.035)),
  sneak: () => [[196, 0], [233, 0.3], [220, 0.6], [185, 0.9], [196, 1.2]].forEach(([f, at]) => tone(f, at, 0.14, 0.09, 'triangle')),
  bells: () => [[784, 0], [659, 0.32], [587, 0.64], [392, 0.96], [784, 1.5], [587, 1.82], [659, 2.14], [784, 2.46]].forEach(([f, at]) => { tone(f, at, 1.3, 0.055); tone(f * 2.01, at, 0.6, 0.02) }),
  ticking: () => { for (let i = 0; i < 8; i++) noise(i * 0.24, 0.02, 0.22, i % 2 ? 5200 : 3800, 1800) },
  squawk: () => { for (const at of [0, 0.24, 0.62]) { noise(at, 0.17, 0.22, 5200, 1700); tone(860, at, 0.09, 0.07, 'sawtooth'); tone(610, at + 0.08, 0.1, 0.07, 'sawtooth') } },
  chirp: () => { for (const [at, f] of [[0, 3100], [0.13, 3500], [0.24, 2900], [0.5, 3300], [0.61, 3800]]) { tone(f, at, 0.07, 0.05, 'triangle'); tone(f * 1.25, at + 0.03, 0.05, 0.03) } },
  ding: () => { tone(2093, 0, 0.7, 0.08); tone(3136, 0.01, 0.4, 0.04) },
  // Casino: Tisch ploppt auf, Kugel klackert, Karte gleitet
  pop: () => { tone(180, 0, 0.1, 0.14); tone(420, 0.05, 0.12, 0.1); noise(0, 0.2, 0.12, 2400, 500) },
  rattle: () => { noise(0, 0.025, 0.1, 7000, 3500); tone(2100 + Math.random() * 500, 0, 0.025, 0.02, 'triangle') },
  card: () => noise(0, 0.1, 0.13, 6500, 1800),
  /** Rundenstart: tiefer Schlag, dann ein Akkord */
  round: () => { tone(65, 0, 1.4, 0.22); noise(0, 0.5, 0.1, 900, 80); [196, 294, 392].forEach((f, i) => tone(f, 0.35 + i * 0.1, 1.6, 0.045, 'triangle')) },
  roll: () => { for (let i = 0; i < 9; i++) clink(i * 0.07); [262, 392, 523].forEach((f, i) => tone(f, 0.45 + i * 0.09, 0.5, 0.05)) },
  clink: () => clink(0),
  chips: () => [0.32, 0.38, 0.43, 0.5].forEach(clink),
  join: () => [523, 784].forEach((f, i) => tone(f, i * 0.09, 0.3, 0.06)),
  buzz: () => tone(196, 0, 0.35, 0.1, 'square'),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.5, 0.06)),
  wrong: () => [311, 233].forEach((f, i) => tone(f, i * 0.17, 0.45, 0.08, 'triangle')),
  title: () => [392, 587].forEach((f, i) => tone(f, i * 0.12, 0.5, 0.05)),
  tick: () => tone(1100, 0, 0.04, 0.03),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.9, 0.06)),
}
