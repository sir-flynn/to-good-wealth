import type { ModelBuilder } from '../sculpt/model'
import { atSea } from './aqualotAtSea'

/** Aqualot as she is seen from the board: the same lines and lit decks, and nothing so small that it would glitter. It is the same on every level. */
export const buildAqualotAfar: ModelBuilder = (solid, glass) => atSea(solid, glass, 'far')
