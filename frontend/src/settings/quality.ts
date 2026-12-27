import type { Level } from './levels'
import { useSettings } from './store'

export { AutoQuality } from './AutoQuality'
export { LowResolution } from './LowResolution'

export interface Preset {
  dpr: [min: number, max: number]
  shadows: false | 1024 | 2048 | 4096
  reflections: 'none' | 'simple' | 'planar'
  ao: boolean
  antialias: 'none' | 'msaa' | 'smaa'
  particles: number
  detail: 'low' | 'high'
  /** For a dream across the water. The one being looked at always has `detail`. */
  distant: 'low' | 'high'
  bloom: boolean
  /** How closely stone, timber and water hold up to a look from nearby. */
  surface: 'plain' | 'fine' | 'finest'
  /** An open fire: a still glow, moving sheets of flame, those with sparks and light, or flames with depth. */
  fire: 'glow' | 'sheets' | 'lively' | 'deep'
  /** How the light behaves, from one sun and an even sky to everything the graphics card can manage. */
  lighting: 'simple' | 'soft' | 'full' | 'cinematic'
}

export const PRESETS: Record<Level, Preset> = {
  low: { dpr: [0.75, 1], shadows: false, reflections: 'none', ao: false, antialias: 'none', particles: 0.25, detail: 'low', distant: 'low', bloom: false, surface: 'plain', fire: 'glow', lighting: 'simple' },
  medium: { dpr: [1, 1.5], shadows: 1024, reflections: 'simple', ao: false, antialias: 'msaa', particles: 0.6, detail: 'high', distant: 'low', bloom: false, surface: 'fine', fire: 'sheets', lighting: 'soft' },
  high: { dpr: [1, 1.5], shadows: 2048, reflections: 'planar', ao: true, antialias: 'smaa', particles: 1, detail: 'high', distant: 'high', bloom: true, surface: 'fine', fire: 'lively', lighting: 'full' },
  ultra: { dpr: [1, 3], shadows: 4096, reflections: 'planar', ao: true, antialias: 'smaa', particles: 1, detail: 'high', distant: 'high', bloom: true, surface: 'finest', fire: 'deep', lighting: 'cinematic' },
}

/** What the scene is drawn with, which follows the chosen level as soon as its textures are ready. */
export const useQuality = (): Preset => PRESETS[useSettings((s) => s.drawnQuality)]
