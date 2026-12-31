import type { Building } from '../describe'
import type { Bag } from '../kit/bag'
import type { Dice } from '../kit/dice'
import { house, type House } from '../kit/house'
import { K, OPENING, tint, type Ink } from '../kit/inks'
import type { Shop } from '../kit/shop'
import type { Word } from '../kit/words'
import type { Style } from '../styles'

/** The ground something is built on, and what is known of it. Its front lies along z = 0, x from side to side, and it reaches `deep` back. */
export interface Stand {
  r: Dice
  style: Style
  /** The player's own colour: for doors, awnings, signs and flags, and nothing else. */
  colour: string
  wide: number
  deep: number
  /** How far walls go down to meet the land. */
  foot: number
  building: Pick<Building, 'stage' | 'level' | 'runDown' | 'works' | 'garden'>
  /** Storeys it has gained, by being done up and by the town growing round it. */
  taller: number
  /** The most storeys it may have where it stands: any number up to the usual limit if left out. */
  most?: number
  /** Which sides it shares with the house next door: left, right. */
  party: readonly [boolean, boolean]
  /** Which end of its ground it stands at, if that is settled: -1 left, 1 right. Neighbours come beside it there. */
  lean?: -1 | 1
}
/** The end of its ground that a building stands at. */
export const endOf = ({ lean, r }: Stand) => lean ?? (r.chance(0.5) ? -1 : 1)

/** The main part of what was built: its middle and its size, for whatever is put on it or against it afterwards. */
export interface Body { x: number; front: number; wide: number; deep: number; eaves: number; top: number; flat?: boolean }

/** What one card says about its base. Each base uses what it knows and leaves the rest. */
export interface Says {
  count?: number
  floors?: number
  wide?: number
  word?: Word
  wall?: Ink
  form?: House['form']
  shop?: Partial<Shop>
  /** Anything else about the house. */
  house?: Partial<House>
  /** The few simple shapes that are this card's alone. */
  tell?: (bag: Bag, stand: Stand, body: Body) => void
}
export type Draw = (bag: Bag, stand: Stand, says: Says) => Body

/** Paint that has seen better days. */
export const faded = (by: Ink): Ink => ({ ...by, rgb: by.rgb.map((v) => v * 0.55 + 0.17) as unknown as Ink['rgb'] })

/** The walls of this town, or the card's own, and paler when they are run down. */
export function wallOf({ style, r, building }: Stand, says: Says = {}) {
  const wall = says.wall ?? style.wall(r)
  return building.runDown ? faded(wall) : wall
}

export const MOST_FLOORS = 6

/** A house of the town's own kind, belonging to somebody: their colour is on its door. */
export function home(bag: Bag, stand: Stand, says: Says, { x = 0, z = 0, ...more }: Partial<House> & { x?: number; z?: number } = {}): Body {
  const { style, r, colour, deep, wide, foot, building, taller } = stand
  const usual = style.house(r)
  const shop: Shop | null = says.word || says.shop ? { inside: OPENING.shop, word: says.word, colour, awning: true, ...says.shop } : null
  const made: House = {
    ...usual, wall: wallOf(stand, says), door: colour, foot, party: stand.party, dim: building.runDown, shop, wide: says.wide ?? wide,
    ...(says.form ? { form: says.form } : {}), ...says.house, ...more,
    deep: Math.min(deep, more.deep ?? says.house?.deep ?? usual.deep),
  }
  made.floors = Math.min(stand.most ?? MOST_FLOORS, (more.floors ?? says.floors ?? says.house?.floors ?? usual.floors) + taller)
  if (building.runDown) made.boxes = 0
  let size = { eaves: 0, top: 0 }
  bag.at(x, 0, z, 0, () => { size = house(bag, made, r) })
  return { x, front: z, wide: made.wide, deep: made.deep, ...size, flat: made.form === 'flat' }
}
export const brighter = (by: Ink) => tint(by, 1.12)
export const isWall = (kind: number) => kind === K.plaster || kind === K.brick || kind === K.stone || kind === K.boards
