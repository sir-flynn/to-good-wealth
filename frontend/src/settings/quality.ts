import { compact, withLightMaps } from './compact'
import type { Level } from './levels'
import { hasLittleRoom, useSettings } from './store'

export { AutoQuality } from './AutoQuality'
export { LostContext } from './LostContext'
export { LowResolution } from './LowResolution'

export interface Preset {
  dpr: [min: number, max: number]
  /** The most pixels drawn along each side of one on the canvas, as far as the budget in `resolution.ts` goes. */
  oversample: 1 | 2
  /** The most samples that smooth the edges within each pixel drawn, where the graphics card has them. */
  samples: 4 | 8
  shadows: false | 1024 | 2048 | 4096
  /** Steps in which a dream, which stands beyond the shadows of the board, follows the light over the picture of itself from above to find its shade. */
  shade: 0 | 8 | 14 | 20
  reflections: 'none' | 'simple' | 'planar'
  /** Shade where things meet: from the picture at half size, or at its full size and with a finer eye. */
  ao: false | 'soft' | 'fine'
  antialias: 'none' | 'msaa' | 'smaa'
  particles: number
  detail: 'low' | 'high'
  /** For a dream across the water. The one being looked at always has `detail`. */
  distant: 'low' | 'high'
  /** The glow round lamps: a few wide blurs, or many small steps that stay steady as the camera moves. */
  bloom: false | 'soft' | 'fine'
  /** How closely stone, timber and water hold up to a look from nearby. */
  surface: 'plain' | 'fine' | 'finest'
  /** How finely the maps of the real world are painted. Settled once for each visit, and always light where memory is short. */
  maps: 'light' | 'fine'
  /** How finely places far from the board are drawn, and the way there: a name from `src/world/places/detail.ts`. */
  place: 'low' | 'phone' | 'medium' | 'high' | 'ultra'
  /** How finely the players' towns are drawn, from the board and close to: a name from `src/scene/town/draw/detail.ts`. */
  towns: Level
  /** How many sides the globe has all round when the camera comes close to it. From the table everybody's has 96. */
  globe: 96 | 256
  /** An open fire: a still glow, moving sheets of flame, those with sparks and light, or flames with depth. */
  fire: 'glow' | 'sheets' | 'lively' | 'deep'
  /** How a new building goes up in a town: in one piece, its walls and then its roof, or course by course with a bright edge. */
  arrival: 'whole' | 'parts' | 'courses'
  /** How the light behaves, from one sun and an even sky to everything the graphics card can manage. */
  lighting: 'simple' | 'soft' | 'full' | 'cinematic'
}

export const PRESETS: Record<Level, Preset> = {
  low: { dpr: [0.75, 1], oversample: 1, samples: 4, shadows: false, shade: 0, reflections: 'none', ao: false, antialias: 'none', particles: 0.25, detail: 'low', distant: 'low', bloom: false, surface: 'plain', maps: 'light', place: 'low', towns: 'low', globe: 96, fire: 'glow', arrival: 'whole', lighting: 'simple' },
  medium: { dpr: [1, 1.5], oversample: 1, samples: 4, shadows: 1024, shade: 8, reflections: 'simple', ao: false, antialias: 'msaa', particles: 0.6, detail: 'high', distant: 'low', bloom: false, surface: 'fine', maps: 'fine', place: 'medium', towns: 'medium', globe: 256, fire: 'sheets', arrival: 'parts', lighting: 'soft' },
  high: { dpr: [1, 1.5], oversample: 1, samples: 4, shadows: 2048, shade: 14, reflections: 'planar', ao: 'soft', antialias: 'smaa', particles: 1, detail: 'high', distant: 'high', bloom: 'soft', surface: 'fine', maps: 'fine', place: 'high', towns: 'high', globe: 256, fire: 'lively', arrival: 'courses', lighting: 'full' },
  ultra: { dpr: [1, 3], oversample: 2, samples: 8, shadows: 4096, shade: 20, reflections: 'planar', ao: 'fine', antialias: 'smaa', particles: 1, detail: 'high', distant: 'high', bloom: 'fine', surface: 'finest', maps: 'fine', place: 'ultra', towns: 'ultra', globe: 256, fire: 'deep', arrival: 'courses', lighting: 'cinematic' },
}

const { low, medium, high, ultra } = PRESETS
const FITTED = hasLittleRoom ? { low, medium: withLightMaps(medium), high: withLightMaps(high), ultra: withLightMaps(compact(ultra)) } : PRESETS

/** What the scene is drawn with, which follows the chosen level as soon as its textures are ready. */
export const useQuality = (): Preset => FITTED[useSettings((s) => s.drawnQuality)]
