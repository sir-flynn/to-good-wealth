import type { Character } from '../describe'
import type { Rank } from '../weights'
import type { Spot } from '../kit/sums'

/**
 * A level piece of ground for building on. Its front is the side at `at`, looking the way `turn` says (0 is towards the board), and it
 * reaches `deep` back from there.
 */
export interface Lot {
  at: Spot
  /** Radians, as three.js turns things about the upright. */
  turn: number
  wide: number
  deep: number
  /** Height of the ground, and how far down its wall must reach to meet the land. */
  high: number
  foot: number
  /** How far the middle of the front lies behind its two ends, where the street bends. */
  bow: number
}
export interface Street { line: Spot[]; wide: number; kind: 'street' | 'steps' | 'path'; from: Rank }
export interface Boat { kind: 'row' | 'fishing' | 'sail' | 'barge' | 'ferry'; at: Spot; turn: number; from: Rank }
export interface Work {
  /** Where it stands, or the points it is drawn along. */
  line: Spot[]
  turn: number
  wide: number
  deep: number
  high: number
  foot: number
}

/** The ground a town stands on, in metres, with +z towards the board. */
export interface Plan {
  character: Character
  name: string
  /** The land's edge, one closed line for each piece of land; `stone` says of each point whether the edge there is a built quay. */
  shores: { line: Spot[]; stone: boolean[] }[]
  /** Height at any point ashore. */
  ground(x: number, z: number): number
  streets: Street[]
  /** Paved ground, and mown. */
  squares: { edge: Spot[]; from: Rank }[]
  lawns: Spot[][]
  /** Always twelve: block n is where plot n is built. */
  blocks: Lot[]
  /** Where neighbours of nobody's build as the town grows. */
  folk: { lot: Lot; from: Rank }[]
  home: Lot
  /** For the travel office, near the water. */
  office: Lot
  old: Lot[]
  landmark: Lot
  works: Record<string, Work>
  lamps: { at: Spot; from: Rank }[]
  /** Room for a tree or a bush, and how wide it may grow. */
  trees: { at: Spot; room: number }[]
  boats: Boat[]
  piers: { a: Spot; b: Spot; from: Rank }[]
  /** Humped stone bridges, from bank to bank. */
  bridges: { a: Spot; b: Spot; from: Rank }[]
  /** Where the owner's flag flies, and their stone playing piece stands. */
  flag: Spot
  stalls: Spot[]
}
