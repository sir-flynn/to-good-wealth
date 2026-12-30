import type { Level } from './levels'

export const LEVEL_NAMES: Record<Level, string> = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }

export const HEAT_NOTE = 'A finer picture makes a computer work harder and run hotter. If yours gets hot, choose Medium or Low.'

export const LEVEL_NOTES: Record<Level, string> = {
  low: 'No shadows or reflections. Best for older laptops and phones.',
  medium: 'Soft shadows and simple reflections.',
  high: 'Full reflections, finer shadows and glowing lamps.',
  ultra: 'The finest picture we can draw: crisper edges, clearer reflections and richer light. Needs a powerful graphics card.',
}
