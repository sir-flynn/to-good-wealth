import { type Camera, HalfFloatType, type PerspectiveCamera, type Scene, Vector2, type WebGLRenderer, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { Preset } from '../../settings/quality'
import { CrispPass } from './CrispPass'
import { feed } from './feed'
import { fetched, type Finishes } from './finishing'
import { compileFinishing } from './finishingShaders'
import { FineBloomPass } from './FineBloomPass'
import { gradeFor } from './gradeShader'
import { LightPass } from './light/LightPass'
import { OcclusionPass } from './OcclusionPass'
import { mostSamples } from './sampleLimit'
import { ScenePass } from './ScenePass'

const BLOOM = { strength: 0.18, radius: 0.55, threshold: 1 }

/** Fine shade is worked out for each pixel of the canvas, but no more finely than this: on a large screen the difference cannot be seen. */
const FINE_SHADE_ROWS = 1000

const glow = (kind: Exclude<Preset['bloom'], false>) =>
  kind === 'fine' ? new FineBloomPass(BLOOM.threshold) : new UnrealBloomPass(new Vector2(1, 1), BLOOM.strength, BLOOM.radius, BLOOM.threshold)

/** Everything done to the picture between drawing the scene and showing it. `fetchFinish` has to have settled for the level first. */
export function composeFinish(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, { ao, bloom, antialias, oversample, lighting, samples }: Finishes) {
  const composer = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }))
  const picture = new ScenePass(scene, camera, Boolean(ao), oversample > 1 ? Math.min(samples, mostSamples(gl)) : undefined)
  const crisp = oversample > 1 ? new CrispPass() : null
  const occlusion = ao ? new OcclusionPass(camera, ao) : null
  // light and distance are kept finer than a screen's own colours, which a few graphics cards cannot do
  const light = ao && lighting === 'cinematic' && gl.extensions.has('EXT_color_buffer_float') && new LightPass(camera, picture.target)
  const smoother = antialias === 'smaa' ? new fetched.Smoother!() : null
  const grade = new ShaderPass(gradeFor(lighting))
  const steps = [
    occlusion,
    light,
    bloom && glow(bloom),
    new OutputPass(),
    smoother,
    crisp,
    crisp ? feed(grade, crisp.target) : grade,
  ].filter(pass => pass !== false && pass !== null)
  composer.addPass(picture)
  steps.forEach((pass, i) => composer.addPass(i === 0 ? feed(pass, picture.target) : pass))

  return {
    composer,
    /** Draws a scene, which is another one while the next level is made ready, and finishes the picture. */
    draw(what: Scene, seconds: number) {
      picture.scene = what
      composer.render(seconds)
    },
    /** `ratio` is the canvas's pixels for each point of the page, and `over` how many are drawn along each side of one. */
    resize(width: number, height: number, ratio: number, over: number) {
      if (occlusion && ao === 'fine') occlusion.scale = Math.min(1, FINE_SHADE_ROWS / (height * ratio)) / over
      crisp?.setScreen(Math.floor(width * ratio), Math.floor(height * ratio))
      composer.setPixelRatio(ratio * over)
      composer.setSize(width, height)
    },
    /** Prepares the shaders of every pass. */
    compile: (seenBy: Camera, offScreen: WebGLRenderTarget, wanted: () => boolean) => compileFinishing(gl, composer.passes, seenBy, offScreen, wanted),
    /** Whether edges are smoothed once more at the end. The picture has been smoothed as it was drawn already. */
    smooth(on: boolean) { if (smoother) smoother.enabled = on },
    dispose() {
      composer.passes.forEach(pass => pass.dispose())
      composer.dispose()
    },
  }
}
