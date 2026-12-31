import type { Site } from '../maps/site'
import type { PlaceDetail } from './detail'
import type { Pen, Square } from './kit/land/plan'
import type { Ground } from './kit/land/survey'
import type { Model } from './kit/parts'
import type { View } from './kit/view'
import type { Lit } from './light/light'
import type { Stood } from './plain/skyline'
import type { Front } from '../planet/planet'

/** How far a camera may be moved by hand about what it looks at. Degrees round from the south, degrees up, and metres. */
export interface Hand {
  round: readonly [from: number, to: number]
  up: readonly [from: number, to: number]
  away: readonly [from: number, to: number]
  /** The box that what it looks at stays in. */
  within: readonly [low: readonly [x: number, y: number, z: number], high: readonly [x: number, y: number, z: number]]
  /** It stays this far above the ground. */
  above: number
}

/** The part of a place the page needs. */
export interface About extends Lit {
  /** What it is called, and where in the world it is, in a few words. */
  name: string
  where: string
  /** What a visitor is told of how true it is, and that it has nothing to do with whoever owns the place. */
  told: string
  /** Its lit windows as they are seen from far above. */
  front: Front
  /** Where a journey ends. */
  door: View
  views: Record<string, View>
  hand: Hand
  /** How the building stands against the map, in radians. */
  turn: number
  /** The two paintings of its ground, and the spot about which they give way to the maps. */
  near: Square
  far: Square
  paintingMiddle: readonly [x: number, z: number]
  /** The height of its ground, for a camera that is moved by hand. */
  groundOf(site: Site): Ground
}

/** The part that is worked out in the worker. */
export interface Making {
  build(site: Site, detail: PlaceDetail): Model
  /** The spot its woods are cut into slices about. */
  middle: readonly [x: number, z: number]
  near: Square
  far: Square
  /** Paints what is laid out by hand over the near painting. */
  paint?(pen: Pen): void
  /** What the page has to be told of it, where only the pack says. */
  stood?: Stood
  /** Paints either square itself, in place of the usual painter, and may leave parts clear for the maps to show through. */
  plan?(pen: Pen, size: number, square: Square): void
}
