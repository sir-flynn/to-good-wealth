import type { Country } from '../kind'
import { swell } from './land'

/** Great smooth swells far off, higher the farther they are. Nobody has measured them. */
const FAR = ([[7, 3400, 1100, 130, 2.6], [9, 6800, 2000, 260, 2.9]] as const).flatMap(([many, far, reach, high, first]) => Array.from({ length: many }, (_, i) => {
  const a = first + i / many * Math.PI * 2
  return [Math.sin(a) * far, Math.cos(a) * far, reach, high * (1 + 0.38 * Math.sin(a))] as const
}))

/** Land made up for the studio, beyond what land.ts shapes itself. */
export const country: Country = { height: (x, z) => FAR.reduce((sum, each) => sum + swell(x, z, each), 0), colour: '#7f8c52' }
