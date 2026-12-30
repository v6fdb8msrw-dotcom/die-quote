import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

/** Kinobild: Lampen, Feuer und Glanzlichter leuchten weich aus, dazu warme Farben und ein sanfter Randabfall. Auf schwachen Rechnern schaltet die Bühne es ab. */
export class Glow {
  on = true
  private comp: EffectComposer
  private bloom: UnrealBloomPass
  constructor(private gl: T.WebGLRenderer, private scene: T.Scene, private cam: T.Camera) {
    this.comp = new EffectComposer(gl, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }))
    this.bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.16, 0.45, 4)
    this.comp.addPass(new RenderPass(scene, cam))
    this.comp.addPass(this.bloom)
    // Farbstimmung gleich im letzten Schritt mitrechnen, das spart einen Durchgang
    const out = new OutputPass()
    out.material.fragmentShader = out.material.fragmentShader.replace(/}\s*$/, `
      vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(.3, .59, .11));
      c = mix(vec3(l), c, 1.1);                                              // kräftigere Farben
      c = mix(c * vec3(.96, .99, 1.05), c * vec3(1.015, 1., .985), smoothstep(.1, .7, l)); // kühle Schatten, warme Lichter
      c = mix(c, c * c * (3. - 2. * c), .22);                                 // etwas mehr Kontrast
      vec2 d = vUv - .5; gl_FragColor.rgb = c * (1. - dot(d, d) * .22);
    }`)
    this.comp.addPass(out)
  }
  size(w: number, h: number) {
    this.comp.setPixelRatio(this.gl.getPixelRatio())
    this.comp.setSize(w, h)
    // Der Schein ist ohnehin unscharf: ein Drittel der Auflösung reicht
    const k = this.gl.getPixelRatio() / 3
    this.bloom.setSize(w * k, h * k)
  }
  render() { if (this.on) this.comp.render(); else this.gl.render(this.scene, this.cam) }
  dispose() { this.comp.dispose(); this.bloom.dispose() }
}
