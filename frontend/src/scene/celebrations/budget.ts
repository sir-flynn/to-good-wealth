import type { Preset } from '../../settings/quality'
import type { Level } from '../../settings/levels'

export interface Budget {
  /** Sparks in one firework. Everything else is a share of it. */
  shell: number
  /** The most sparks alive at once: some nine fireworks and what they shed. */
  room: number
}

const SHELL: Record<Level, number> = { low: 30, medium: 52, high: 96, ultra: 150 }

export const budgetFor = (level: Level): Budget => ({ shell: SHELL[level], room: SHELL[level] * 16 })

/** Without a mirror in the water, the sparks are drawn a second time as their own reflection. */
export const needsReflection = ({ reflections }: Preset) => reflections !== 'planar'
