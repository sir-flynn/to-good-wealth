import type { Bag } from './bag'
import type { Dice } from './dice'
import { K, OPENING, STONE, ink, plain } from './inks'
import { opening, slab, type Side } from './openings'
import { WORDS, type Word } from './words'

export interface Shop {
  /** One of OPENING: a shop's shelves, a cafe's tables, a laundrette's machines or a workshop. */
  inside: number
  /** Over the door. Neighbours have a board with nothing on it, so that only what is owned has a name. */
  word?: Word
  /** Of its board and awning: the owner's, when it is theirs. */
  colour: string
  awning?: boolean
  /** Panes right across, with no door. */
  noDoor?: boolean
}

/** A painted board with a word on it, `high` metres tall and as long as the word needs. */
export function sign(bag: Bag, side: Side, s: number, y: number, wide: number, high: number, word: Word, colour: string, out = 0.27) {
  const h = wide / 2
  bag.quad(side.at(s - h, y, out), side.at(s + h, y, out), side.at(s + h, y + high, out), side.at(s - h, y + high, out), ink(K.sign, colour, WORDS.indexOf(word), wide, high), [[0, 0], [1, 0], [1, 1], [0, 1]])
}

export function awning(bag: Bag, side: Side, s0: number, s1: number, y: number, colour: string, out = 1.5) {
  const by = ink(K.cloth, colour, 0.72, 0.18)
  const at = side.at
  bag.quad(at(s0, y - 0.62, out), at(s1, y - 0.62, out), at(s1, y, 0.22), at(s0, y, 0.22), by)
  bag.quad(at(s0, y - 0.9, out), at(s1, y - 0.9, out), at(s1, y - 0.62, out), at(s0, y - 0.62, out), by)
  if (bag.shows(0.8)) for (const s of [s0, s1]) bag.triangle(at(s, y - 0.62, out), at(s, y, 0.22), at(s, y - 0.62, 0.22), by)
}

/** The ground floor of a shop: big panes, a board over them and an awning. */
export function shopFront(bag: Bag, side: Side, wide: number, { inside, word, colour, awning: shaded = true, noDoor }: Shop, door: string, trim: string, r: Dice) {
  const dark = plain(door)
  const [s0, s1, doorWide] = [0.35, wide - 0.35, 1.1]
  slab(bag, side, s0 - 0.12, s1 + 0.12, -0.6, 0.45, 0, 0.14, dark)
  for (const s of [s0, s1]) slab(bag, side, s - 0.14, s + 0.14, 0, 2.62, 0, 0.18, dark)
  const glass = (a: number, b: number) => { if (b - a > 0.7) opening(bag, side, (a + b) / 2, 0.45, b - a - 0.12, 2.12, inside, trim, 0.1) }
  if (noDoor) glass(s0 + 0.12, s1 - 0.12)
  else {
    const at = r.chance(0.5) ? s0 + 0.35 + doorWide / 2 : s1 - 0.35 - doorWide / 2
    glass(s0 + 0.12, at - doorWide / 2 - 0.08)
    glass(at + doorWide / 2 + 0.08, s1 - 0.12)
    opening(bag, side, at, 0.02, doorWide, 2.55, OPENING.door, door, 0.19)
    slab(bag, side, at - 0.7, at + 0.7, -0.6, 0.02, 0, 0.6, STONE)
  }
  slab(bag, side, s0 - 0.16, s1 + 0.16, 2.6, 3.2, 0, 0.24, word ? plain(colour) : dark)
  if (word) sign(bag, side, wide / 2, 2.63, Math.min(s1 - s0, 0.62 * word.length + 0.8, 5.4), 0.54, word, colour)
  if (shaded) awning(bag, side, s0, s1, 2.58, colour)
  bag.glow(side.at(wide / 2, 0)[0], 1.9, wide * 0.8, 0.95)
}
