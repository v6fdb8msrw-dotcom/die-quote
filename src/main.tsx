import '@fontsource-variable/manrope'
import '@fontsource-variable/bricolage-grotesque'
import { MotionConfig } from 'motion/react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const q = new URLSearchParams(location.search)
const join = q.get('join')
// Wer die App am Handy öffnet, will meist mitspielen und nicht den Fernseher starten
const ask = !join && !q.has('tv') && !q.has('bots') && matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600
// Spielcode muss feststehen, bevor der QR-Code gezeichnet wird
if (!join && !ask) (await import('./host')).boot()
// Handys laden die 3D-Grafik nicht mit
const View = ask ? (await import('./Phone')).Start : join ? (await import('./Phone')).Phone : (await import('./Tv')).Tv
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user"><View code={join?.toUpperCase() ?? ''} /></MotionConfig>,
)
