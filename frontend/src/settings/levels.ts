export const LEVELS = ['low', 'medium', 'high', 'ultra'] as const
export type Level = (typeof LEVELS)[number]
export type Quality = 'auto' | Level

/** The level `by` steps away, held within the range. */
export const stepLevel = (level: Level, by: number): Level =>
  LEVELS[Math.min(LEVELS.length - 1, Math.max(0, LEVELS.indexOf(level) + by))]
