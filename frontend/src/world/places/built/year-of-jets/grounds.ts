import { BoxGeometry, Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { alongLine } from '../../kit/land/rows'
import { NATURE, type Kind } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import { fromGeometry } from '../../kit/shape'
import { shade } from '../../plain/paint'
import { flat, oval } from '../curves'
import type { Work } from '../kind'
import { mix, standing, tuft } from './draw'
import { jet } from './jet'
import { bend, from, GRASS, HARES, POND, UPRIGHT, WATCHER } from './measures'
import { spot } from './terminal'

/** North of the terminal, where people come from: a car park under trees, the road, and a roundabout with an aeroplane on a stand. */
const PARK = { u0: 66, v0: -118, u1: 150, v1: -62 }
const ISLAND: Spot = from(9, 200)
/** A road comes from the west behind the hangars to the roundabout, one leads on to the town, one round the terminal, and one past its back door. */
const ROAD: readonly (readonly Spot[])[] = [
  [[-40, -112], ...bend([40, -104], [62, -104], [ISLAND[0] - 30, ISLAND[1] - 24]), ISLAND],
  [ISLAND, [330, -230]],
  [ISLAND, ...bend([ISLAND[0] + 4, ISLAND[1] + 24], [140, -30], [142, 40]), [150, 120]],
  bend([46, -103], [44, -50], [130, -42], 14),
]
const FENCE: Spot[] = [[-700, -76], [17, -76]]
const EAST_FENCE: Spot[] = [[98, 10], [128, 22], [150, 420]]

/** Oaks, birches and pines: a close belt behind the hangars and the road, and a few by themselves. */
function trees({ plant, whole }: Work) {
  const random = chance(1908)
  const of = new Map<string, { at: Spot; high: number; wide: number; tint: Color }[]>()
  const put = (kind: Kind, [u, v]: Spot, high: number, ring: 0 | 1 | 2 | 3) => {
    const key = `${kind} ${ring}`
    of.set(key, [...(of.get(key) ?? []), { at: [u, v], high, wide: high * NATURE[kind].wide * (0.9 + random() * 0.25), tint: new Color().setRGB(0.66 + random() * 0.28, 0.92 + random() * 0.26, 0.6 + random() * 0.3) }])
  }
  const sort = (): Kind => (['broad', 'broad', 'birch', 'fir', 'broad', 'birch'] as const)[Math.floor(random() * 6)]
  const share = whole ? 1 : 0.7
  const far = whole ? 1 : 0
  for (let i = 0; i < 120 * share; i++) { // behind the hangars
    const u = 20 - random() * 640
    put(sort(), [u, -92 - random() * 46 - (u > -30 ? 18 : 0)], 14 + random() * 8, far)
  }
  for (let i = 0; i < 46 * share; i++) put(sort(), [-24 + random() * 76, -126 - random() * 40], 15 + random() * 7, whole ? 2 : 1) // seen between the hangar and the terminal
  for (let i = 0; i < 60 * share; i++) put(sort(), [60 + random() * 220, -190 - random() * 70], 14 + random() * 8, far)
  for (let i = 0; i < 46 * share; i++) put(sort(), [168 + random() * 50, -30 + random() * 330], 12 + random() * 8, far)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) if (whole || (i + row) % 2) put('broad', [PARK.u0 + 6 + i * 12.5, PARK.v0 + 10 + row * 18], 7.5 + random() * 2, 1) // in the car park
  for (const [u, v] of [[-5, -84], [8, -90], [30, -92]] as const) put('birch', [u, v], 10 + random() * 3, 2)
  for (const t of [0.4, 2.3, 4.6]) put('bush', [ISLAND[0] + Math.sin(t) * 9, ISLAND[1] + Math.cos(t) * 9], 1.6, 1)
  for (const s of [-54, 54]) for (let i = 0; i < 5; i++) { // round the ends of the terminal
    const [u, v] = spot(s + Math.sign(s) * (5 + random() * 2), -8 - i * 2.4)
    put(i % 2 ? 'laurel' : 'bush', [u, v], 1.3 + random() * 0.8, 1)
  }
  for (const [key, list] of of) {
    const [kind, ring] = key.split(' ') as [Kind, string]
    plant(kind, list, Number(ring) as 0)
  }
}

/** Long grass where the concrete ends, bleached by the wind, with a few daisies in it. */
function edges({ to, whole, detail }: Work) {
  const random = chance(77)
  const tones = ['#a3a05c', '#869250', '#aaa468', '#748644'].map((tone) => new Color(tone))
  const blades = to.shape('tuft of long grass', () => tuft(9))
  const grow = (spots: readonly { at: Spot; size: number }[], y = GRASS) => to.crowd(blades, spots.map(({ at: [u, v], size }, i) => ({ at: [u, y, v], turn: random() * 6.3, size, colour: tones[i % 4] })), { name: 'own long grass', frame: 'building', finish: 'blade', receives: true })
  const n = whole ? 1700 : detail.shadows ? 560 : 140
  grow(Array.from({ length: n }, (_, i) => {
    const where = i % 10
    const at: Spot = where < 6 ? [-66 - random() ** 1.5 * 200, 50.4 + random() ** 1.4 * 15] : where < 8 ? [-60 + random() * 184, 66.8 + random() ** 2 * 9] : [122.8 + random() ** 2 * 7, 24 + random() * 42]
    return { at, size: 0.45 + random() * 0.45 }
  }).filter(({ at: [u, v] }) => v > 66.5 || u > 0 || (u < -94 && Math.abs(u + 330) > 22)))
  grow(Array.from({ length: whole ? 1300 : detail.shadows ? 340 : 190 }, () => { // and where the hares sit
    const [ahead, aside] = [3.5 + random() ** 0.8 * 26, random() - 0.5]
    const [u, v] = random() < 0.68 ? WATCHER : UPRIGHT
    const at: Spot = [u - ahead * 0.38 + aside * ahead * 0.95, v - ahead * 0.925 - aside * ahead * 0.39]
    return { at, size: 0.12 + random() ** 2 * 0.3 }
  }).filter(({ at: [u, v] }) => !HARES.some(({ at: [a, b] }) => Math.hypot(u - a, v - b) < 0.45)))
  const [pu, pv] = POND
  grow(Array.from({ length: whole ? 420 : detail.shadows ? 150 : 90 }, () => { // reeds round the pond
    const t = random() * Math.PI * 2
    const r = 1 + random() * 0.14
    return { at: [pu + Math.sin(t) * 26 * r, pv + Math.cos(t) * 13 * r] as Spot, size: 1.3 + random() * 1.1 }
  }))
}

const PAINTS = ['#1d2126', '#c9cbcd', '#5f666d', '#24384f', '#e0dfda', '#5a2530', '#33413a']
function cars({ cars: park, to, whole }: Work) {
  if (!whole) return
  const random = chance(4)
  const spots: { at: Spot; turn: number; colour: string }[] = []
  for (let row = 0; row < 3; row++) for (let i = 0; i < 24; i++) if (random() < 0.62) {
    spots.push({ at: [PARK.u0 + 5.5 + i * 3.1, PARK.v0 + 4.8 + row * 18 + (i % 2) * 0.3], turn: random() < 0.5 ? 0 : Math.PI, colour: PAINTS[Math.floor(random() * PAINTS.length)] })
  }
  const near = spots.filter((_, i) => i % 3 === 0)
  park(near.concat([{ at: [57.4, -66.8], turn: 0.76, colour: '#17181c' }, { at: [74.6, -54.4], turn: 1.1, colour: '#c9cbcd' }]))
  // the others are a body and a dark band of glass, which is all one sees of them from the field
  const rest = spots.filter((_, i) => i % 3)
  for (const [key, wide, y0, high, long, finish] of [['car body', 1.8, 0.35, 0.68, 4.4, 'cloth'], ['car glass', 1.5, 1.0, 0.44, 2.3, 'cloth']] as const) {
    to.crowd(to.shape(key, () => fromGeometry(new BoxGeometry(wide, high, long).translate(0, y0 + high / 2, 0), ['position', 'normal'])), rest.map(({ at: [u, v], turn, colour }) => ({ at: [u, GRASS, v], turn, colour: new Color(key === 'car glass' ? '#1a2026' : colour) })), { name: 'cars afar', frame: 'building', finish, casts: true, spare: 'detail' })
  }
}

export function grounds(work: Work) {
  const { k, at, whole, detail } = work
  trees(work)
  edges(work)
  cars(work)
  k.group = 'own fences'
  for (const line of [FENCE, EAST_FENCE]) {
    alongLine(k, 'railing', flat(line), at, { high: 2.6, thick: 0.05, colour: '#2c4636', foot: 0, step: 12 })
  }
  k.group = 'own hedges'
  alongLine(k, 'hedge', [PARK.u0 - 3, PARK.v1 - 14, PARK.u0 - 3, PARK.v0 + 14], at, { high: 1.1, thick: 1.2, colour: '#3c5a30', step: 4 })
  k.group = 'own pond'
  k.cap('pond', oval(POND, 25, 12.5, 0, 360, whole ? 40 : 20).slice(1), GRASS + 0.04, '#ffffff')
  // the aeroplane on its stand, in the middle of the roundabout
  k.group = 'own monument'
  const [u, v] = ISLAND
  const y = at(u, v)
  k.lathe('ashlar', u, v, [[2.2, y - 0.5], [2, y + 0.5], [0.9, y + 0.6], [0.35, y + 3.4], [0.2, y + 5]], '#bdb9ae', 12)
  const silver = '#c9cdd0'
  if (detail.shadows) jet(standing(k, [u, v], y + 4.4, 0.7, 0.36).within(0, 0, 0, 0, -0.22), 0, { body: 'steel', white: silver, fin: silver, sweep: silver, covered: true })
  k.group = 'own lamp posts'
  for (const [pu, pv] of [[60, -66], [60, -94], [100, -56], [132, -50], [100, -88], [132, -88], [36, -94]] as const) {
    k.lathe('steel', pu, pv, [[0.11, at(pu, pv)], [0.06, at(pu, pv) + 6]], '#8f9498', 6)
    k.lathe('glow', pu, pv, [[0, at(pu, pv) + 5.95], [0.32, at(pu, pv) + 6], [0.3, at(pu, pv) + 6.14], [0, at(pu, pv) + 6.2]], '#fff0d2', 8)
  }
}

const [MOWN, STRAW, TAR] = ['#6d8a47', '#98a05c', '#56585a']
/** The grass beside the concrete, long and pale along its edges, and the roads and the car park behind the terminal. */
export function paintGround(pen: Pen) {
  const trace = (line: readonly Spot[], close = false) => {
    pen.beginPath()
    if (close) line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    else {
      pen.moveTo(...line[0])
      for (let i = 1; i < line.length - 1; i++) pen.quadraticCurveTo(...line[i], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2)
      pen.lineTo(...line[line.length - 1])
    }
    if (close) pen.closePath()
  }
  pen.fillStyle = MOWN
  pen.fillRect(-260, -260, 520, 520)
  const random = chance(21)
  for (let i = 0; i < 260; i++) { // no meadow is one green
    const [u, v, r] = [(random() - 0.5) * 420, (random() - 0.5) * 420, 4 + random() * 16]
    const fade = pen.createRadialGradient(u, v, 0, u, v, r)
    const tone = random() < 0.5 ? '150,162,88' : '66,98,42'
    fade.addColorStop(0, `rgba(${tone},.3)`)
    fade.addColorStop(1, `rgba(${tone},0)`)
    pen.fillStyle = fade
    pen.fillRect(u - r, v - r, r * 2, r * 2)
  }
  for (let v = 92, i = 0; v < 260; v += 6, i++) { // mown in broad passes along the field
    pen.fillStyle = i % 2 ? 'rgba(198,206,130,.08)' : 'rgba(40,66,24,.08)'
    pen.fillRect(-260, v, 520, 6)
  }
  for (let i = 0; i < 5200; i++) { // long stalks by the edges
    const along = random()
    const [u, v] = i % 3 ? [-62 - random() * 200, mix(50, 67, along)] : i % 2 ? [-62 + random() * 190, 66 + along ** 2 * 14] : [124 + along ** 2 * 10, 18 + random() * 50]
    pen.fillStyle = random() < 0.6 ? 'rgba(178,170,104,.5)' : 'rgba(96,116,58,.45)'
    pen.fillRect(u, v, 0.1 + random() * 0.12, 0.3 + random() * 0.9)
  }
  pen.fillStyle = STRAW
  pen.fillRect(-262, 49.7, 200, 1.6)
  pen.fillRect(-62, 65.8, 185, 1.6)
  pen.fillRect(121.8, 20, 1.4, 47)
  pen.lineCap = pen.lineJoin = 'round'
  for (const [extra, colour] of [[0.7, '#b0ada2'], [0, TAR]] as const) {
    for (const line of ROAD) {
      trace(line)
      pen.strokeStyle = colour
      pen.lineWidth = 7 + extra
      pen.stroke()
    }
    pen.beginPath()
    pen.arc(...ISLAND, 21 + extra / 2, 0, 7)
    pen.fillStyle = colour
    pen.fill()
  }
  pen.beginPath()
  pen.arc(...ISLAND, 12.6, 0, 7)
  pen.fillStyle = '#b0ada2'
  pen.fill()
  pen.beginPath()
  pen.arc(...ISLAND, 12.2, 0, 7)
  pen.fillStyle = '#7f9a4c'
  pen.fill()
  pen.fillStyle = TAR
  pen.fillRect(PARK.u0, PARK.v0, PARK.u1 - PARK.u0, PARK.v1 - PARK.v0)
  pen.fillStyle = 'rgba(226,224,214,.75)'
  for (let row = 0; row < 3; row++) for (let i = 0; i <= 24; i++) pen.fillRect(PARK.u0 + 4 + i * 3.1, PARK.v0 + 2.4 + row * 18, 0.12, 5)
  pen.fillStyle = '#6f8a45'
  for (let row = 0; row < 3; row++) pen.fillRect(PARK.u0 + 3, PARK.v0 + 8.4 + row * 18, 78, 2.6)
  pen.fillStyle = '#a5a29a' // a path of pale slabs round the back of the terminal
  for (let s = -52; s < 53; s += 1) {
    const [u, v] = spot(s, -24 - 15 * Math.exp(-((s / 17) ** 2)))
    pen.beginPath()
    pen.arc(u, v, 2, 0, 7)
    pen.fill()
  }
  for (let s = -52; s < 53; s += 4) shade(pen, ...spot(s, -20 - 15 * Math.exp(-((s / 17) ** 2))), 5, 0.34)
  for (let v = -56; v < -4; v += 4) shade(pen, -18, v, 3, 0.3)
  trace(oval(POND, 28, 15, 0, 360, 30), true)
  pen.fillStyle = '#6a6c3e'
  pen.fill()
}
