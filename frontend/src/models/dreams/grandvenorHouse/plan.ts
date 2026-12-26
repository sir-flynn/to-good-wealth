import type { Span } from '../../sculpt/box'

/** The house's own measurements, taken from photographs of each front. */
export const GROUND = 0.09
export const FRONT = -0.12
export const BACK = -0.98
export const HALF = 1.04
export const CORNICE = 0.9
export const PARAPET = 1.0
export const WING = { out: 1.27, z: [-0.86, -0.36] as Span, cornice: 0.84, parapet: 0.92 }

/** Sills and heights of the two floors of sash windows. */
export const LOWER = { y: 0.145, height: 0.25 }
export const UPPER = { y: 0.57, height: 0.235 }
