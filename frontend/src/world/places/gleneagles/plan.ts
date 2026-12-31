import type { Ground } from '../kit/land/survey'
import { toMap } from './axes'

/** The height of the ground at a spot of the hotel's own plan. */
export type Plan = (u: number, v: number) => number

export const planOf = (ground: Ground): Plan => (u, v) => ground(...toMap(u, v))
