// Where everything on the table stands at any size of window. What is drawn goes by this and by nothing else, so a change of place is made here.
import type { Ring } from '../../net/protocol'
import type { Insets } from '../../scene/camera/framing'
import { type ThingName, thingsOf } from '../logic/things'

/** Left, top, right and bottom, in pixels from the upper left corner. */
export type Box = readonly [left: number, top: number, right: number, bottom: number]
export type TableForm = 'laptop' | 'upright' | 'side'
export type PlaceName = ThingName | `seat ${number}` | 'crew' | 'flag' | 'tools' | 'ways' | 'dice' | 'card' | 'bay' | 'fold' | 'strip'

export interface Moment {
  ring?: Ring
  /** How many sit at the table, and which of them has the turn, from 0. */
  seats?: number
  playing?: number
  /** A card is out. */
  dealt?: boolean
  /** The thing it is about, which stays up with the book. */
  touched?: ThingName
  /** The card is a story, which needs more width than most on a narrow phone on its side. */
  story?: boolean
  /** How high the card would be with everything in it. Only an upright phone asks, as elsewhere a card has as much as there is. */
  need?: number
  /** The same without its emblem. */
  least?: number
  /** A card waits, put away so that the board can be seen. */
  folded?: boolean
  /** Something is said on the edge of the table, so the dice have gone and on a laptop the things have slid down to their tops. */
  strip?: boolean
}

export interface Places {
  form: TableForm
  at: Partial<Record<PlaceName, Box>>
  /** What is covered at each edge of the window, for the camera and whatever keeps clear as it does. */
  clear: Insets
  /** Where an opened thing lies, and where its tabs are. */
  sheet: Box
  tabs: 'right' | 'top' | 'left'
  /** The edge of the table, from the top. */
  edge: number
  /** How high the emblem of the card may be. None under 80. */
  emblem: number
  /** How much of the card's words has to be scrolled to. */
  scrolls: number
}

/** How a thing lies: whole; with less height; as one line with its figure; slid down until only its top shows, with its name or with a little picture; or gone. */
export type Lying = 'up' | 'short' | 'line' | 'low' | 'bare' | 'away'

/** How high the place card of whoever has the turn is on a laptop, and of whoever is away, with a third line on it. */
export const SEAT_HIGH = 88
const ROW_GAP = 28
const TOP = 52 // what shows of a thing that has slid down
const SHORT: Record<ThingName, number> = { dream: 76, book: 64, keys: 64, passport: 64, shares: 64, plate: 61 }

/** What a thing has room for where it stands. */
export function lyingIn({ at }: Pick<Places, 'at'>, name: ThingName): Lying {
  const box = at[name]
  if (!box) return 'away'
  const [width, high] = [box[2] - box[0], box[3] - box[1]]
  if (high === TOP) return width < 50 ? 'bare' : 'low'
  return high <= 44 ? 'line' : high <= SHORT[name] ? 'short' : 'up'
}

const LEAST_EMBLEM = 80
const THUMB = 44
const TALLEST = 650

export const tableForm = (width: number, height: number): TableForm => (height >= width ? 'upright' : width >= 960 && height >= 560 ? 'laptop' : 'side')

type Item = readonly [name: PlaceName, width: number, height: number]
const widthOf = (items: readonly Item[], gap: number) => items.reduce((sum, [, width]) => sum + width, 0) + gap * (items.length - 1)

/** Side by side from the left, on one line at the foot. */
function row(left: number, foot: number, gap: number, items: readonly Item[]): Places['at'] {
  let x = left
  return Object.fromEntries(items.map(([name, width, height]) => {
    const box: Box = [x, foot - height, x + width, foot]
    x += width + gap
    return [name, box]
  }))
}

const seat = (i: number): PlaceName => `seat ${i + 1}`

export function placesFor(width: number, height: number, moment: Moment = {}): Places {
  const ring = moment.ring ?? 'inner'
  const given = Object.fromEntries(Object.entries(moment).filter(([, value]) => value !== undefined)) as Moment
  const asked = { ring, seats: 6, playing: 0, dealt: false, touched: ring === 'inner' ? 'keys' : 'dream', story: false, need: TALLEST, least: 427, folded: false, strip: false, ...given } as const
  const form = tableForm(width, height)
  return form === 'laptop' ? laptop(width, height, asked) : form === 'side' ? side(width, height, asked) : upright(width, height, asked)
}

type Asked = Required<Moment>

const SIZES: Record<'small' | 'inner' | 'outer', Record<ThingName | 'dice', number>> = {
  small: { dream: 184, book: 176, keys: 188, passport: 72, shares: 92, plate: 174, dice: 150 },
  inner: { dream: 238, book: 250, keys: 238, passport: 104, shares: 136, plate: 196, dice: 194 },
  outer: { dream: 250, book: 250, keys: 238, passport: 104, shares: 136, plate: 196, dice: 194 },
}

function laptop(w: number, h: number, { ring, seats, playing, dealt, touched, least, strip }: Asked): Places {
  const small = w < 1280
  const margin = w < 1024 ? 16 : 32
  const foot = h - 26
  const low = h < 640
  const at: Places['at'] = {}

  const wide = Math.min(154, Math.floor((w - (small ? 280 : 442)) / 6)) // the same however many sit there
  for (let i = 0; i < seats; i++) at[seat(i)] = [106 + i * (wide + 6), 0, 106 + i * (wide + 6) + wide, i === playing ? SEAT_HIGH : 62]
  const tools: Box = small ? [w - 56, 10, w - 12, 54] : [w - 194, 10, w - 18, 54]
  at.tools = tools
  at.flag = [tools[0] - (small ? 76 : 94), 6, tools[0], 58]

  at.ways = [0, 66, 94, 66 + 3 * THUMB] // under the mark, where no card, slip or headline ever comes

  const size = SIZES[small ? 'small' : ring]
  const tall: Record<ThingName | 'dice', number> = { dream: low ? 148 : 208, book: 156, keys: 112, passport: 140, shares: 136, plate: 122, dice: 152 } // with a slip
  const cardWidth = w < 1024 ? 380 : small ? 400 : 436
  const left = w - margin - cardWidth
  const clear: Insets = { top: 92, bottom: low ? 190 : 234, left: 0, right: dealt ? w - left + 28 : 0 }
  let emblem = 0
  if (!dealt) {
    at.bay = [w - margin - 44, h - clear.bottom - 52, w - margin, h - clear.bottom - 8]
    const things = thingsOf({ ring }).map((name): Item => [name, size[name], tall[name]])
    const spare = w - 2 * margin - size.dice - widthOf(things, 0)
    const gap = Math.min(ROW_GAP, spare / things.length)
    Object.assign(at, row(margin, foot, gap, things))
    if (ring === 'outer') { // the picture stands a little apart, where there is room for it
      const apart = Math.min(26, spare - gap * things.length)
      for (const [name] of things.slice(1)) at[name] = shifted(at[name], apart)
    }
    if (strip) {
      for (const [name] of things) at[name] = standing(at[name], h)
      at.strip = [0, h - 132, w, h - 64]
    } else at.dice = [w - margin - size.dice, foot - tall.dice, w - margin, foot]
  } else {
    const book: Item = ['book', small ? 160 : 250, tall.book]
    const other: Item = [touched, touched === 'dream' ? (small ? 176 : 184) : size[touched], tall[touched]]
    const up = touched === 'book' ? [book] : [book, other]
    const rest = thingsOf({ ring }).filter((name) => name !== 'book' && name !== touched)
    const room = left - ROW_GAP - margin
    // the two stand where they always do beside a card, and the tops share what is left, with their names if those fit
    const spare = room - widthOf(up, ROW_GAP) - ROW_GAP
    const named = Math.min(104, Math.floor(spare / rest.length) - 8)
    const tops = rest.map((name): Item => [name, named >= 72 ? named : 44, TOP])
    if (named >= 72) Object.assign(at, row(margin, foot, ROW_GAP, up), row(left - ROW_GAP - spare, foot, Math.min(ROW_GAP, spare / rest.length - named), tops))
    else Object.assign(at, row(margin, foot, Math.min(ROW_GAP, (room - widthOf([...up, ...tops], 0)) / (up.length + tops.length - 1)), [...up, ...tops]))
    for (const [name] of tops) at[name] = standing(at[name], h)
    const high = Math.min(TALLEST, h - 118)
    at.card = [left, foot - high, w - margin, foot]
    emblem = drawn(Math.min(189, high - least - 11))
  }

  const beside = w >= 1264
  const x = w >= 1366 ? (w - 1098) / 2 : beside ? w - 1232 : margin + 10
  const sheet: Box = [x, 112, beside ? x + 1040 : w - margin - 10, 112 + Math.min(760, h - 168)]
  return { form: 'laptop', at, clear, sheet, tabs: beside ? 'right' : 'top', edge: h - 100, emblem, scrolls: dealt ? Math.max(0, least - (h - 118)) : 0 }
}

const shifted = (box: Box | undefined, by: number): Box => { const [l, t, r, b] = box!; return [l + by, t, r + by, b] }
const standing = (box: Box | undefined, height: number): Box => { const [l, , r] = box!; return [l, height - TOP, r, height] }
const drawn = (high: number) => (high < LEAST_EMBLEM ? 0 : high)

/** Two rows at the left. Under 740 wide a story does not fit beside them, so they leave, and the cash stands in the row of its title. */
function side(w: number, h: number, { ring, seats, dealt, touched, story, strip }: Asked): Places {
  const alone = dealt && story && w < 740
  const narrow = w < 740 && dealt
  const column = !dealt ? 300 : narrow ? 200 : 270 // five things need 30 more than two
  const [own, flags] = w < 740 ? [88, 52] : [100, 60]
  const from = 12 + own + 4
  const wide = Math.min(110, Math.floor((w - 94 - from - flags) / 5) - 4)
  const at: Places['at'] = { crew: [0, 0, w - 94, 48], ways: [w - 94, 4, w - 50, 48], tools: [w - 46, 4, w - 2, 48], 'seat 1': [12, 0, 12 + own, 48] }
  for (let i = 1; i < seats; i++) at[seat(i)] = [from + (i - 1) * (wide + 4), 0, from + (i - 1) * (wide + 4) + wide, 48]
  const flag = from + (seats - 1) * (wide + 4)
  at.flag = [flag, 0, flag + flags, 48]
  const [upper, lower] = [h - 94, h - 10]
  if (!dealt) {
    Object.assign(at, row(12, upper, 8, [['dream', 146, 70], ['book', 146, 70]]))
    Object.assign(at, row(12, lower, 8, ring === 'inner' ? [['keys', 160, 74], ['passport', 66, 74], ['shares', 58, 74]] : [['passport', 84, 74], ['shares', 90, 74], ['plate', 110, 74]]))
    if (strip) at.strip = [0, 52, w, 116] // over where the way to the whole bay would be
    else Object.assign(at, { dice: [w - 206, h - 162, w - 12, lower], bay: [w - 56, h - 214, w - 12, h - 170] })
  } else if (!alone) {
    at.book = [12, upper - 70, 12 + column, upper]
    if (touched !== 'book') at[touched] = [12, lower - 74, 12 + column, lower]
  }
  const left = alone ? 12 : Math.max(column + 12 + (narrow ? 12 : 26), w - 12 - 524)
  const high = Math.min(TALLEST, h - 80)
  if (dealt) at.card = [left, lower - high, w - 12, lower]
  return { form: 'side', at, clear: { top: strip ? 116 : 52, bottom: 164, left: 0, right: dealt ? w - column - 26 : 0 }, sheet: [0, 56, w, h], tabs: 'left', edge: h - 128, emblem: dealt ? drawn(Math.min(112, high - 198)) : 0, scrolls: 0 }
}

/** What gives way for a card, in this order: how high the two things are, the least of the board, whether there is an emblem, and the gap under the things. */
const WAYS = [[76, 144, true, 18], [76, 60, true, 18], [60, 60, true, 12], [60, 60, false, 12], [44, 60, false, 10], [44, 0, false, 10]] as const

function upright(w: number, h: number, { ring, seats, dealt, touched, need, least, folded, strip }: Asked): Places {
  const tablet = w >= 768
  const inner = tablet ? 560 : w - 32
  const x = (w - inner) / 2
  const mine = tablet ? 88 : 80 // so that the flag, which is as wide as a thumb, does not lie over the end of the last bar
  const at: Places['at'] = { crew: [0, 0, w - 46, 52], tools: [w - 46, 4, w - 2, 48], ways: [w - 46, 52, w - 2, 52 + THUMB], 'seat 1': [8, 0, mine, 52] }
  const others = Math.min(tablet ? 110 : 41, Math.floor((w - 105 - mine) / 5))
  for (let i = 1; i < seats; i++) at[seat(i)] = [mine + 3 + (i - 1) * (others + 3), 0, mine + 3 + (i - 1) * (others + 3) + others, 52]
  at.flag = [w - 76, 0, w - 46, 52]
  const sheet: Box = [tablet ? x : 0, 60, tablet ? x + inner : w, h]
  const places = (rest: Pick<Places, 'edge'> & { bottom: number; emblem?: number; scrolls?: number }): Places =>
    ({ form: 'upright', at, clear: { top: 56, bottom: rest.bottom, left: 0, right: 0 }, sheet, tabs: 'top', edge: rest.edge, emblem: rest.emblem ?? 0, scrolls: rest.scrolls ?? 0 })
  /** The book and what the card is about, side by side, as the drawings have them. */
  const two = (foot: number, high: number, room: number) => {
    const gap = high === 44 ? 8 : 12
    const book = touched === 'book' ? Math.min(226, room) : touched === 'plate' ? room - gap - 120 : Math.round((room - gap) * (high === 44 ? 0.49 : 0.457))
    at.book = [x, foot - high, x + book, foot]
    if (touched !== 'book') at[touched] = [x + book + gap, foot - high, x + room, foot]
  }

  const foot = h - 102
  if (folded) {
    two(foot, 76, inner)
    at.strip = [0, h - 82, w, h - 16]
    return places({ bottom: 186, edge: h - 162 })
  }
  if (!dealt) {
    const wraps = inner < 328 // the book in a row of its own
    const extra = wraps ? 52 : 0
    const four: Item[] = tablet ? [['passport', 88, 100], ['shares', 96, 109], ['plate', 116, 91]] : [['passport', 64, 100], ['shares', 58, 109], ['plate', 82, 91]]
    const line = h - 258 - extra
    const high = h < 700 ? 64 : 100
    if (strip) at.strip = wraps ? [0, foot, w, h] : [0, h - 82, w, h - 16]
    else at.dice = [x, h - 82, x + inner, h - 16]
    const rise = ring === 'inner' ? Math.min(80, high) + 29 : high // the slip of the shares comes under it
    at.bay = [x + inner - 44, line - rise - 52, x + inner, line - rise - 8]
    if (ring === 'inner') { // no plate yet, and the keys want its room: passport and shares go up beside the picture
      const keys = tablet ? 240 : 188
      Object.assign(at, row(x, line, 8, [['dream', inner - (tablet ? 200 : 138), high], ['passport', tablet ? 88 : 64, high], ['shares', tablet ? 96 : 58, Math.min(80, high)]]))
      at.book = wraps ? [x, foot - 44, x + inner, foot] : [x, foot - 117, x + inner - keys - 12, foot]
      at.keys = wraps ? [x, foot - extra - 76, x + inner, foot - extra] : [x + inner - keys, foot - 105, x + inner, foot]
    } else {
      const items: Item[] = wraps ? four : [['book', inner - (tablet ? 324 : 228), 117], ...four]
      Object.assign(at, row(x, foot - extra, Math.min(ROW_GAP, (inner - widthOf(items, 0)) / (items.length - 1)), items))
      if (wraps) at.book = [x, foot - 44, x + inner, foot]
      at.dream = [x, line - high, x + inner, line]
    }
    return places({ bottom: h - at.dream![1], edge: h - 162 })
  }

  const lowest = h - 14
  const room = ([things, board, , gap]: (typeof WAYS)[number]) => lowest - 56 - (board && board + 8) - things - gap
  const way = WAYS.find((one) => room(one) >= (one[2] ? need : least)) ?? WAYS[WAYS.length - 1]
  const [things, board, emblem, gap] = way
  const high = Math.min(emblem || !board ? need : least, room(way))
  const top = lowest - high
  const under = top - gap
  // without a board there is nothing to look at until the card is put away, which is then done where the ways to look are
  const beside = Math.min(x + inner, w - 54)
  two(under, things, board ? inner : beside - x)
  if (board) {
    const rise = under - things - 52
    const end = rise < 52 + THUMB ? Math.min(x + inner, w - 50) : x + inner
    at.fold = [end - THUMB, rise, end, rise + THUMB]
  }
  at.card = [x, top, x + inner, lowest]
  return places({
    bottom: Math.min(h - 56, h - top + gap + things + 8), edge: board ? top - gap - Math.min(44, things) : 52,
    emblem: emblem ? drawn(Math.min(140, high - least + 22)) : 0, scrolls: Math.max(0, least - high),
  })
}
