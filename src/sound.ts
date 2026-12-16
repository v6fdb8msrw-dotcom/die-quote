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
  cash: () => { noise(0, 0.06, 0.15, 6000, 3000); [1568, 2093].forEach((f, i) => tone(f, 0.08 + i * 0.07, 0.7, 0.05)) },
  don: () => [[110, 0], [131, 0.42], [156, 0.84], [104, 1.26]].forEach(([f, at]) => { tone(f, at, 0.9, 0.1, 'triangle'); tone(f * 1.5, at, 0.7, 0.03) }),
  click: () => { noise(0, 0.03, 0.3, 6000, 2500); tone(900, 0, 0.04, 0.05, 'square') },
  sheriff: () => [[587, 0, 0.16], [784, 0.17, 0.16], [587, 0.34, 0.16], [880, 0.51, 0.7], [698, 1.3, 0.16], [587, 1.47, 0.9]].forEach(([f, at, d]) => { tone(f, at, d + 0.1, 0.07); tone(f / 4, at, d, 0.05, 'triangle') }),
  pour: () => { noise(0, 0.8, 0.07, 1400, 3200); clink(0.85); clink(0.9) },
  hiccup: () => { tone(420, 0, 0.07, 0.07); tone(760, 0.07, 0.06, 0.06) },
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
