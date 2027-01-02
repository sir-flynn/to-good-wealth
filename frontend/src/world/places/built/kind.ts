import type { Material } from 'three'
import type { Lamp } from '../kit/lamps'
import type { Kit } from '../kit/building/Kit'
import type { Pen, Square } from '../kit/land/plan'
import type { Planted } from '../kit/land/planting'
import type { Group } from '../kit/people/gather'
import type { Collector } from '../kit/parts'
import type { Kind } from '../kit/plants/kinds'
import type { Random } from '../kit/random'
import type { Air } from '../light/hours'
import type { Wash } from '../kit/finishes/rich'
import type { Given, Own } from '../kit/finishes'
import type { LandLook, TownLook } from '../plain/told'
import type { Sort } from '../kit/land/planting'
import type { WaterLook } from '../kit/finishes/things'
import type { PlaceDetail } from '../detail'

// What a place built by hand is, in its folder built/<id>/. Metres everywhere. A place has axes of its own, u and v, which are east and south
// turned by `turn` degrees; y is up from the ground at its middle, the spot on the map.

export type Three = readonly [u: number, y: number, v: number]

/** A camera. Heights are above the ground under it, or under what it looks at, so that it fits the true land and the studio's alike. */
export interface Eye { from: Three; to: Three; /** Degrees up and down that its lens takes in. */ lens: number }

/** built/<id>/shown.ts, for the page: small, and fetched first. */
export interface Shown {
  air: Air
  /** Degrees anticlockwise from above that its axes are turned from the map. Give the same here and in making.ts. */
  turn?: number
  /** `door` is where the journey ends. The studio draws all of them. */
  views: Record<string, Eye> & { door: Eye }
  /** The same views for a phone held upright, where one needs another spot: nearer, lower, with something in the lower third. It stands 14% further back than is written, and its lens opens to twice as high. */
  upright?: Record<string, Eye>
  /** How far a camera may be moved by hand: degrees round either way from the door, degrees up, metres away, and metres above the ground. */
  hand?: { round?: number; up?: readonly [from: number, to: number]; away?: readonly [from: number, to: number]; above?: number; reach?: number; /** Where the hand is brought nearer, as where the bare roof of a neighbour would fill the foot of the picture: about so many degrees round from the door it stands no farther off than so many metres, and as usual `wide` degrees to either side of that. */ sides?: readonly { round: number; wide: number; away: number }[] }
  /** Strong lamps that light what is round them, the most telling first: the smallest screens take two, others four, Ultra six. Heights as those of a camera. */
  pools?: readonly { at: Three; power: number; reach: number }[]
  /** Floodlight on walls, at every level and for next to nothing. At most four. */
  washes?: readonly Wash[]
  /** Shadows are kept for so many metres on every side of this spot. */
  shadows?: { middle: readonly [u: number, v: number]; reach: number }
  /** How the town's windows look, and what the water is like. */
  town?: Own['town']
  water?: WaterLook
  /** The water that mirrors the place at Ultra: anywhere in it, with the height of its surface as that of a camera. Only what lies as high. */
  mirror?: Three
  /** Finishes that only this place has, by the names its parts give: its flag, a mosaic. A picture that one holds is freed with it, and `keep` frees anything else it makes. */
  finishes?: Record<string, (shared: Given) => Material>
}

/** A part of the ground the place's own work covers: a ring in its own axes as u, v, u, v, or a spot and a radius. */
export type Clear = ({ ring: readonly number[] } | { at: readonly [u: number, v: number]; within: number }) & {
  /** What of the map is left out there. All of it unless said. */
  of?: readonly ('houses' | 'trees' | 'streets' | 'hedges' | 'water')[]
}

/** What a place builds with. */
export interface Work {
  /** Walls, roofs and all else that is built, in the place's own axes. `k.group` names what comes next. */
  k: Kit
  /** Metres of the ground above nought, at a spot of the place's own axes. */
  at(u: number, v: number): number
  random: Random
  detail: PlaceDetail
  /** Whether there is room for benches, flowers, people and the like. */
  whole: boolean
  /** Lamps on posts and walls: a lit glass, a glow, and its light on the ground. The post is the place's own. */
  lamps: Lamp[]
  /** Trees and shrubs at their height in metres; `at` is u, v. How finely: 2 as usual, 1 further off, 0 where they are a few dots. 3 gives every leaf at Low and on a phone too: for the half dozen that stand nearest where somebody arrives. */
  plant(kind: Kind, trees: readonly (Omit<Planted, 'at'> & { at: readonly [u: number, v: number]; y?: number })[], ring?: 3 | 2 | 1 | 0): void
  people(groups: Group[], floor?: (u: number, v: number) => number): void
  /** Parked cars of no make: where, which way, and colour. */
  cars(spots: readonly { at: readonly [u: number, v: number]; turn?: number; colour?: string }[]): void
  /** Clumps of flowers, or tufts that roughen a clipped hedge. `always` has them at Low and on a phone as well, for the bed that lies before whoever arrives. */
  flowers(spots: readonly { at: readonly [u: number, v: number]; y?: number; size?: number; colour: string }[], kind?: 'flower' | 'hedge', always?: boolean): void
  /** For anything the above cannot do. Its frame 'building' is the place's own axes. */
  to: Collector
}

/** built/<id>/making.ts, for the worker: all that is built. */
export interface Made {
  turn?: number
  /** What the map has here and we build ourselves. */
  clears: readonly Clear[]
  /** Shapes the land: gets the height of the ground at a spot of the place's own axes, and gives the height it should have. `was` tells that of any other spot. */
  ground?(u: number, v: number, y: number, was: (u: number, v: number) => number): number
  /** What the place lays itself, from its middle to the haze: the ground or the sea that every place has is then left out. Only if nothing of it is to be seen, or seen through. */
  has?: readonly ('ground' | 'sea')[]
  /** What the map gives that lies under the place's own, or so far behind it that nobody would miss it in water that is a true mirror. Such a ground darkens no corners either. */
  behind?: readonly ('ground' | 'trees')[]
  /** The grid of the ground is this fine, in metres, so far from the middle. The packs have a point every nine metres. */
  finer?: { step: number; reach: number }
  /** How what is left of the map is drawn. */
  look?: { town?: TownLook; land?: LandLook; trees?: readonly Sort[] }
  /** The square of ground that is painted finely, in place of 160 m on every side of the middle. The smaller, the finer. */
  near?: Square
  build(work: Work): void
  /** Paints lawns, drives and beds over that square, with u and v as its axes. */
  paint?(pen: Pen, at: { size: number }): void
}

/** built/<id>/country.ts: land that stands in for the true one in the studio and in tests, drawn by hand from what anybody may see. Never copied from a map. */
export interface Country {
  /** Metres above nought at so many metres east and south. */
  height?(x: number, z: number): number
  /** The height of the sea, and its edge as x, z, x, z with the land on the left. */
  sea?: { y: number; edge: readonly number[] }
  /** Houses about as many as stand there, each as x, z, width, depth, height. */
  houses?: readonly (readonly [x: number, z: number, wide: number, deep: number, high: number])[]
  trees?: readonly (readonly [x: number, z: number, high: number, wide: number])[]
  /** Width, and the line as x, z. */
  streets?: readonly (readonly number[])[]
  areas?: Record<string, number[][]>
  water?: { y: number; rings: number[][] }[]
  /**
   * Water and trees that somebody made up because the place wants them, where true ones may not be given: round a home. The studio and the tests lay
   * them as a pack would. Round a home nothing of a pack is drawn but its ground, so whatever a player is to see there is built in making.ts.
   */
  invented?: Pick<Country, 'water' | 'trees'>
  /** The colour of the land far off. */
  colour?: string
}
