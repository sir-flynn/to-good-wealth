import { PlaneGeometry } from 'three'
import type { Stand } from '../kit/parts'
import { fromGeometry, type Shape } from '../kit/shape'
import { FLAGPOLE } from './house/tower'

/** The Saltire that flies from the tower in the photographs. It is hung in the wind by its material. */
export const saltire = (): Shape => fromGeometry(new PlaneGeometry(2.9, 1.75, 12, 5).translate(1.5, 0, 0))
/** Where it is tied to its pole, and how the wind has turned it. */
export const FLAG: Stand = { at: [FLAGPOLE[0] + 0.05, 31.4, FLAGPOLE[1]], turn: 0.5 }
