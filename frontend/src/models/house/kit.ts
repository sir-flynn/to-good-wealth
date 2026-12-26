import { box } from '../sculpt/box'
import type { BoxOptions, Span } from '../sculpt/box'
import type { Finish } from '../sculpt/finish'
import type { Sculptor } from '../sculpt/Sculptor'

export type Put = (x: Span, y: Span, z: Span, finish: Finish, options?: BoxOptions) => void

/** Adds boxes to one sculpture with a shared softened edge. */
export const boxes = (solid: Sculptor, bevel: number): Put => (x, y, z, finish, options) => box(solid, x, y, z, finish, { bevel, ...options })

/** Heights of the paving and of the finished floors. */
export const TERRACE = 0.34
export const LIVING = 0.36
export const UPSTAIRS = 1.64
