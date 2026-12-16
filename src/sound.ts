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
export const sfx = {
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
