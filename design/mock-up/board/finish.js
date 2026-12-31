// The game's own finishing passes: soft shade, glow round lamps, smoothing and grade.
import { composeFinish } from '@game/scene/effects/composeFinish'

/** Returns { composer, resize(width, height, pixelRatio, over), dispose }. Draw with composer.render(). */
export const createFinish = (renderer, scene, camera, { ao = 'soft', bloom = 'soft' } = {}) =>
  composeFinish(renderer, scene, camera, { ao, bloom, antialias: 'smaa', oversample: 1, lighting: 'full', samples: 4 })
