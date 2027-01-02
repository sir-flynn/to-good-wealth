import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { JUNIPER, type Ledge } from './cliffs'
import type { Fine } from './carving'
import { inside } from './mass'
import { BANDED, DEEP, MOUTH, OUTER, outer, SAND, SHADE, siq, SIQ_END, STREAK, SUN, TOMBS } from './measures'
import { mix, noise, rough, smooth } from '../../kit/noise'
import { between, Sheets, tone } from './sheets'

/** The grating over the older tombs, to the right of the steps. */
const GRATE = { u0: 2.6, u1: 12, v0: 5, v1: 8.6 }

/** Where everybody walks, from the Siq to the steps. */
const way = (v: number) => 2.6 * smooth(10, 46, v)

/** The height of the sand: trodden flat in the middle and before the front, and blown up against the rock. */
export function sandAt(u: number, v: number) {
  const deep = inside(u, v)
  const before = smooth(9, 3, v) * smooth(17, 13, Math.abs(u))
  const grate = smooth(2.2, 0, Math.hypot(Math.max(0, GRATE.u0 - u, u - GRATE.u1), Math.max(0, GRATE.v0 - v, v - GRATE.v1)))
  const drift = smooth(0.5, 0.78, noise(u * 0.13 + 3, 6, v * 0.34)) * smooth(2, 5, Math.abs(u - way(v))) * smooth(14, 24, v) * 0.34 // long low drifts, off the way
  const gorge = smooth(MOUTH - 2.5, MOUTH + 1.5, v) * (Math.abs(u) < 90 ? 1 : 0) // nothing blows in there
  return (rough(u * 0.16, 2, v * 0.16, 3) * 0.55 + drift + smooth(-3.4, 1.6, deep) * (0.35 + noise(u * 0.2, 4, v * 0.2) * 0.9)) * (1 - before) * (1 - grate) * (1 - gorge * 0.94) + siq(v).floor * gorge
}

function floors(sheets: Sheets, fine: Fine) {
  sheets.group = 'sand'
  const pale = tone(SAND)
  const paint = (_: number, __: number, [u, , v]: Point) => {
    const path = smooth(6, 1, Math.abs(u - way(v))) * smooth(2, 9, v)
    const drift = smooth(0.48, 0.74, noise(u * 0.13 + 3, 6, v * 0.34)) * (1 - path)
    const gravel = smooth(0.5, 0.75, noise(u * 0.21, 8, v * 0.3)) * (1 - drift) * (1 - path * 0.6)
    let now = between(pale, tone('#d3a98b'), path * 0.55 + drift * 0.7 + noise(u * 0.3, 1, v * 0.3) * 0.25)
    now = between(between(now, tone('#99705c'), gravel * 0.6), tone('#a8785d', 0.95), smooth(-3, 1.5, inside(u, v)))
    // the sunlit rock lights the sand in the shade, the more the nearer
    const lit = smooth(46, 20, v)
    return [now[0] * (0.94 + lit * 0.3), now[1] * (0.92 + lit * 0.16), now[2] * (0.92 + lit * 0.06)] as const
  }
  const step = [3, 2.2, 1.1, 0.8][fine]
  const lines = (from: number, to: number, by: number, held: readonly number[] = []) => {
    const all = Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by).filter((at) => !held.some((each) => Math.abs(each - at) < by * 0.55))
    return [...all, ...held].sort((a, b) => a - b)
  }
  const [us, vs] = [lines(-42, 46, step, [GRATE.u0, GRATE.u1]), lines(1.4, MOUTH + 2, step, [GRATE.v0, GRATE.v1])]
  sheets.net('sand', vs.length, us.length, (i, j) => {
    const [u, v] = [us[j], vs[vs.length - 1 - i]]
    return [u, sandAt(u, v), v]
  }, paint, {
    skip(i, j) {
      const [u, v] = [(us[j] + us[j + 1]) / 2, (vs[vs.length - 1 - i] + vs[vs.length - 2 - i]) / 2]
      return inside(u, v) > 4 || (u > GRATE.u0 && u < GRATE.u1 && v > GRATE.v0 && v < GRATE.v1)
    },
  })
  // the floor of the Siq, and that of the way out to the north-west
  const along = fine > 1 ? 130 : 64
  const out = (i: number) => MOUTH + 1.4 + (SIQ_END - MOUTH) * (i / (along - 1)) ** 1.7
  sheets.net('sand', along, 7, (i, j) => {
    const v = out(along - 1 - i)
    const { u, half, floor } = siq(v)
    const aside = (j / 6 * 2 - 1) * (half + 1.6)
    return [u + aside, v < MOUTH + 5 ? sandAt(u + aside, v) - 0.02 : floor + Math.abs(aside / half) ** 3 * 0.25, v]
  }, (i, j) => tone('#ad8268', (0.86 + noise(i * 0.7, j, 3) * 0.2) * [0.5, 0.8, 1, 1, 1, 0.8, 0.5][j]))
  const far = fine > 1 ? 44 : 22
  sheets.net('sand', 9, far, (i, j) => {
    const u = mix(45, OUTER.to + 12, j / (far - 1))
    const { v, half } = outer(Math.min(u, OUTER.to))
    const aside = (1 - i / 8 * 2) * (half + 3)
    return [u, sandAt(u, v + aside) - (j ? 0 : 0.03), v + aside]
  }, paint)
}

/** Worn slabs that are left of the old road, before the steps and where the Siq comes out. */
function slabs(sheets: Sheets, fine: Fine) {
  const random = chance(106)
  sheets.group = 'old road'
  const put = (u: number, v: number, size: number) => {
    const corners = Array.from({ length: 7 }, (_, i) => [i / 7 * 6.283 + random() * 0.5, size * (0.62 + random() * 0.6)])
    const [y, up] = [sandAt(u, v), 0.025 + random() * 0.045]
    sheets.net('carved', 3, 7, (i, j) => [u + Math.sin(corners[j][0]) * corners[j][1] * [1.02, 1, 0][i], y + [-0.2, up, up + 0.01][i], v + Math.cos(corners[j][0]) * corners[j][1] * [1.02, 1, 0][i]], tone(random() < 0.5 ? '#a87b66' : '#b88d77'), { loop: true })
  }
  for (let i = 0; i < (fine > 1 ? 46 : 16); i++) {
    const [u, v] = [(random() - 0.5) * 17, 2.9 + random() ** 1.5 * 8]
    if (u < GRATE.u0 - 1 || v > GRATE.v1 + 1) put(u, v, 0.45 + random() * 0.5)
  }
  // the road itself, as the Romans laid it: whole where the Siq comes out, and lost under the sand further on
  const [wide, deep] = fine > 1 ? [1.02, 0.84] : [1.5, 1.3]
  for (let v = MOUTH + 13; v > 20; v -= deep) for (let n = -2; n <= 2; n++) {
    const left = 0.94 - smooth(MOUTH - 3, 24, v) * 0.72 - Math.abs(n) * 0.06
    const [a, b] = [random(), random()]
    if (a > left || (v > MOUTH && Math.abs(n) * wide > siq(v).half)) continue
    const [u, w] = [way(Math.min(v, 46)) + n * wide + (Math.round(v / deep) % 2) * wide * 0.5 - wide * 0.25 + (b - 0.5) * 0.14, v + (random() - 0.5) * 0.14]
    const [x, z, turn, up, lean] = [wide * (0.43 + random() * 0.07), deep * (0.41 + random() * 0.08), (random() - 0.5) * 0.16, 0.016 + random() * 0.034, (random() - 0.5) * 0.03]
    const chipped = Math.floor(random() * 11)
    const colour = tone(['#bd9781', '#b0866f', '#c5a18a', '#a67d69'][Math.floor(random() * 4)], 0.9 + random() * 0.2)
    const corner = (j: number, by: number): Spot => { // eight of them, so that none is sharp, and one is broken off
      const [p, q] = [[-1, -0.72], [-0.72, -1], [0.72, -1], [1, -0.72], [1, 0.72], [0.72, 1], [-0.72, 1], [-1, 0.72]][7 - j]
      const off = by * (j === chipped ? 0.62 : 1)
      return [p * x * off * Math.cos(turn) + q * z * off * Math.sin(turn), q * z * off * Math.cos(turn) - p * x * off * Math.sin(turn)]
    }
    sheets.net('carved', 4, 8, (i, j) => {
      const [p, q] = corner(j, [1.01, 1, 0.94, 0][i])
      return [u + p, sandAt(u + p, w + q) + [-0.15, up - 0.012, up, up + 0.004][i] + p * lean, w + q]
    }, (i) => [colour[0] * [0.72, 0.9, 1.06, 1][i], colour[1] * [0.72, 0.9, 1.06, 1][i], colour[2] * [0.72, 0.9, 1.06, 1][i]], { loop: true })
  }
}

/** The low channel cut along one wall of the Siq that brought the water in. */
function channel(sheets: Sheets) {
  sheets.group = 'channel'
  const rows = 28
  sheets.net('carved', rows, 5, (i, j) => {
    const v = mix(MOUTH + 46, MOUTH + 4, i / (rows - 1))
    const { u, half, floor } = siq(v)
    const [aside, up] = [[-0.5, 0.62], [0.12, 0.62], [0.16, 0.36], [0.42, 0.36], [0.5, 0.7]][4 - j]
    const end = i < rows - 1 ? 1 : 0 // it runs out into the rock
    return [u + half - 0.12 - aside * 0.9 * end + 0.2 + (1 - end) * 0.6, floor + up + 0.12, v]
  }, (i, j) => tone('#a8735f', (j === 2 || j === 1 ? 0.6 : 1) * (0.9 + noise(i, j, 2) * 0.2)))
}

/** Plain tombs in the walls of the way out: a door, flat pillars at the corners, and steps of stone over them. */
function tombs(k: Kit) {
  k.group = 'tombs'
  const TOMB = '#bb8571'
  const place = (u: number, side: 1 | -1, wide: number, high: number, stand: number) => {
    const spot = (at: number): Spot => [at, outer(at).v - side * (outer(at).half + 0.1)]
    const W = side > 0 ? wall(spot(u + wide / 2), spot(u - wide / 2)) : wall(spot(u - wide / 2), spot(u + wide / 2))
    const [long, y] = [W.length, stand]
    const S = 'carved'
    k.block(S, W, 0, long, y - 1.5, y + high, -2.5, 0.35, TOMB)
    for (const s of [0, long - long * 0.12]) k.block(S, W, s, s + long * 0.12, y, y + high * 0.72, 0.35, 0.55, '#c38f7b')
    k.block(S, W, -0.15, long + 0.15, y + high * 0.72, y + high * 0.8, 0.35, 0.85, '#c79481')
    k.block(S, W, 0.05, long - 0.05, y + high * 0.8, y + high * 0.84, 0.35, 0.5, SHADE)
    for (let i = 0; i < 4; i++) for (const half of [0, 1]) { // crow steps that climb from the middle outwards
      const w = long * 0.1
      const a = half ? long / 2 + i * w : long / 2 - (i + 1) * w
      k.block(S, W, a + 0.02, a + w - 0.02, y + high * 0.84, y + high * (0.87 + i * 0.035), 0.35, 0.6, TOMB, 'b')
    }
    const [d, h] = [Math.min(1.1, long * 0.12), high * 0.42]
    k.face('dark', W, long / 2 - d, long / 2 + d, y, y + h, 0.37, DEEP)
    for (const s of [long / 2 - d - 0.35, long / 2 + d]) k.block(S, W, s, s + 0.35, y, y + h, 0.35, 0.6, BANDED)
    k.block(S, W, long / 2 - d - 0.55, long / 2 + d + 0.55, y + h, y + h + 0.5, 0.35, 0.8, '#c79481')
  }
  for (const [u, side, wide, high, stand] of TOMBS) place(u, side, wide, high, stand)
}

/** What fell from the cliffs, heaped along their foot, most of it at the closed end. */
function stones(sheets: Sheets, fine: Fine) {
  const random = chance(551)
  sheets.group = 'fallen rock'
  const put = (u: number, v: number, size: number, sides: number) => {
    const shade = 0.82 + random() * 0.34
    const [a, b, c] = [size * (0.8 + random() * 0.5), size * (0.55 + random() * 0.4), size * (0.75 + random() * 0.5)]
    sheets.boulder('cliff', [u, sandAt(u, v) + b * 0.45, v], [a, b, c], random() * 20, (_, __, [, y]) => tone(random() < 0.02 ? STREAK : '#b27a66', shade * (0.72 + 0.28 * smooth(0, b, y))), sides)
  }
  for (const [u, v, size] of [[-33.5, 14.2, 2.9], [-36.4, 19.4, 1.9], [-29.4, 11.6, 1.6], [-30, 17, 1], [-26, 10.6, 0.8], [-8.6, 34.6, 1.55], [27, 12.6, 1.6], [30, 15, 0.9], [20.5, 43.4, 1.3]]) put(u, v, size, fine > 1 ? 15 : 9)
  const count = [26, 46, 170, 230][fine]
  for (let i = 0, tries = 0; i < count && tries < count * 40; tries++) {
    const [u, v] = [-40 + random() * 92, 4 + random() * 43]
    const deep = inside(u, v)
    if (deep > 0.9 || deep < -1.2 - random() ** 3 * 9 || (Math.abs(u) < 17 && v < 14) || (Math.abs(u - 3) < 4 && v > 40) || (u < -2 && u > -13 && v > 32)) continue
    put(u, v, 0.12 + random() ** 4 * 1.1 + smooth(-20, -36, u) * random() * 0.5, fine > 1 ? 7 : 6)
    i++
  }
}

/** Pebbles where nobody has kicked them away, and the sunbeams that come over the south-eastern cliff. */
function small({ to }: Work, sheets: Sheets, fine: Fine) {
  const random = chance(31)
  const spots = Array.from({ length: [60, 110, 560, 760][fine] }, (_, i): Spot => (i % 2 ? [(random() - 0.35) * 44, 27 + random() * 17] : [(random() - 0.5) * 70, 9 + random() * 36])).filter(([u, v]) => inside(u, v) < -0.5 && random() < smooth(0.5, 4, Math.abs(u - way(v))) && noise(u * 0.35, 5, v * 0.35) > 0.42)
  to.crowd(to.shape('pebble', () => {
    const one = new Sheets()
    one.boulder('soft', [0, 0.3, 0], [1, 0.6, 0.8], 4, tone('#ffffff'), 6)
    return one.shape()
  }), spots.map(([u, v]) => ({ at: [u, sandAt(u, v) - 0.01, v], turn: random() * 6.3, size: 0.03 + random() ** 3 * 0.11, colour: new Color(random() < 0.3 ? '#8a5a4a' : '#a98068') })), { name: 'pebbles', frame: 'building', finish: 'soft', receives: true, spare: 'detail' })
  if (fine < 3) return
  sheets.group = 'sunbeams'
  for (const [u, v, wide, strength] of [[-27, 9, 7, 0.2], [-18, 6, 5, 0.26], [-10.5, 8, 4, 0.2], [-3, 5, 6, 0.1], [7, 7, 5, 0.09], [-22, 15, 4, 0.18]]) {
    sheets.net('dust', 2, 9, (i, j) => [u + (j / 8 - 0.5) * wide + SUN[0] * 74 * i, 0.1 + SUN[1] * 74 * i, v + SUN[2] * 74 * i], (i, j) => [j / 8, i, strength])
  }
}

/** A low steel rail round the grating, two benches, and an awning of goat hair by the wall across. */
function furniture(k: Kit, sheets: Sheets, fine: Fine) {
  const { u0, u1, v0, v1 } = GRATE
  k.group = 'rail'
  k.quad('dark', [u0, -0.28, v1], [u1, -0.28, v1], [u1, -0.28, v0], [u0, -0.28, v0], '#2a1a15')
  for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]] as [Spot, Spot][]) k.face('carved', wall(a, b), 0, wall(a, b).length, -0.3, 0.12, 0, '#8f6350')
  const bars = fine > 1 ? 40 : 16
  for (let i = 1; i < bars; i++) k.box('steel', [u0 + (u1 - u0) * i / bars - 0.02, -0.06, v0], [u0 + (u1 - u0) * i / bars + 0.02, -0.01, v1], '#8f8a85')
  for (const v of [v0 + 1.2, v0 + 2.4]) k.box('steel', [u0, -0.08, v - 0.04], [u1, 0, v + 0.04], '#8f8a85')
  const post = (u: number, v: number) => k.lathe('steel', u, v, [[0.03, -0.1], [0.03, 0.95]], '#6b6662', 6)
  for (let i = 0; i <= 6; i++) for (const v of [v0 - 0.15, v1 + 0.15]) post(mix(u0 - 0.15, u1 + 0.15, i / 6), v)
  for (const u of [u0 - 0.15, u1 + 0.15]) post(u, (v0 + v1) / 2)
  for (const y of [0.5, 0.93]) {
    for (const v of [v0 - 0.15, v1 + 0.15]) k.box('steel', [u0 - 0.17, y - 0.022, v - 0.022], [u1 + 0.17, y + 0.022, v + 0.022], '#77716d', '')
    for (const u of [u0 - 0.15, u1 + 0.15]) k.box('steel', [u - 0.022, y - 0.022, v0 - 0.17], [u + 0.022, y + 0.022, v1 + 0.17], '#77716d', '')
  }
  k.group = 'benches'
  for (const u of [12.4, 22.8]) {
    const [v, y] = [42.3, sandAt(u, 42.3)]
    for (let i = 0; i < 4; i++) k.box('boards', [u - 1, y + 0.43, v - 0.24 + i * 0.13], [u + 1, y + 0.48, v - 0.13 + i * 0.13], i % 2 ? '#8b6a4c' : '#7d5d42', '')
    for (const side of [-0.8, 0.8]) k.box('boards', [u + side - 0.05, y - 0.1, v - 0.2], [u + side + 0.05, y + 0.43, v + 0.24], '#664a35')
  }
  sheets.group = 'awning'
  const [au, av] = [17.6, 41]
  const hang = (i: number, j: number): Point => {
    const [s, t] = [j / 10, i / 8]
    const sag = Math.sin(s * Math.PI * 2) ** 2 * 0.22 * (1 - 0.4 * t) + Math.sin(t * Math.PI) * 0.2
    return [au - 3.2 + s * 6.4, sandAt(au, av) + mix(2.05, 2.75, t) - sag - (i === 0 ? 0.35 : 0), av - 1.9 + t * 3.9 + (i === 0 ? 0.48 : 0)]
  }
  sheets.net('soft', 9, 11, (i, j) => hang(8 - i, j), (i, j) => tone(j % 5 === 2 ? '#8f7a62' : '#4a382d', 0.9 + noise(i, j, 1) * 0.25))
  for (const s of [0, 5, 10]) for (const [row, lean] of [[1, -0.25], [8, 0]]) {
    const [u, y, v] = hang(row, s)
    sheets.limb('soft', [[u, sandAt(u, v) - 0.1, v + lean], [u, y + 0.1, v]], [0.045, 0.035], tone('#6f543d'), 5)
  }
  for (const s of [0, 10]) { // its ropes
    const [u, y, v] = hang(1, s)
    sheets.limb('soft', [[u, y, v], [u + (s ? 0.9 : -0.9), sandAt(u, v - 2) + 0.02, v - 2.1]], [0.014, 0.014], tone('#b59b7c'), 4)
  }
}

/** Paper bags with sand in them, and a candle in each at night: put by in a row beside the stall until the evening. */
function bags({ to, detail }: Work) {
  const random = chance(200)
  const spots = Array.from({ length: 8 }, (_, i): Spot => [21.4 + i * 0.5, 40.2 + i * 0.05 + random() * 0.05])
  to.crowd(to.shape('paper bag', () => {
    const sheets = new Sheets()
    sheets.net('soft', 4, 8, (i, j) => { // folded over at the top, and dented
      const a = (j + 0.5) / 8 * Math.PI * 2
      const by = [1, 1.02, 1.05, 0.97][i] * (j % 2 ? 1 : 0.96)
      return [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * 0.1 * by, [0, 0.15, 0.27, 0.275][i], Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * 0.07 * by]
    }, (i, j) => tone('#a5805a', [0.7, 0.95, 1.1, 0.9][i] * (j % 2 ? 1 : 0.9)), { loop: true })
    sheets.net('soft', 2, 2, (i, j) => [j ? 0.095 : -0.095, 0.13, i ? -0.065 : 0.065], tone('#c9a47c'))
    return sheets.shape()
  }), spots.map(([u, v]) => ({ at: [u, sandAt(u, v) - 0.01, v], turn: (random() - 0.5) * 0.7, size: 0.95 + random() * 0.15 })), { name: 'paper bags', frame: 'building', finish: 'soft', casts: detail.mouldings, receives: true })
}

/** Oleanders where the water gathers, a juniper on its ledge, and dusty shrubs in the cracks. */
function growing({ to, plant, flowers, detail }: Work, sheets: Sheets, ledges: readonly Ledge[], fine: Fine) {
  const random = chance(77)
  const shrubs: { at: Spot; high: number; y: number }[] = [[33.6, 14.6, 2.5], [35.6, 17, 2], [-36.4, 36, 2.3], [-14.6, 45.4, 1.5], [24.6, 45, 1.8]].map(([u, v, high]) => ({ at: [u, v] as Spot, high, y: sandAt(u, v) - 0.1 }))
  plant('laurel', shrubs, 3)
  // none of them is a ball: lower ones lean out of it on either side
  if (fine) plant('laurel', shrubs.flatMap(({ at: [u, v], high }, i) => [[0.7, 0.3, 0.84], [-0.62, 0.42, 0.7], [0.2, -0.6, 0.74], [-0.95, -0.35, 0.5]].map(([a, b, by]) => {
    const spot: Spot = [u + a * high * 0.62, v + b * high * 0.62]
    return { at: spot, high: high * by * (0.9 + noise(i, a * 9, 2) * 0.3), wide: high * by * 0.66, y: sandAt(...spot) - 0.12, tint: new Color(1.2, 1.16, 1.15).multiplyScalar(0.95 + noise(i, b * 9, 4) * 0.35) }
  })), 2)
  flowers(shrubs.slice(0, 3).flatMap(({ at: [u, v], high, y }) => Array.from({ length: fine ? 34 : 16 }, () => {
    const [a, h] = [random() * 6.3, 0.45 + random() * 0.5]
    const out = high * 0.46 * Math.sqrt(1 - (h - 0.5) ** 2) * (1.1 - h * 0.4) * (fine ? 1.2 + random() * 0.45 : 1)
    return { at: [u + Math.sin(a) * out, v + Math.cos(a) * out] as const, y: y + high * h * (fine ? 0.94 : 1), size: 0.3 + random() * 0.1, colour: random() < 0.7 ? '#e58fa6' : '#f3d9dd' }
  })), 'flower', true)
  const near = ledges.filter(({ level, up }) => level > 0.55 && up > 3 && up < 52)
  const taken: Point[] = []
  const wanted = detail.shadows ? detail.mouldings ? 78 : 34 : 22
  const tufts: { at: Spot; high: number; y: number; wide: number; tint: Color }[] = []
  for (let tries = 0; tries < 1500 && tufts.length < wanted && near.length; tries++) {
    const { at, out } = near[Math.floor(random() * near.length)]
    if (taken.some((p) => Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) < 2.6)) continue
    taken.push(at)
    const high = 0.35 + random() ** 2 * 0.8
    tufts.push({ at: [at[0] - out[0] * 0.1, at[2] - out[1] * 0.1], y: at[1] - high * 0.35, high, wide: high * (1 + random() * 0.7), tint: new Color(1.75, 1.12, 1.25).multiplyScalar(0.72 + random() * 0.4) })
  }
  plant('bush', tufts, 1)
  // tussocks of dry grass, where the sand lies deepest
  const dry: Spot[] = [[11.5, 31.5], [22, 29.6], [-12.5, 30], [16.4, 34.6], [38, 29.6], [36.5, 20.4], [-10.4, 38.8], [8.7, 37.4], [-24, 31], [-27, 22], [-17.4, 41], [29.6, 36]]
  const tussocks = dry.flatMap(([u, v], i) => Array.from({ length: fine > 1 ? 7 : fine ? 4 : 2 }, (_, n) => {
    const spot: Spot = [u + Math.sin(n * 2.4 + i) * n * 0.16, v + Math.cos(n * 2.4 + i) * n * 0.13]
    return { at: [spot[0], sandAt(...spot) - 0.02, spot[1]] as Point, turn: n * 1.7 + i, size: 0.3 + noise(i, n, 5) * 0.42, colour: new Color(['#c2a673', '#a98c5f', '#b9a27c'][(i + n) % 3]) }
  }))
  to.crowd(to.shape('dry grass', () => {
    const one = new Sheets()
    const blades = fine > 1 ? 24 : 13
    for (let n = 0; n < blades; n++) {
      const [a, lean, high] = [n * 2.4, 0.15 + noise(n, 1, 1) * 0.6, 0.6 + noise(n, 2, 1) * 0.6]
      const [x, z] = [Math.sin(a), Math.cos(a)]
      one.net('soft', 3, 2, (r, c) => [x * (0.04 + lean * [0, 0.35, 1][r]) + (c ? 1 : -1) * z * [0.022, 0.018, 0.003][r], high * [0, 0.62, 1][r] * (1 - lean * 0.35), z * (0.04 + lean * [0, 0.35, 1][r]) - (c ? 1 : -1) * x * [0.022, 0.018, 0.003][r]], (r) => tone('#ffffff', [0.5, 0.8, 1][r]))
    }
    return one.shape()
  }), tussocks, { name: 'dry grass', frame: 'building', finish: 'soft', casts: detail.mouldings, receives: true })
  juniper(ledges)
  function juniper(ledges: readonly Ledge[]) { // old and crooked, half of it dead, on a ledge that the whole plaza sees
    const far = ({ at: [u, y, v] }: Ledge) => Math.hypot(u - JUNIPER.u, (y - JUNIPER.y - 0.1) * 2, Math.max(0, v - JUNIPER.v) * 9)
    const home = ledges.reduce((best, each) => (far(each) < far(best) ? each : best))
    const [a, b] = home.out
    const at = (along: number, up: number, out: number): Point => [home.at[0] + (b * along + a * out) * 1.6, home.at[1] + up * 1.6, home.at[2] + (b * out - a * along) * 1.6]
    sheets.group = 'juniper'
    const bark = (i: number, j: number) => tone(j % 3 ? '#7a6656' : '#57463b', 0.85 + noise(i, j, 8) * 0.3)
    const limb = (line: Point[], radii: number[]) => sheets.limb('soft', line, radii, bark, fine > 1 ? 7 : 5)
    limb([at(0, -0.5, 0), at(0.15, 0.5, 0.15), at(-0.2, 1.1, 0.4), at(0.15, 1.75, 0.55), at(0.75, 2.3, 0.5), at(0.95, 3, 0.35)], [0.42, 0.33, 0.28, 0.24, 0.17, 0.06])
    limb([at(-0.2, 1.1, 0.4), at(-0.9, 1.5, 0.7), at(-1.5, 1.6, 0.9), at(-2.1, 2, 0.9)], [0.2, 0.15, 0.11, 0.04])
    limb([at(0.15, 1.75, 0.55), at(-0.3, 2.4, 0.6), at(-0.55, 3.1, 0.3)], [0.16, 0.1, 0.04])
    limb([at(0.75, 2.3, 0.5), at(1.5, 2.3, 0.8), at(2.1, 2.6, 0.8)], [0.12, 0.09, 0.03])
    limb([at(0.1, 0.8, 0.3), at(0.9, 1.1, 0.8), at(1.35, 1, 1)], [0.1, 0.065, 0.02]) // dead
    const pads = [[1.05, 3, 0.35, 1.5], [0.45, 2.6, 0.6, 1.1], [-2.15, 1.95, 0.9, 1.35], [-1.45, 1.65, 1.1, 0.95], [-0.6, 3.1, 0.3, 1.25], [2.2, 2.5, 0.8, 1.2], [1.5, 2.25, 1, 0.8]]
    plant('bush', pads.map(([along, up, out, wide], i) => {
      const [u, y, v] = at(along, up, out - 0.15)
      return { at: [u, v] as Spot, y: y - wide * 0.3, high: wide * 0.8, wide: wide * 1.35, tint: new Color(1, 0.98, 1.1).multiplyScalar(0.66 + noise(i, 3, 3) * 0.3) }
    }), 2)
  }
}

export function plaza(work: Work, k: Kit, sheets: Sheets, fine: Fine, ledges: readonly Ledge[]) {
  floors(sheets, fine)
  slabs(sheets, fine)
  channel(sheets)
  tombs(k)
  stones(sheets, fine)
  small(work, sheets, fine)
  furniture(k, sheets, fine)
  bags(work)
  growing(work, sheets, ledges, fine)
}
