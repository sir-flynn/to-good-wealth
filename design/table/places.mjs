// A sketch of placesFor for "Things on the table": node table-places.mjs prints the numbers at the test sizes, and fails where things overlap,
// leave the window or no longer agree with the approved drawings. Piece 0 turns it into ui/table/places.ts and its test. Boxes are [left, top, right, bottom].
import { pathToFileURL } from 'node:url'
export const formOf = (w, h) => (h >= w ? 'upright' : w >= 960 && h >= 560 ? 'laptop' : 'side')
const row = (left, right, foot, items) => {
  const gap = Math.min(28, (right - left - items.reduce((sum, [, width]) => sum + width, 0)) / Math.max(1, items.length - 1))
  let x = left
  return Object.fromEntries(items.map(([name, width, height]) => { const box = [x, foot - height, x + width, foot]; x += width + gap; return [name, box] }))
}
const width = (items) => items.reduce((sum, [, w]) => sum + w, 0) + 8 * (items.length - 1)

/** `touched` is the thing that the card is about, `need` how high the card would be with everything in it, and `least` without its emblem. `folded`: a card waits, put away so that the board can be seen. */
export function placesFor(w, h, { ring = 'inner', dealt = false, story = false, touched = ring === 'inner' ? 'keys' : 'picture', need = 650, least = 427, folded = false } = {}) {
  const form = formOf(w, h)
  if (form === 'laptop') return laptop(w, h, ring, dealt, touched, need, least)
  if (form === 'side') return side(w, h, dealt, story)
  return upright(w, h, ring, dealt, need, least, folded)
}

function laptop(w, h, ring, dealt, touched, need, least) {
  const small = w < 1280, m = w < 1024 ? 16 : 32, foot = h - 26, low = h < 640
  const seat = Math.min(154, Math.floor((w - (small ? 280 : 442)) / 6))
  const seats = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`seat ${i + 1}`, [106 + i * (seat + 6), 0, 106 + i * (seat + 6) + seat, i ? 62 : 88]]))
  const tools = small ? [w - 56, 10, w - 12, 54] : [w - 194, 10, w - 18, 54]
  const flag = [tools[0] - (small ? 76 : 94), 6, tools[0], 58]
  const size = small
    ? { picture: 184, book: 176, keys: 188, passport: 72, shares: 92, plate: 174, dice: 150 }
    : { picture: ring === 'inner' ? 238 : 250, book: 250, keys: 238, passport: 104, shares: 136, plate: 196, dice: 194 }
  const tall = { picture: low ? 148 : 208, book: 156, keys: 112, passport: 140, shares: 136, plate: 122, dice: 152 } // with a slip
  const order = ring === 'inner' ? ['book', 'keys', 'passport', 'shares', 'picture', 'dice'] : ['picture', 'book', 'passport', 'shares', 'plate', 'dice']
  const cardWidth = w < 1024 ? 380 : small ? 400 : 436, left = w - m - cardWidth
  const clear = { top: 92, bottom: low ? 190 : 234, left: 0, right: dealt ? w - left + 28 : 0 }
  const places = { ...seats, flag, tools }
  if (!dealt) places['whole bay'] = [w - m - 44, h - clear.bottom - 52, w - m, h - clear.bottom - 8]
  if (!dealt) Object.assign(places, row(m, w - m, foot, order.map((name) => [name, size[name], tall[name]])))
  else {
    const up = [['book', small ? 160 : 250, 156], [touched, touched === 'picture' ? (small ? 176 : 184) : size[touched], tall[touched]]]
    const rest = order.filter((name) => name !== 'dice' && name !== 'book' && name !== touched)
    const named = rest.map((name) => [name, small ? 72 : 104, 52]), bare = rest.map((name) => [name, 44, 52])
    const room = left - 28 - m, tops = width([...up, ...named]) <= room ? named : bare
    const all = row(m, left - 28, foot, [...up, ...tops])
    for (const [name] of tops) all[name] = [all[name][0], h - 52, all[name][2], h]
    const high = Math.min(need, h - 118)
    Object.assign(places, all, { card: [left, foot - high, w - m, foot] })
    places.emblem = Math.max(0, Math.min(189, high - least - 11)) // 80 is the least that is drawn
  }
  const beside = w >= 1264
  const x = w >= 1366 ? (w - 1098) / 2 : beside ? w - 1232 : m + 10
  const sheet = [x, 112, beside ? x + 1040 : w - m - 10, 112 + Math.min(760, h - 168)]
  return { form: 'laptop', places, clear, sheet, tabs: beside ? 'at the right' : 'along the top', edge: h - 100 }
}

/** Under 740 wide a story does not fit beside the things (313 of 295 high), so they leave, and the cash stands in the row of its title. */
function side(w, h, dealt, story) {
  const alone = dealt && story && w < 740
  const narrow = w < 740 && dealt, column = !dealt ? 300 : narrow ? 200 : 270 // five things need 30 more than two
  const seat = Math.min(110, Math.floor((w - 12 - 100 - 20 - 10 - 60 - 46) / 5))
  const places = { you: [12, 0, 112, 48], ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`seat ${i + 2}`, [116 + i * (seat + 4), 0, 116 + i * (seat + 4) + seat, 48]])) }
  places.flag = [116 + 5 * (seat + 4), 0, 176 + 5 * (seat + 4), 48]
  places.tools = [w - 46, 4, w - 2, 48]
  if (!alone) places['things, upper row'] = [12, h - 164, 12 + column, h - 94]
  if (!alone) places['things, lower row'] = [12, h - 84, 12 + column, h - 10]
  const left = alone ? 12 : Math.max(column + 12 + (narrow ? 12 : 26), w - 12 - 524)
  if (dealt) places.card = [left, Math.max(70, h - 10 - 650), w - 12, h - 10]
  else Object.assign(places, { dice: [w - 206, h - 162, w - 12, h - 10], 'whole bay': [w - 56, h - 214, w - 12, h - 170] })
  return { form: 'side', places, clear: { top: 52, bottom: 164, left: 0, right: dealt ? w - column - 26 : 0 }, sheet: [0, 56, w, h], tabs: 'at the left', edge: h - 128 }
}

function upright(w, h, ring, dealt, need, least, folded) {
  const tablet = w >= 768, inner = tablet ? 560 : w - 32, x = (w - inner) / 2, short = h < 700, wraps = inner < 328
  const places = { crew: [0, 0, w - 46, 52], tools: [w - 46, 4, w - 2, 48] }
  const sheet = [tablet ? x : 0, 60, tablet ? x + inner : w, h]
  if (folded) {
    const foot = h - 102
    places['book and what the card touches'] = [x, foot - 76, x + inner, foot]
    places.strip = [0, h - 82, w, h - 16]
    return { form: 'upright', places, clear: { top: 56, bottom: 186, left: 0, right: 0 }, sheet, tabs: 'along the top', edge: h - 162 }
  }
  if (!dealt) {
    const foot = h - 102, extra = wraps ? 52 : 0
    places.dice = [x, h - 82, x + inner, h - 16]
    const four = tablet ? [['passport', 88, 100], ['shares', 96, 109], ['plate', 116, 91]] : [['passport', 64, 100], ['shares', 58, 109], ['plate', 82, 91]]
    const strip = h - 258 - extra, high = short ? 64 : 100
    const up = ring === 'inner' ? Math.min(80, high) + 29 : high // the slip of the shares comes under it
    const bay = { 'whole bay': [x + inner - 44, strip - up - 52, x + inner, strip - up - 8] }
    if (ring === 'inner') { // no plate yet, and the keys want its room: passport and shares go up beside the picture
      const keys = tablet ? 240 : 188
      Object.assign(places, bay, row(x, x + inner, strip, [['picture', inner - (tablet ? 200 : 138), high], ['passport', tablet ? 88 : 64, high], ['shares', tablet ? 96 : 58, Math.min(80, high)]]))
      places.book = wraps ? [x, foot - 44, x + inner, foot] : [x, foot - 117, x + inner - keys - 12, foot]
      places.keys = wraps ? [x, foot - extra - 76, x + inner, foot - extra] : [x + inner - keys, foot - 105, x + inner, foot]
      return { form: 'upright', places, clear: { top: 56, bottom: h - places.picture[1], left: 0, right: 0 }, sheet, tabs: 'along the top', edge: h - 162 }
    }
    if (wraps) places.book = [x, foot - 44, x + inner, foot]
    Object.assign(places, row(x, x + inner, foot - extra, wraps ? four : [['book', inner - (tablet ? 324 : 228), 117], ...four]))
    places.picture = [x, strip - high, x + inner, strip]
    Object.assign(places, bay)
    return { form: 'upright', places, clear: { top: 56, bottom: h - places.picture[1], left: 0, right: 0 }, sheet, tabs: 'along the top', edge: h - 162 }
  }
  const foot = h - 14
  // What gives way first: the board down to 60, the things to 60, the emblem, the things to one line, the board altogether, and the words last of all.
  const ways = [[76, 144, true, 18], [76, 60, true, 18], [60, 60, true, 12], [60, 60, false, 12], [44, 60, false, 10], [44, 0, false, 10]]
  const room = ([things, board, , gap]) => foot - 56 - (board && board + 8) - things - gap
  const way = ways.find((one) => room(one) >= (one[2] ? need : least)) ?? ways.at(-1)
  const [things, board, emblem, gap] = way
  const high = Math.min(emblem || !board ? need : least, room(way)), top = foot - high, under = top - gap // without a board there is nothing to leave room for
  places['book and what the card touches'] = [x, under - things, x + inner - (board ? 0 : 52), under]
  places['see the board'] = board ? [x + inner - 44, under - things - 52, x + inner, under - things - 8] : [x + inner - 44, under - 44, x + inner, under]
  places.card = [x, top, x + inner, foot]
  return { form: 'upright', places, clear: { top: 56, bottom: Math.min(h - 56, h - top + gap + things + 8), left: 0, right: 0 }, sheet, tabs: 'along the top', edge: board ? top - gap - Math.min(44, things) : 52, emblem, scrolls: Math.max(0, least - high) }
}

const near = (a, b) => a.every((n, i) => Math.abs(n - b[i]) <= 2)
function check() {
  const faults = []
  const say = (ok, words) => { if (!ok) faults.push(words) }
  for (let w = 320; w <= 2560; w += 1) for (const h of [320, 360, 375, 390, 412, 560, 600, 640, 650, 664, 740, 768, 800, 844, 932, 1024, 1080, 1366, 1440]) {
    if (formOf(w, h) === 'side' && w < 667) continue // the things leave and the card has the window: nothing to measure
    if (formOf(w, h) === 'upright' && h < 640) continue
    for (const ring of ['inner', 'outer']) for (const dealt of [false, true]) for (const touched of dealt ? (ring === 'inner' ? ['keys', 'passport', 'shares', 'picture'] : ['picture', 'passport', 'shares', 'plate']) : [undefined]) {
      const { places, sheet, clear } = placesFor(w, h, { ring, dealt, touched })
      const boxes = Object.entries(places).filter(([, box]) => Array.isArray(box))
      const where = `${w}x${h} ${ring} ${dealt ? touched : 'calm'}`
      for (const [name, [l, t, r, b]] of [...boxes, ['sheet', sheet]]) say(l >= 0 && t >= 0 && r <= w + .01 && b <= h && r - l >= 43.9, `${where}: ${name} ${[l, t, r, b].map(Math.round)}`)
      boxes.forEach(([a, p], i) => boxes.slice(i + 1).forEach(([b, q]) => say(p[2] <= q[0] + .01 || q[2] <= p[0] + .01 || p[3] <= q[1] || q[3] <= p[1], `${where}: ${a} and ${b}`)))
      const things = boxes.filter(([name, box]) => box[1] > 100 && name !== 'whole bay' && box[3] >= h - 26 && formOf(w, h) === 'laptop').map(([, box]) => box).sort((p, q) => p[0] - q[0])
      things.slice(1).forEach((box, i) => say(box[0] - things[i][2] >= 7.9, `${where}: things ${Math.round(box[0] - things[i][2])} apart`))
      if (!dealt) boxes.filter(([name, box]) => box[1] > 100 && name !== 'whole bay').forEach(([name, box]) => say(box[1] >= h - clear.bottom || (formOf(w, h) === 'side' && box[0] >= w - clear.right), `${where}: ${name} stands on what is called clear`))
    }
  }
  const drawn = [
    [[1366, 768], { ring: 'outer' }, 'picture', [32, 534, 282, 742]], [[1366, 768], { ring: 'outer' }, 'book', [336, 586, 586, 742], 27], [[1366, 768], { dealt: true }, 'card', [898, 92, 1334, 742]],
    [[1366, 768], {}, 'seat 6', [906, 0, 1060, 62]], [[390, 844], { ring: 'outer' }, 'picture', [16, 486, 374, 586]], [[390, 844], { ring: 'outer' }, 'dice', [16, 762, 374, 828]],
    [[390, 844], { dealt: true, need: 528, least: 366 }, 'card', [16, 302, 374, 830]], [[390, 844], { dealt: true, need: 528, least: 366 }, 'book and what the card touches', [16, 208, 374, 284]],
    [[390, 844], { dealt: true, need: 634, least: 534 }, 'card', [16, 202, 374, 836], 6],
    [[844, 390], { dealt: true }, 'card', [308, 70, 832, 380]], [[844, 390], { dealt: true }, 'things, upper row', [12, 226, 282, 296]],
    // the drawings of set 4
    [[1024, 768], { dealt: true }, 'card', [592, 92, 992, 742]], [[390, 844], {}, 'picture', [16, 486, 236, 586]], [[390, 844], {}, 'keys', [186, 637, 374, 742]], [[844, 390], { ring: 'outer' }, 'things, upper row', [12, 226, 312, 296]],
    [[768, 1024], { ring: 'outer' }, 'picture', [104, 666, 664, 766]], [[390, 664], { folded: true }, 'strip', [0, 582, 390, 648]], [[390, 664], { dealt: true, need: 528, least: 366 }, 'card', [16, 284, 374, 650]],
    [[390, 664], { dealt: true, need: 528, least: 499 }, 'card', [16, 122, 374, 650]], [[390, 664], { dealt: true, need: 634, least: 534 }, 'card', [16, 110, 374, 650]], [[390, 664], { dealt: true, need: 634, least: 534 }, 'see the board', [330, 56, 374, 100]],
  ]
  for (const [[w, h], how, name, box, slack = 0] of drawn) { const got = placesFor(w, h, how).places[name]; say(near(got, box) || (slack && got.every((n, i) => Math.abs(n - box[i]) <= slack)), `drawing ${w}x${h} ${name}: ${got} and not ${box}`) }
  return faults
}
const FORMS = { deal: { need: 528, least: 366 }, offer: { need: 528, least: 499 }, story: { need: 634, least: 534 } } // measured on the phone drawings
const board = (w, h, { clear }) => `${Math.round(w - clear.left - clear.right)} by ${Math.round(h - clear.top - clear.bottom)}`
/** The numbers and the check are only for a run by itself: the drawings of set 4 take placesFor from here. */
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [w, h] of [[1366, 768], [1366, 650], [1280, 720], [1024, 768], [960, 560], [1920, 1080], [844, 390], [667, 375], [390, 844], [390, 664], [360, 740], [320, 640], [768, 1024]]) {
    const calm = placesFor(w, h, { ring: 'outer' }), form = formOf(w, h)
    const card = (how) => { const p = placesFor(w, h, { dealt: true, ...how }); return `card ${p.places.card.map(Math.round)}, board ${board(w, h, p)}${p.places.emblem !== undefined ? `, emblem ${p.places.emblem}` : ''}${p.emblem === false ? ', no emblem' : ''}${p.scrolls ? `, ${p.scrolls} of words to scroll` : ''}` }
    console.log(`${w}x${h} ${form}: calm board ${board(w, h, calm)}; ${form === 'upright' ? Object.entries(FORMS).map(([name, how]) => `${name}: ${card(how)}`).join('; ') : card({})}; sheet ${calm.sheet.map(Math.round)}, tabs ${calm.tabs}`)
  }
  const faults = check()
  console.log(faults.length ? `${faults.length} faults\n${[...new Set(faults)].slice(0, 25).join('\n')}` : 'Nothing overlaps or leaves the window, and the drawings agree.')
  if (faults.length) process.exitCode = 1
}
