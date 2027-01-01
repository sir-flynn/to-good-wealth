import { describe, expect, it } from 'vitest'
import { type ThingName, thingsOf } from '../logic/things'
import { type Box, type Moment, lyingIn, type PlaceName, placesFor, tableForm } from './places'

/** Phones on their side, laptops, and phones and tablets upright. */
const HEIGHTS = { side: [320, 360, 375, 390, 412], laptop: [560, 600, 640, 650, 768, 800, 1080], upright: [664, 740, 844, 932, 1024, 1366, 1440] }
const DEAL = { dealt: true, need: 528, least: 366 }
const OFFER = { dealt: true, need: 528, least: 499 }
const STORY = { dealt: true, need: 634, least: 534 }

/** What the drawings in design/table/drawings have. B-Deal has no picture of the dream, so its two tops stand elsewhere than three can. */
const DRAWN: [window: [number, number], moment: Moment, places: string, slack?: number][] = [
  // B-Turn
  [[1366, 768], { ring: 'outer' }, 'seat_1 106 0 260 88, seat_2 266 0 420 62, seat_6 906 0 1060 62, tools 1172 10 1348 54, dream 32 534 282 742, book 336 586 586 742, passport 614 602 718 742, shares 746 606 882 742, plate 910 638 1106 742, dice 1140 590 1334 742', 2],
  // B-Deal
  [[1366, 768], { dealt: true }, 'book 32 586 282 742, keys 312 630 550 742, card 898 92 1334 742'],
  // B-PhoneTurn, B-PhoneDeal, B-PhoneSide
  [[390, 844], { ring: 'outer' }, 'crew 0 0 344 52, tools 344 4 388 48, seat_1 8 0 80 52, seat_6 259 0 300 52, dream 16 486 374 586, book 16 625 146 742, passport 154 642 218 742, shares 226 633 284 742, plate 292 651 374 742, dice 16 762 374 828'],
  [[390, 844], DEAL, 'book 16 208 174 284, keys 186 208 374 284, card 16 302 374 830'],
  [[844, 390], { dealt: true }, 'seat_1 12 0 112 48, seat_2 116 0 226 48, book 12 226 282 296, keys 12 306 282 380, card 308 70 832 380'],
  // set 4, and two of set 1
  [[1366, 768], { ring: 'outer', strip: true }, 'dream 32 716 282 768, book 336 716 586 768, plate 910 716 1106 768, strip 0 636 1366 704'],
  [[1024, 768], { dealt: true }, 'book 32 586 192 742, keys 205 630 393 742, passport 406 716 450 768, shares 463 716 507 768, dream 520 716 564 768, card 592 92 992 742'],
  [[1024, 768], { ring: 'outer' }, 'bay 948 482 992 526, dream 32 534 216 742, book 238 586 414 742, passport 437 602 509 742, shares 531 606 623 742, plate 646 620 820 742, dice 842 590 992 742'],
  [[390, 844], {}, 'dream 16 486 236 586, passport 244 486 308 586, shares 316 506 374 586, keys 186 637 374 742'],
  [[844, 390], { ring: 'outer' }, 'bay 788 176 832 220, dream 12 226 158 296, book 166 226 312 296, passport 12 306 96 380, shares 104 306 194 380, plate 202 306 312 380, dice 638 228 832 380'],
  [[768, 1024], { ring: 'outer' }, 'bay 620 614 664 658, dream 104 666 664 766, book 104 805 340 922, passport 348 822 436 922, shares 444 813 540 922, plate 548 831 664 922, dice 104 942 664 1008'],
  [[390, 664], { folded: true }, 'strip 0 582 390 648, book 16 486 174 562, keys 186 486 374 562'],
  [[390, 664], DEAL, 'book 16 212 174 272, keys 186 212 374 272, fold 330 160 374 204, card 16 284 374 650'],
  [[390, 664], OFFER, 'card 16 122 374 650, book 16 68 169 112, keys 177 68 336 112, ways 344 52 388 96'], // the ways to look put the card away there
  [[390, 664], STORY, 'card 16 110 374 650, ways 344 52 388 96'],
  [[390, 844], { ...STORY, ring: 'outer', touched: 'plate' }, 'book 16 130 242 190, plate 254 130 374 190, card 16 202 374 836', 6], // its foot is 8 from the bottom there
]

/** "dream 32 534 282 742, seat_1 106 0 260 88": left, top, right and bottom of each. */
const read = (places: string) => places.split(', ').map((place) => { const [name, ...box] = place.split(' '); return [name.replace('_', ' '), box.map(Number)] as [PlaceName, number[]] })

describe('places on the table', () => {
  it.each(DRAWN)('are those of the drawing: %j %j', ([width, height], moment, drawn, slack = 2) => {
    const { at } = placesFor(width, height, moment)
    for (const [name, box] of read(drawn)) {
      const got = at[name]
      expect(got, name).toBeDefined()
      const thing = name === 'dice' || thingsOf({ ring: 'inner' }).concat('plate').includes(name as ThingName)
      if (thing) expect(got![1], `${name} may rise as high as it is drawn`).toBeLessThanOrEqual(box[1] + slack) // it stands at the foot, and a slip makes it higher
      box.forEach((edge, i) => (thing && i === 1) || expect(Math.abs(got![i] - edge), `${name}: ${got} and not ${box}`).toBeLessThanOrEqual(slack))
    }
  })

  it('never overlap or leave the window, at any width from 320 to 2560', () => {
    const faults = new Set<string>()
    for (let width = 320; width <= 2560; width++) for (const height of Object.values(HEIGHTS).flat()) {
      const form = tableForm(width, height)
      if (form === 'side' ? width < 667 : form === 'upright' && height < 640) continue // where the things leave and a card has the window
      for (const ring of ['inner', 'outer'] as const) for (const touched of [undefined, 'strip', ...thingsOf({ ring })] as const) {
        const { at, sheet, clear } = placesFor(width, height, touched === 'strip' ? { ring, strip: true } : { ring, dealt: touched !== undefined, touched })
        const { crew, ...rest } = at // which holds the seats and the flag
        const boxes = Object.entries(rest) as [string, Box][]
        const say = (ok: boolean, words: string) => { if (!ok) faults.add(`${width}x${height} ${ring} ${touched ?? 'calm'}: ${words}`) }
        for (const [name, [l, t, r, b]] of [...boxes, ['sheet', sheet] as [string, Box]]) say(l >= 0 && t >= 0 && r <= width + 0.01 && b <= height && r - l >= (/^seat|flag/.test(name) ? 26 : 43.9) && b - t >= 43.9, `${name} ${[l, t, r, b]}`)
        boxes.forEach(([a, p], i) => { for (const [b, q] of boxes.slice(i + 1)) say(p[2] <= q[0] + 0.01 || q[2] <= p[0] + 0.01 || p[3] <= q[1] || q[3] <= p[1], `${a} and ${b}`) })
        if (touched === undefined) for (const name of [...thingsOf({ ring }), 'dice'] as const) say(at[name]![1] >= height - clear.bottom || (form === 'side' && name === 'dice'), `${name} stands on what is called clear`)
      }
    }
    expect([...faults].slice(0, 20)).toEqual([])
  }, 30_000)

  it('keep every thing of a player in the page on every size, and two of them or the book beside a card', () => {
    for (const [width, height] of [[1366, 768], [1024, 768], [390, 844], [844, 390], [320, 640], [768, 1024]]) for (const ring of ['inner', 'outer'] as const) {
      expect(Object.keys(placesFor(width, height, { ring }).at)).toEqual(expect.arrayContaining([...thingsOf({ ring }), 'dice', 'bay', 'tools', 'flag']))
      for (const touched of thingsOf({ ring })) expect(Object.keys(placesFor(width, height, { ring, dealt: true, touched }).at)).toEqual(expect.arrayContaining(['book', touched, 'card']))
    }
  })

  it('leave the bottom edge of the board alone on a laptop and on a phone on its side when a card comes', () => {
    for (const [width, height] of [[1366, 768], [1366, 650], [960, 560], [1920, 1080], [844, 390], [667, 375]]) expect(placesFor(width, height, { dealt: true }).clear.bottom).toBe(placesFor(width, height).clear.bottom)
  })

  it('leave the bar of the last player clear of the flag, which is as wide as a thumb', () => {
    for (let width = 320; width < 768; width++) {
      const { at } = placesFor(width, 844)
      expect(at['seat 6']![2], `${width}`).toBeLessThanOrEqual(at.flag![2] - 44)
    }
  })

  it('keep the ways to look where they are, whatever comes to the table or is opened on it', () => {
    for (const size of ['1368x912', '1366x768', '1920x1080', '960x560', '390x844', '320x568', '844x390', '667x375', '768x1024']) {
      const [width, height] = size.split('x').map(Number)
      const still = placesFor(width, height).at.ways
      expect(still).toBeDefined()
      for (const ring of ['inner', 'outer'] as const) for (const moment of [{}, DEAL, OFFER, STORY, { strip: true }, { folded: true }, { dealt: true, story: true }, { seats: 2, playing: 1 }]) {
        expect(placesFor(width, height, { ring, ...moment }).at.ways, `${size} ${JSON.stringify(moment)}`).toEqual(still)
      }
    }
  })

  it('give way on an upright phone in the order that the rules have', () => {
    const board = ({ clear }: ReturnType<typeof placesFor>, height: number) => height - clear.top - clear.bottom
    expect(board(placesFor(390, 844, DEAL), 844)).toBe(144)
    expect(placesFor(390, 844, DEAL).emblem).toBe(140)
    expect(placesFor(390, 664, DEAL)).toMatchObject({ emblem: 0, scrolls: 0 })
    expect(board(placesFor(390, 664, DEAL), 664)).toBe(148)
    expect(board(placesFor(390, 664, STORY), 664)).toBe(0)
    expect(placesFor(390, 664, STORY).scrolls).toBe(0)
    expect(placesFor(320, 640, STORY).scrolls).toBe(18)
  })

  it('shrink the emblem on a low laptop, and leave it out under 80', () => {
    expect([768, 650, 560].map((height) => placesFor(1366, height, { dealt: true }).emblem)).toEqual([189, 94, 0])
  })

  it('leave a story the width of a narrow phone on its side, and the cash to its title', () => {
    const { at } = placesFor(667, 375, { dealt: true, story: true })
    expect(at.card).toEqual([12, 70, 655, 365])
    expect(at.book).toBeUndefined()
  })

  it('leave the book and what the card is about up on a laptop, and slide the rest down', () => {
    const lying = (ring: 'inner' | 'outer', moment: Moment) => { const places = placesFor(1366, 768, { ring, ...moment }); return thingsOf({ ring }).filter((name) => lyingIn(places, name) === 'up') }
    expect(lying('inner', {})).toEqual(thingsOf({ ring: 'inner' }))
    expect(lying('inner', { dealt: true, touched: 'keys' })).toEqual(['book', 'keys'])
    expect(lying('outer', { dealt: true, touched: 'book' })).toEqual(['book'])
    expect(lying('outer', { strip: true })).toEqual([])
    expect(lyingIn(placesFor(390, 844, { dealt: true }), 'passport')).toBe('away')
  })
})
