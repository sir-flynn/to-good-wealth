import type { Finesse } from './kit/plants/crowns'

/** How finely a place is made and drawn. Settings choose one; nothing else asks which level is on. */
export interface PlaceDetail {
  /** The trees close to the building, near it, and far off. */
  crowns: { close: Finesse; near: Finesse; far: Finesse }
  /** What the first two turn into when they are seen from the air. */
  plain: Finesse
  /** How many of the survey's trees are planted. */
  trees: number
  /** How many of the trees more than 340 m from the building are drawn while the camera moves. */
  movingTrees: number
  /** People, cars and flower beds are drawn from nearer than this, in metres. */
  detailWithin: number
  /** The small blocks under the eaves, the sills and the chimney pots. */
  mouldings: boolean
  /** Benches, flowers, tufts on the hedges, parked cars and guests, and clipped trees with every leaf. Lamps are always there. */
  garden: 'whole' | 'plain'
  /** One line in so many of the survey's grid is drawn beyond the gardens. */
  ground: 1 | 2 | 3
  /** The side of the two painted plans of the ground, in dots. */
  plan: 1024 | 2048 | 3072
  /** The side of the picture the shadows are kept in. */
  shadows: false | 1024 | 2048 | 3072
}

/** Everything, as it was approved. */
export const WHOLE: PlaceDetail = {
  crowns: { close: 2, near: 1, far: 0 }, plain: 0, trees: 1, movingTrees: 1, detailWithin: Infinity, mouldings: true, garden: 'whole', ground: 1, plan: 3072, shadows: 3072,
}

const LIGHT: PlaceDetail = {
  crowns: { close: 1, near: 0, far: 'sketch' }, plain: 'sketch', trees: 0.6, movingTrees: 0.8, detailWithin: 400, mouldings: false, garden: 'plain', ground: 2, plan: 1024, shadows: 1024,
}

/** What each level of quality draws. High and Ultra are as approved, but that High keeps its shadows in a smaller picture. */
export const DETAILS = {
  low: { ...LIGHT, crowns: { close: 0, near: 'sketch', far: 'sketch' }, trees: 0.21, movingTrees: 1, ground: 3, shadows: false },
  phone: LIGHT,
  medium: { ...WHOLE, movingTrees: 0.5, detailWithin: 650, shadows: 2048 },
  high: { ...WHOLE, shadows: 2048 },
  ultra: WHOLE,
} satisfies Record<string, PlaceDetail>
export type DetailName = keyof typeof DETAILS
