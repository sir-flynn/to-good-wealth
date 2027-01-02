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
  /** The most triangles of a whole place: see plain/fewer.ts for what gives way where a map has too much. */
  triangles: number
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
  /** In places built by hand on the ground of their packs: how many of its strong lamps light the walls, whether corners and the feet of walls darken softly, and the side of the picture that water mirrors, in dots. */
  pools: 2 | 4 | 6
  corners: boolean
  mirror: false | 512 | 1024
}

/** Everything. */
export const WHOLE: PlaceDetail = {
  crowns: { close: 2, near: 1, far: 0 }, plain: 0, trees: 1, movingTrees: 1, triangles: 824_000, detailWithin: Infinity, mouldings: true, garden: 'whole', ground: 1, plan: 3072, shadows: 3072, pools: 6, corners: true, mirror: 1024,
}

const LIGHT: PlaceDetail = {
  crowns: { close: 1, near: 0, far: 'sketch' }, plain: 'sketch', trees: 0.6, movingTrees: 0.8, triangles: 200_000, detailWithin: 400, mouldings: false, garden: 'plain', ground: 2, plan: 1024, shadows: 1024, pools: 2, corners: false, mirror: false,
}

/**
 * What each level of quality draws. High is Ultra but that it keeps its shadows in a smaller picture, has two strong lamps fewer, and its water mirrors
 * the sky alone. From Medium up every triangle of the hotel at Gleneagles is drawn that was approved. Its picture is no longer quite the approved one: firs,
 * broad trees and hedges have been drawn again since, the grass a little, its windows are steadier, and trees give way to a camera turned by hand.
 */
export const DETAILS = {
  low: { ...LIGHT, crowns: { close: 1, near: 'sketch', far: 'sketch' }, trees: 0.21, movingTrees: 1, triangles: 120_000, ground: 3, shadows: false },
  phone: LIGHT,
  medium: { ...WHOLE, movingTrees: 0.5, triangles: 500_000, detailWithin: 650, shadows: 2048, pools: 4, corners: false, mirror: false },
  high: { ...WHOLE, shadows: 2048, pools: 4, mirror: false },
  ultra: WHOLE,
} satisfies Record<string, PlaceDetail>
export type DetailName = keyof typeof DETAILS
