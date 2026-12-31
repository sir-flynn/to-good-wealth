import type { DetailName } from '../places/detail'
import { CLOSE_WOVEN, LOOSE_WOVEN } from '../planet/sheet'
import type { Fineness } from './outing'

/**
 * How finely each level draws the way. The little shimmer that the building has as the camera comes near is very fine detail crossing the dots
 * of the picture, so `moving` is what was approved, and more dots or a smoother that is stronger would take it away.
 */
export const FINENESS: Record<DetailName, Fineness> = {
  low: { moving: 5e5, resting: 1e6, over: 0.85, weave: LOOSE_WOVEN },
  phone: { moving: 5e5, resting: 1e6, over: 0.7, weave: LOOSE_WOVEN },
  medium: { moving: 6e5, resting: 2.1e6, over: 0.85, weave: CLOSE_WOVEN },
  high: { moving: 6e5, resting: 2.1e6, over: 0.85, weave: CLOSE_WOVEN },
  ultra: { moving: 9e5, resting: 3.2e6, over: 0.85, weave: CLOSE_WOVEN },
}
