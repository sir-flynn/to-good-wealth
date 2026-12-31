import type { Character } from '../../../src/scene/town/describe'
import type { Boat, Street } from '../../../src/scene/town/plans/plan'
import type { Rank } from '../../../src/scene/town/weights'
import type { Spot } from '../../../src/scene/town/kit/sums'
import type { Field } from './land'
import type { Plot } from './rows'

/** A plan as somebody draws it, before it is checked, measured and written down in whole centimetres. */
export interface Sketch {
  character: Character
  name: string
  seed: number
  field: Field
  /** Above nothing where the edge of the land is a built quay. */
  stone: Field
  ground: Field
  streets: Street[]
  squares?: { edge: Spot[]; from: Rank }[]
  lawns?: Spot[][]
  blocks: Plot[]
  /** How many small houses may move in beside the streets, when it is not the usual number. */
  folk?: number
  home: Plot
  old: Plot[]
  landmark: Plot
  works: Record<string, SketchedWork>
  lamps?: { at: Spot; from: Rank }[]
  boats: Boat[]
  piers?: { a: Spot; b: Spot; from: Rank }[]
  bridges?: { a: Spot; b: Spot; from: Rank }[]
  flag: Spot
  stalls?: Spot[]
  /** Open ground to be left without trees. */
  open?: Spot[][]
  trees?: number
}
/** Something that stands on a plot, or is drawn along a line; `over` lets it cross streets or water. */
export type SketchedWork = { plot: Plot } | { line: Spot[]; wide: number; high?: number; over?: true }

export const street = (line: Spot[], wide: number, kind: Street['kind'] = 'street', from: Rank = 'hamlet'): Street => ({ line, wide, kind, from })
export const boat = (kind: Boat['kind'], x: number, z: number, turn: number, from: Rank = 'hamlet'): Boat => ({ kind, at: [x, z], turn: (turn * Math.PI) / 180, from })
