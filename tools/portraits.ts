import * as T from 'three'
import { Figure } from '../src/pub/figures'
/** Rendert die Pechvögel freigestellt. Aufruf: node tools/portraits.mjs bei laufendem Dev-Server */
export function portrait(kind: number) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  r.setSize(480, 480)
  r.toneMapping = T.ACESFilmicToneMapping
  r.toneMappingExposure = 1.1
  r.shadowMap.enabled = true
  const s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 20)
  const key = new T.DirectionalLight('#ffe6c4', 3.4), rim = new T.DirectionalLight('#9cc4ff', 2.2)
  key.position.set(1.6, 3, 3); rim.position.set(-2.4, 2, -1.8)
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.02; key.shadow.radius = 4
  key.target.position.set(0, 1, 0)
  s.add(key, key.target, rim, new T.HemisphereLight('#fff4e0', '#b07a50', 1.7))
  const f = new Figure(kind)
  s.add(f.root)
  f.still = true
  // Lange Schnäbel sieht man nur leicht von der Seite
  f.look.set([17, 33, 36, 38, 32].includes(kind) ? 3.2 : 0.25, 1.5, 4)
  const tall = [5, 15, 31, 38, 39].includes(kind), wide = kind === 4
  for (let i = 0; i < 160; i++) f.update(1 / 60, i / 60)
  if (wide) { f.set('cheer'); for (let i = 0; i < 60; i++) f.update(1 / 60, 3 + i / 60) }
  cam.position.set(0.75, tall ? 1.5 : 1.42, wide || kind === 41 ? 5 : kind === 8 || kind === 18 || kind === 21 || (kind >= 22 && kind <= 30) || kind === 32 || kind >= 40 || kind === 37 ? 4.1 : tall ? 3.9 : 3.5)
  cam.lookAt(0.02, wide ? 1.2 : tall ? 1.28 : 1.2, 0)
  // Der Lichtkegel der Elster würde am Bildrand abgeschnitten
  s.traverse((o) => { if (o instanceof T.Mesh && o.material.blending === T.AdditiveBlending && o.material.vertexColors) o.visible = false })
  r.render(s, cam)
  const url = r.domElement.toDataURL('image/webp', 0.9)
  r.dispose(); r.forceContextLoss()
  return url
}
