import type { Making } from '../about'
import { GARDENS, GOLF, paintGrounds } from './grounds'
import { buildModel } from './model'

export const making: Making = { build: buildModel, middle: [30, 90], near: GARDENS, far: GOLF, paint: paintGrounds }
