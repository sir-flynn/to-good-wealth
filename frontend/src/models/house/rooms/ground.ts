import { Matrix4, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { seeded } from '../../sculpt/random'
import * as F from './finishes'
import { archLamp, downlights, pendant, tableLamp, times, WARM } from './pieces/lamps'
import { cornerSofa, diningChair, paintedChair, stool, tubChair } from './pieces/seats'
import { books, bowl, curtain, framed, mug, pile, potted, rug, sprig, vase } from './pieces/things'
import { METRE, type Point, type Setting } from './setting'

/** Finished floor and ceiling of the ground floor, the wall at the back and the glass at the front. */
export const LOW = { floor: 0.362, ceiling: 1.348, back: -4.535, front: -2.37 }
const FLOOR = LOW.floor + 0.004
const HIGH = LOW.ceiling - LOW.floor
/** Where the stairs go up: the first and the last riser, and the treads from the wall outwards. */
export const STAIRS = { from: 1.15, to: -0.3, back: -4.33, front: -3.96, rise: 1.28, steps: 17 }
/** The opening above them, which the long lamp hangs down through. */
export const WELL = { x: [-0.35, 0.86], z: [-4.34, -3.6] } as const

/** A wall of narrow upright slats before a darker one. */
export function slats(r: Setting, x0: number, x1: number, y0: number, y1: number, z: number, wood: Finish = F.smokedOak, pitch = 0.055): void {
  r.panel([x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0], r.soft ? F.smokedPlain : wood, 0.16)
  if (!r.soft) return
  const wide = r.fine ? pitch : pitch * 1.6
  const count = Math.round((x1 - x0) / wide)
  for (let i = 0; i < count; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.18)) / count
    const at = (y1 - y0) / 4
    // as a wash of light falls down them, each is in four pieces
    r.box([x, x + wide * 0.62], [y0, y1], [z, z + 0.014], F.shifted(wood, ((i * 37) % 11) / 40 - 0.12), { faces: 'flr', cell: at, shade: false, bevel: 0 })
  }
}

/** Boards of a ceiling, with a shadow between them, in pieces of `cell`. */
export function boarded(r: Setting, x: readonly [number, number], z: readonly [number, number], y: number): void {
  r.panel([x[0], y, z[0]], [x[1] - x[0], 0, 0], [0, 0, z[1] - z[0]], F.honeyOak, r.soft ? 0.12 : 0.24)
  if (!r.fine) return
  for (let at = z[0] + 0.07; at < z[1]; at += 0.075) r.box([x[0], x[1]], [y - 0.004, y], [at, at + 0.052], F.honeyOak, { faces: 'bfk', cell: 0.2, shade: false, bevel: 0 })
}

function linings(r: Setting): void {
  const [x0, x1] = [-2.6, 2.33]
  const cell = r.fine ? 0.075 : r.soft ? 0.11 : 0.22
  r.panel([x0, FLOOR, LOW.front], [x1 - x0, 0, 0], [0, 0, LOW.back - LOW.front], F.paleStone, cell)
  boardedLow(r, x0, x1)
  r.panel([x0, LOW.floor, LOW.back], [x1 - x0, 0, 0], [0, HIGH, 0], F.plaster, cell * 1.4)
  r.panel([x0 + 0.004, LOW.floor, LOW.front], [0, 0, LOW.back - LOW.front], [0, HIGH, 0], F.plaster, cell * 1.4)
  r.panel([x1 - 0.004, LOW.floor, LOW.back], [0, 0, LOW.front - LOW.back], [0, HIGH, 0], F.plaster, cell * 1.4)
  if (r.soft) for (const [a, b] of [[x0, -2.42], [0.0, 1.14], [1.86, x1]]) r.box([a, b], [FLOOR, FLOOR + 0.03], [LOW.back, LOW.back + 0.006], F.smokedPlain, { faces: 'tf', bevel: 0, shade: false })
}

/** The ceiling, round the well. */
function boardedLow(r: Setting, x0: number, x1: number): void {
  const [left, right] = WELL.x
  const edge = WELL.z[1]
  boarded(r, [x0, x1], [edge, LOW.front], LOW.ceiling)
  boarded(r, [x0, left], [LOW.back, edge], LOW.ceiling)
  boarded(r, [right, x1], [LOW.back, edge], LOW.ceiling)
  // the thickness of the floor above, seen from below
  const [y0, y1] = [LOW.ceiling - 0.012, 1.645]
  r.box([left, right], [y0, y1], [edge, edge + 0.02], F.plaster, { faces: 'kb', cell: 0.12, shade: false })
  r.box([left - 0.02, left], [y0, y1], [WELL.z[0], edge], F.plaster, { faces: 'rb', cell: 0.12, shade: false })
  r.box([right, right + 0.02], [y0, y1], [WELL.z[0], edge], F.plaster, { faces: 'lb', cell: 0.12, shade: false })
}

const HEARTH = { x: [-2.0, -0.92], opening: [-1.86, -1.06] } as const
export const FIRE = { x: (HEARTH.opening[0] + HEARTH.opening[1]) / 2, y: LOW.floor + 0.165, z: -4.33, length: 0.7 }

/** The chimney breast, with a long low fire. */
function hearth(r: Setting): void {
  const [x0, x1] = HEARTH.x
  const [a, b] = HEARTH.opening
  const [foot, front] = [LOW.floor, -4.24]
  const [low, high] = [foot + 0.15, foot + 0.34]
  const stone = F.hearthStone
  r.box([x0, x1], [high, LOW.ceiling], [LOW.back, front], stone, { cell: 0.09, faces: 'flrb' })
  r.box([x0, a], [low, high], [LOW.back, front], stone, { cell: 0.09, faces: 'flr' })
  r.box([b, x1], [low, high], [LOW.back, front], stone, { cell: 0.09, faces: 'flr' })
  r.box([x0, x1], [foot, low], [LOW.back, front], stone, { cell: 0.09, faces: 'flrt' })
  // the raised hearth runs on under the shelves as a bench of stone
  r.box([-2.56, -0.42], [foot + 0.085, foot + 0.128], [front, front + 0.17], F.slabStone, { cell: r.soft ? 0.1 : 0.2, faces: 'tflrb' })
  r.panel([a, low, LOW.back + 0.05], [b - a, 0, 0], [0, high - low, 0], F.dark, 0.1)
  r.box([a, b], [low, low + 0.012], [FIRE.z - 0.055, FIRE.z + 0.055], F.bronze)
  r.panel([a + 0.02, low + 0.0125, FIRE.z + 0.04], [b - a - 0.04, 0, 0], [0, 0, -0.08], F.embers, 0.1)
  if (r.soft) {
    const random = seeded(5)
    for (let i = 0; i < (r.fine ? 34 : 14); i++) r.ball([a + 0.03 + random() * (b - a - 0.06), low + 0.015, FIRE.z + (random() - 0.5) * 0.07], [0.011, 0.008, 0.01], random() < 0.4 ? F.embers : F.dark, 0)
    r.box([a - 0.012, b + 0.012], [high, high + 0.01], [front, front + 0.006], F.bronze, { shade: false })
    r.box([a - 0.012, b + 0.012], [low - 0.01, low], [front, front + 0.006], F.bronze, { shade: false })
  }
  // joints between the stones
  if (r.fine) for (const y of [0.52, 0.7, 0.88]) r.box([x0 - 0.001, x1 + 0.001], [foot + y, foot + y + 0.004], [front - 0.2, front + 0.001], F.dark, { faces: 'flr', bevel: 0, shade: false })
  for (const along of [-0.3, 0, 0.3]) r.lamp([FIRE.x + along, low + 0.075, FIRE.z + 0.06], [0.055, 0, 0], { fire: true, size: 0.07 })

  // a sun over still water, in five flat shapes
  r.put((x0 + x1) / 2, foot + 0.655, front + 0.002, () => framed(r, 1.7, 1.02, () => {
    const layer = (y0: number, y1: number, tone: Finish, lift = 0) => r.panel([-0.74, y0, lift], [1.48, 0, 0], [0, y1 - y0, 0], tone, 0.3)
    layer(-0.4, -0.1, F.ink)
    layer(-0.1, 0.4, F.rugPale)
    layer(-0.16, -0.06, F.aubergine, 0.002)
    r.inside(0.24, 0.02, 0.003, () => r.add((s) => {
      const steps = r.soft ? 24 : 10
      const middle = s.vertex(new Vector3(), new Vector3(0, 0, 1), F.clay)
      const rim = Array.from({ length: steps + 1 }, (_, i) => s.vertex(new Vector3(Math.cos((i / steps) * Math.PI * 2) * 0.2, Math.sin((i / steps) * Math.PI * 2) * 0.2, 0), new Vector3(0, 0, 1), F.clay))
      for (let i = 0; i < steps; i++) s.triangle(middle, rim[i], rim[i + 1])
    }))
    for (const [y, half] of [[-0.2, 0.17], [-0.26, 0.11], [-0.32, 0.05]]) r.panel([0.24 - half, y, 0.003], [half * 2, 0, 0], [0, 0.022, 0], F.clay)
  }))
  r.lamp([(x0 + x1) / 2, LOW.ceiling - 0.03, front + 0.22], times(WARM.room, 0.06), { down: 0.7, size: 0.1 })
}

/** Shelves from the hearth to a side wall, with a line of light under each. */
function shelves(r: Setting, x0: number, x1: number, seed: number): void {
  const random = seeded(seed)
  const [foot, back, front] = [LOW.floor, LOW.back, -4.36]
  const base = foot + 0.128
  r.panel([x0, base, back + 0.003], [x1 - x0, 0, 0], [0, LOW.ceiling - base, 0], F.smokedOak, 0.1)
  r.box([x0, x1], [foot, foot + 0.085], [back, front + 0.09], F.smokedPlain, { faces: 'flr' })
  const rows = 4
  const step = (LOW.ceiling - 0.02 - base) / rows
  for (const x of [x0, x1 - 0.012]) r.box([x, x + 0.012], [base, LOW.ceiling], [back, front], F.smokedPlain)
  for (let row = 0; row < rows; row++) {
    const y = base + row * step
    if (row) {
      r.box([x0, x1], [y - 0.013, y], [back, front], F.smokedPlain, { cell: 0.15 })
      if (r.soft) r.box([x0 + 0.014, x1 - 0.014], [y - 0.017, y - 0.013], [front - 0.03, front - 0.018], F.strip, { shade: false, bevel: 0, faces: 'bfk' })
      r.lamp([(x0 + x1) / 2, y - 0.03, front - 0.02], times(WARM.room, 0.011), { size: 0.05 })
    }
    // books on one side and something else on the other, never the same way twice
    const middle = x0 + (x1 - x0) * (row % 2 ? 0.58 : 0.42)
    const [from, to] = row % 2 ? [x0 + 0.016, middle] : [middle, x1 - 0.016]
    r.put(0, y, 0, () => books(r, from / METRE, to / METRE, 0, (front - 0.012) / METRE, (step / METRE) * 0.86, random))
    const at = (row % 2 ? (middle + x1) / 2 : (x0 + middle) / 2) + 0.004
    r.put(at, y, (back + front) / 2 + 0.012, () => [
      () => vase(r, [0, 0, 0], 0.34, F.clay),
      () => { bowl(r, [0, 0, 0], 0.14, F.brass) },
      () => { r.ball([0, 0.13, 0], 0.13, F.slabStone); r.box([-0.07, 0.07], [0, 0.03], [-0.07, 0.07], F.bronze) },
      () => { vase(r, [-0.06, 0, 0], 0.22, F.bottle); r.close(() => vase(r, [0.09, 0, 0.03], 0.14, F.ivory)) },
    ][(row + seed) % 4]())
  }
}

function sitting(r: Setting): void {
  hearth(r)
  shelves(r, -2.58, -2.0, 3)
  shelves(r, -0.92, -0.42, 8)
  r.put(-1.5, FLOOR, -3.22, () => rug(r, 4, 2.9, F.rugPale, F.rugDark, r.soft ? 0.22 : 0.5))
  // its back is to the terrace at the left, so that the fire is seen past it from the water
  r.put(-2.36, FLOOR, -3.2, () => cornerSofa(r, 2.9, 2.2, F.aubergine), Math.PI / 2)
  r.put(-0.72, FLOOR, -3.52, () => tubChair(r, F.ivory), -2.0)
  r.put(-0.62, FLOOR, -2.96, () => tubChair(r, F.ivory), -1.25)
  r.put(-1.45, FLOOR + 0.008, -3.3, () => lowTable(r), 0.06)
  r.put(-2.42, FLOOR, -3.86, () => archLamp(r, 1.35, 2.18), -0.78)
  // a small table at the end of the sofa
  r.put(-0.68, FLOOR, -3.24, () => {
    r.drum([0, 0, 0], 0.15, 0.15, 0.02, F.bronze)
    r.rod([0, 0, 0], [0, 0.48, 0], 0.014, F.bronze)
    r.drum([0, 0.48, 0], 0.21, 0.21, 0.022, F.smokedPlain, 20, true)
    r.close(() => { mug(r, [0.05, 0.502, 0.04], F.clay); pile(r, [-0.06, 0.502, -0.05], 1, seeded(4), 0.17) })
  })
  r.put(-2.44, FLOOR, -2.56, () => potted(r, 1.7, F.clay, 12, 18))
  hangings(r, LOW.front - 0.045, HIGH, [[-2.58, -2.28], [-0.5, -0.24]])
}

/** A low table of stone in two heights, where a game has been left half way. */
function lowTable(r: Setting): void {
  r.box([-0.62, 0.62], [0.26, 0.33], [-0.42, 0.42], F.slabStone, { bevel: 0.012, ...(r.soft ? {} : { cell: 0.4 }) })
  r.box([-0.46, -0.28], [0, 0.26], [-0.3, 0.3], F.slabStone, { bevel: 0.01 })
  r.box([0.28, 0.46], [0, 0.26], [-0.3, 0.3], F.slabStone, { bevel: 0.01 })
  bowl(r, [0.42, 0.33, -0.16], 0.17, F.bronze)
  const random = seeded(21)
  const top = pile(r, [-0.44, 0.33, 0.1], r.soft ? 3 : 2, random, 0.27)
  if (!r.soft) return r.box([-0.17, 0.17], [0.33, 0.345], [-0.16, 0.18], F.rugDark)
  r.close(() => { mug(r, [-0.44, top, 0.1], F.ivory); r.box([0.34, 0.5], [0.33, 0.336], [0.16, 0.2], F.dark, { shade: false }) })
  // the game itself, with a globe in the middle
  r.inside(-0.02, 0.33, 0.02, () => {
    r.box([-0.2, 0.2], [0, 0.012], [-0.2, 0.2], F.rugDark, { shade: false })
    for (let i = 0; i < 7; i++) for (const [x, z] of [[-0.19 + i * 0.05, -0.19], [0.14, -0.19 + i * 0.05], [0.14 - i * 0.05, 0.14], [-0.19, 0.14 - i * 0.05]]) {
      r.panel([x + 0.004, 0.0135, z + 0.046], [0.042, 0, 0], [0, 0, -0.042], i % 3 === 0 ? F.clay : i % 3 === 1 ? F.ivory : F.auberginePale)
    }
    r.ball([0, 0.055, 0], 0.045, F.ink)
    r.close(() => {
      for (const [x, z, tone] of [[-0.165, 0.02, F.ochre], [0.165, 0.11, F.bottle], [0.06, -0.165, F.clay]] as const) {
        r.drum([x, 0.013, z], 0.013, 0.006, 0.034, tone, 10)
        r.ball([x, 0.052, z], 0.009, tone, 1)
      }
      // one has a tall heap of notes, and the other three do not
      for (const [x, z, notes] of [[-0.29, 0.02, 7], [0.0, -0.29, 1], [0.27, 0.06, 2], [0.05, 0.29, 1]]) for (let i = 0; i < notes; i++) r.inside(x, i * 0.004, z, () => r.box([-0.035, 0.035], [0, 0.003], [-0.018, 0.018], i % 2 ? F.ivory : F.bottle, { shade: false, bevel: 0 }), i * 0.2 + x)
      r.box([0.07, 0.084], [0.013, 0.027], [0.05, 0.064], F.ivory, { shade: false, bevel: 0.002 })
      r.box([0.045, 0.059], [0.013, 0.027], [0.08, 0.094], F.ivory, { shade: false, bevel: 0.002 })
    })
  })
}

/** Curtains at the glass, drawn back to where they are out of the way, on a rail. */
export function hangings(r: Setting, z: number, high: number, spans: readonly (readonly [number, number])[], floor = FLOOR): void {
  for (const [a, b] of spans) r.put(a, floor, z, () => curtain(r, 0, (b - a) / METRE, high / METRE - 0.05))
}

const TABLE = { x: 0.66, z: -3.08, wide: 2.75, deep: 0.98 }

function dining(r: Setting): void {
  const { x, z, wide, deep } = TABLE
  r.put(x, FLOOR, z, () => {
    const [w, d] = [wide / 2, deep / 2]
    r.box([-w, w], [0.7, 0.75], [-d, d], F.smokedOak, { cell: r.soft ? 0.18 : 0.4 })
    for (const side of [-1, 1]) {
      r.box([side * w * 0.66 - 0.04, side * w * 0.66 + 0.04], [0.04, 0.7], [-0.3, 0.3], F.smokedPlain, { bevel: 0.01 })
      r.box([side * w * 0.66 - 0.07, side * w * 0.66 + 0.07], [0, 0.04], [-0.38, 0.38], F.smokedPlain, { bevel: 0.01 })
    }
    if (r.soft) r.box([-w * 0.62, w * 0.62], [0.2, 0.26], [-0.03, 0.03], F.smokedPlain, { bevel: 0.006 })
    // eight, but one of them came from the first flat
    const pitch = 0.78
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      const odd = i === 2 && side === 1
      const out = i === 0 && side === 1 ? 0.18 : 0.03 // somebody has just got up
      r.inside((i - 1) * pitch, 0, side * (d + out), () => (odd ? paintedChair(r) : diningChair(r, F.smokedPlain, F.linen)), side > 0 ? Math.PI + (i === 0 ? 0.3 : 0) : 0)
    }
    for (const side of [-1, 1]) r.inside(side * (w + 0.1), 0, 0, () => diningChair(r, F.smokedPlain, F.linen), -side * Math.PI / 2)
    if (!r.soft) return
    // laid for four
    for (const [px, pz] of [[-pitch, -0.3], [0, -0.3], [0, 0.3], [-pitch, 0.3]]) r.inside(px, 0.752, pz, () => {
      r.panel([-0.21, 0.001, 0.15], [0.42, 0, 0], [0, 0, -0.3], F.linen)
      r.turned([0, 0, 0], [[0.08, 0.002], [0.13, 0.012], [0.135, 0.016], [0.08, 0.008], [0, 0.007]], F.ivory, 20)
      r.close(() => {
        r.turned([0, 0.012, 0], [[0.05, 0], [0.09, 0.008], [0.092, 0.012], [0.05, 0.006], [0, 0.005]], F.rugPale, 20)
        for (const side of [-1, 1]) r.box([side * 0.165 - 0.006, side * 0.165 + 0.006], [0.003, 0.006], [-0.09, 0.09], F.brass, { shade: false, bevel: 0 })
        r.box([0.178, 0.186], [0.003, 0.006], [-0.09, 0.07], F.brass, { shade: false, bevel: 0 })
        r.turned([0.15, 0.001, Math.sign(pz) * 0.13], [[0.028, 0], [0.032, 0.004], [0.036, 0.1], [0.033, 0.1], [0.028, 0.008]], F.clearGlass, 14, true)
      })
    })
    bowl(r, [0.62, 0.75, 0.02], 0.19, F.clay)
    for (const [dx, dz, k] of [[-0.05, 0, 0], [0.06, 0.03, 1], [0, -0.06, 0], [0.01, 0.02, 2]]) r.ball([0.62 + dx, 0.83 + k * 0.012, 0.02 + dz], 0.042, F.fruit[k])
    vase(r, [-0.36, 0.75, 0], 0.26, F.bottle)
    sprig(r, [-0.36, 0.98, 0], 0.42, r.fine ? 7 : 4, seeded(9))
    r.close(() => { r.turned([0.2, 0.752, 0.05], [[0.045, 0], [0.05, 0.01], [0.052, 0.19], [0.022, 0.24], [0.026, 0.27], [0.02, 0.27]], F.clearGlass, 16, true) })
  })
  for (const side of [-0.85, 0, 0.85]) r.put(x + side * METRE, LOW.ceiling, z, () => pendant(r, 1.06, times(WARM.table, 0.115), 0.19))
}

/** Open treads up a wall of oak slats, a rail of glass, and drops of light that hang down the well. */
function stairs(r: Setting): void {
  const { from, to, back, front, rise, steps } = STAIRS
  const [run, up] = [(to - from) / steps, rise / (steps + 1)]
  slats(r, -0.4, 1.12, LOW.floor, LOW.ceiling, LOW.back + 0.004)
  for (let i = 0; i < steps; i++) {
    const x = from + run * (i + 1)
    const y = LOW.floor + up * (i + 1)
    r.box([x - 0.012, x - run], [y - 0.022, y], [back, front], F.honeyOak, { bevel: 0.004, faces: r.soft ? 'tblrfk' : 'tfbr' })
  }
  // one beam of steel carries them all from the side of the wall
  const slope = (t: number, z: number, lift: number): Point => [from + (to - from) * t, LOW.floor + rise * t + lift, z]
  if (r.soft) {
    r.rod(slope(0.01, back + 0.03, 0), slope(0.99, back + 0.03, 0), 0.016, F.bronze)
    r.rod(slope(0.0, front - 0.03, 0), slope(0.99, front - 0.03, 0), 0.012, F.bronze)
  }
  // the rail: glass, with a bronze line along its top
  const rail = 0.34
  r.rod(slope(0, front + 0.012, rail), slope(1, front + 0.012, rail), 0.008, F.bronze)
  r.rod(slope(0, front + 0.012, -0.01), slope(0, front + 0.012, rail), 0.007, F.bronze)
  glassSlope(r, slope, front + 0.012, rail)
  // the drops
  const random = seeded(33)
  const drops = r.fine ? 15 : r.soft ? 11 : 6
  for (let i = 0; i < drops; i++) {
    const turn = i * 2.4
    const far = 0.05 + 0.15 * Math.sqrt(i / drops)
    const [x, z] = [0.1 + Math.cos(turn) * far, -3.74 + Math.sin(turn) * far * 0.6]
    const y = 2.34 - ((i * 7) % drops) / drops * 1.22 - random() * 0.05
    r.rod([x, 2.52, z], [x, y + 0.03, z], 0.0016, F.bronze, 3)
    r.turned([x, y, z], [[0, -0.034], [0.016, -0.03], [0.026, -0.012], [0.024, 0.006], [0.008, 0.028], [0, 0.03]], F.drop, 12)
  }
  if (r.soft) r.drum([0.1, 2.515, -3.74], 0.2, 0.2, 0.01, F.bronze, 24)
  for (const y of [1.2, 1.55, 1.95, 2.3]) r.lamp([0.1, y, -3.74], times(WARM.table, 0.06), { size: 0.18 })
  // a wash down the slats behind the treads
  for (const x of [-0.2, 0.25, 0.7, 1.1]) r.lamp([x, LOW.ceiling - 0.02, LOW.back + 0.14], times(WARM.room, 0.045), { down: 0.7, size: 0.06 })
}

function glassSlope(r: Setting, slope: (t: number, z: number, lift: number) => Point, z: number, rail: number): void {
  const [a, b, c, d] = [slope(0, z, 0.02), slope(1, z, 0.02), slope(1, z, rail - 0.01), slope(0, z, rail - 0.01)].map((p) => new Vector3(...p))
  const normal = new Vector3(0, 0, 1)
  const [ia, ib, ic, id] = [a, b, c, d].map((p) => r.glass.vertex(p, normal, F.clearGlass))
  r.glass.quad(ib, ia, id, ic)
}

/** The door, a bench, a bowl for the keys and the post. */
function hall(r: Setting): void {
  const z = LOW.back + 0.004
  r.box([1.18, 1.82], [LOW.floor, LOW.floor + 0.93], [z, z + 0.014], F.bronze, { faces: 'tflr' })
  r.box([1.205, 1.795], [LOW.floor, LOW.floor + 0.91], [z + 0.014, z + 0.026], F.honeyOak, { cell: 0.2 })
  r.rod([1.27, LOW.floor + 0.3, z + 0.05], [1.27, LOW.floor + 0.62, z + 0.05], 0.008, F.bronze)
  r.lamp([1.5, LOW.ceiling - 0.03, -4.1], times(WARM.room, 0.085), { down: 0.8, size: 0.08 })
  r.lamp([2.1, LOW.ceiling - 0.03, -3.5], times(WARM.room, 0.08), { down: 0.8, size: 0.08 })
  // a console along the wall at the right
  r.put(2.31, FLOOR, -3.72, () => {
    r.box([-0.75, 0.75], [0.76, 0.82], [0, 0.34], F.smokedOak, { cell: r.soft ? 0.25 : Infinity })
    for (const x of [-0.7, 0.66]) r.box([x, x + 0.04], [0, 0.76], [0.02, 0.32], F.bronze)
    bowl(r, [0.42, 0.82, 0.17], 0.13, F.brass)
    r.inside(-0.45, 0.82, 0.16, () => tableLamp(r, 1.5, times(WARM.bed, 0.075)))
    if (!r.soft) return
    r.within(roundMirror(1.5), () => {
      r.turned([0, 0, 0], [[0, 0.012], [0.38, 0.012], [0.4, 0.022], [0.42, 0.012], [0.42, 0]], F.brass, 32)
      r.turned([0, 0.0135, 0], [[0.375, 0], [0, 0]], F.mirror, 32)
    })
    r.close(() => {
      // a tidy pile of post nobody has opened, and one letter that somebody has
      for (let i = 0; i < 7; i++) r.inside(0.02, 0.822 + i * 0.007, 0.17, () => r.box([-0.11, 0.11], [0, 0.005], [-0.055, 0.055], i % 3 === 1 ? F.linen : F.paper, { shade: false, bevel: 0 }), (i % 3) * 0.03)
      r.inside(0.2, 0.823, 0.21, () => { r.box([-0.1, 0.1], [0, 0.002], [-0.07, 0.07], F.paper, { shade: false, bevel: 0 }); r.panel([-0.1, 0.002, -0.07], [0.2, 0, 0], [0, 0.05, -0.035], F.paper) }, 0.5)
      for (const [x, k] of [[0.4, 0], [0.45, 1]]) { r.box([x, x + 0.05], [0.86, 0.864], [0.15 + k * 0.03, 0.165 + k * 0.03], F.steel, { shade: false, bevel: 0 }) }
    })
  }, -Math.PI / 2)
  // a bench below the coats
  r.put(2.31, FLOOR, -2.92, () => {
    r.box([-0.6, 0.6], [0.38, 0.45], [0.02, 0.42], F.leather, { bevel: 0.03 })
    for (const x of [-0.55, 0.51]) r.box([x, x + 0.04], [0, 0.38], [0.05, 0.4], F.bronze)
    r.close(() => {
      for (const x of [-0.3, -0.17]) { r.box([x, x + 0.09], [0, 0.03], [0.1, 0.36], F.dark, { bevel: 0.01 }); r.box([x, x + 0.09], [0.03, 0.09], [0.1, 0.24], F.leather, { bevel: 0.02 }) }
    })
    if (!r.soft) return
    r.box([-0.6, 0.6], [1.62, 1.68], [0, 0.03], F.smokedPlain)
    for (const x of [-0.4, -0.1, 0.2, 0.5]) r.rod([x, 1.65, 0.02], [x, 1.67, 0.1], 0.011, F.brass)
    // one coat, and a scarf
    r.cloth(10, 6, (u, v) => new Vector3(-0.4 + (u - 0.5) * (0.22 + 0.26 * (1 - v) ** 0.5), 0.72 + v * 0.93, 0.05 + 0.08 * Math.sin(u * Math.PI) + 0.012 * Math.sin(u * 24) * (1 - v)), F.ink)
    r.cloth(5, 6, (u, v) => new Vector3(0.2 + (u - 0.5) * 0.14, 0.95 + v * 0.7, 0.07 + 0.01 * Math.sin(u * 14)), F.ochre)
  }, -Math.PI / 2)
}

const roundMirror = (y: number) => new Matrix4().makeRotationX(Math.PI / 2).setPosition(0.05, y, 0.012)

export function groundFloor(r: Setting): void {
  linings(r)
  sitting(r)
  stairs(r)
  dining(r)
  hall(r)
}

/** The wing. An island of stone before a wall of oak. */
export function kitchen(r: Setting): void {
  const [x0, x1, back, front] = [3.0, 5.7, LOW.back, -2.12]
  const cell = r.fine ? 0.08 : r.soft ? 0.12 : 0.24
  r.panel([x0, FLOOR, front], [x1 - x0, 0, 0], [0, 0, back - front], F.paleStone, cell)
  boarded(r, [x0, x1], [back, front], LOW.ceiling)
  r.panel([x0, LOW.floor, back], [x1 - x0, 0, 0], [0, HIGH, 0], F.plaster, cell)

  // a wall between it and the rest of the house, with a clock that has lost its hands
  r.panel([x0 + 0.008, LOW.floor, front], [0, 0, back - front], [0, HIGH, 0], F.plaster, cell)
  r.put(x0 + 0.01, LOW.floor + 0.66, -3.1, () => r.within(new Matrix4().makeRotationX(Math.PI / 2), () => {
    r.turned([0, 0, 0], [[0.36, 0], [0.36, 0.03], [0.33, 0.035], [0.32, 0.02], [0, 0.02]], F.bronze, 30)
    r.turned([0, 0.021, 0], [[0.32, 0], [0, 0]], F.ivory, 30)
    if (r.soft) for (let i = 0; i < 12; i++) r.inside(0, 0.022, 0, () => r.box([0.25, i % 3 ? 0.28 : 0.3], [0, 0.003], [-0.008, 0.008], F.bronze, { shade: false, bevel: 0 }), (i * Math.PI) / 6)
  }), Math.PI / 2)

  const work = LOW.floor + 0.335
  // tall cupboards at the left, with a pair of ovens
  r.box([x0 + 0.02, x0 + 0.86], [LOW.floor, LOW.ceiling - 0.004], [back, back + 0.25], F.smokedOak, { cell: 0.14, faces: 'flr' })
  if (r.soft) {
    for (const x of [0.02, 0.3, 0.58, 0.86]) r.box([x0 + x - 0.003, x0 + x + 0.003], [LOW.floor + 0.03, LOW.ceiling], [back + 0.25, back + 0.252], F.dark, { faces: 'f', bevel: 0, shade: false })
    for (const y of [0.27, 0.52]) {
      r.box([x0 + 0.32, x0 + 0.56], [LOW.floor + y, LOW.floor + y + 0.21], [back + 0.25, back + 0.258], F.screen, { shade: false })
      r.rod([x0 + 0.34, LOW.floor + y + 0.18, back + 0.272], [x0 + 0.54, LOW.floor + y + 0.18, back + 0.272], 0.004, F.steel)
    }
    for (const x of [0.27, 0.61]) r.rod([x0 + x, LOW.floor + 0.35, back + 0.262], [x0 + x, LOW.floor + 0.62, back + 0.262], 0.004, F.brass)
  }
  // the counter, its splash of stone, a hob under a hood, and open shelves with light under them
  r.box([x0 + 0.86, x1 - 0.02], [LOW.floor + 0.03, work - 0.018], [back, back + 0.23], F.smokedOak, { cell: 0.16, faces: 'flr' })
  r.box([x0 + 0.86, x1 - 0.02], [LOW.floor, LOW.floor + 0.03], [back, back + 0.2], F.dark, { faces: 'f' })
  r.box([x0 + 0.86, x1], [work - 0.018, work], [back, back + 0.245], F.slabStone, { cell: 0.1, faces: 'tfl' })
  r.panel([x0 + 0.86, work, back + 0.004], [x1 - x0 - 0.86, 0, 0], [0, 0.24, 0], F.slabStone, 0.08)
  if (r.soft) for (let x = x0 + 1.14; x < x1 - 0.1; x += 0.29) r.box([x, x + 0.004], [LOW.floor + 0.04, work - 0.03], [back + 0.23, back + 0.232], F.dark, { faces: 'f', bevel: 0, shade: false })
  const hob = x0 + 1.52
  r.box([hob - 0.17, hob + 0.17], [work, work + 0.004], [back + 0.04, back + 0.21], F.screen, { shade: false })
  r.box([hob - 0.19, hob + 0.19], [work + 0.32, work + 0.38], [back, back + 0.19], F.bronze)
  r.box([hob - 0.08, hob + 0.08], [work + 0.38, LOW.ceiling], [back, back + 0.13], F.bronze)
  r.lamp([hob, work + 0.3, back + 0.12], times(WARM.work, 0.03), { down: 0.5, size: 0.06 })
  r.put(hob - 0.06, work + 0.005, back + 0.13, () => {
    r.drum([0, 0, 0], 0.11, 0.12, 0.13, F.clay, 20)
    r.turned([0, 0.13, 0], [[0.12, 0], [0.09, 0.025], [0.015, 0.035], [0.02, 0.055], [0, 0.06]], F.clay, 20)
    if (r.soft) r.rod([0.11, 0.1, 0], [0.18, 0.1, 0], 0.014, F.clay)
  })
  const random = seeded(17)
  for (const [y, from] of [[0.27, hob + 0.27], [0.45, hob + 0.27]]) {
    r.box([from, x1 - 0.04], [work + y, work + y + 0.014], [back, back + 0.13], F.honeyOak, { cell: 0.2 })
    if (r.soft) r.box([from + 0.02, x1 - 0.06], [work + y - 0.004, work + y], [back + 0.03, back + 0.045], F.strip, { shade: false, bevel: 0, faces: 'bf' })
    for (const t of [0.2, 0.5, 0.8]) r.lamp([from + (x1 - from) * t, work + y - 0.02, back + 0.06], times(WARM.work, 0.012), { size: 0.05, down: 0.4 })
    r.put(from, work + y + 0.014, back + 0.07, () => {
      const wide = (x1 - 0.06 - from) / METRE
      for (let x = 0.08; x < wide - 0.05; x += 0.13 + random() * 0.05) {
        const what = random()
        if (what < 0.4) r.turned([x, 0, 0], [[0.034, 0], [0.038, 0.01], [0.038, 0.17], [0.014, 0.23], [0.014, 0.29], [0, 0.292]], [F.bottle, F.leather, F.ochre, F.ink][Math.floor(random() * 4)], 10)
        else if (what < 0.75) { for (let i = 0; i < 3; i++) if (r.soft) r.turned([x + 0.01, i * 0.035, 0], [[0.03, 0], [0.065, 0.045], [0.06, 0.045], [0, 0.01]], F.ivory, 14) }
        else r.drum([x, 0, 0], 0.05, 0.05, 0.14, [F.clay, F.ivory, F.linen][Math.floor(random() * 3)], 12)
      }
    })
  }
  // the coffee machine, larger than it needs to be, and beside it the jar of instant
  r.put(x1 - 0.34, work, back + 0.12, () => {
    r.box([-0.22, 0.22], [0.02, 0.1], [-0.18, 0.2], F.steel, { bevel: 0.01 })
    r.box([-0.22, 0.22], [0.1, 0.44], [-0.18, 0], F.steel, { bevel: 0.015 })
    r.box([-0.22, 0.22], [0.3, 0.44], [0, 0.17], F.steel, { bevel: 0.015 })
    if (!r.soft) return
    for (const x of [-0.1, 0.1]) { r.drum([x, 0.25, 0.09], 0.035, 0.035, 0.05, F.bronze, 12); r.rod([x, 0.27, 0.1], [x, 0.26, 0.24], 0.012, F.smokedPlain) }
    r.close(() => {
      r.ball([-0.08, 0.38, 0.17], [0.03, 0.03, 0.006], F.ivory)
      for (const [x, z] of [[-0.12, -0.08], [-0.02, -0.08], [0.08, -0.08], [-0.07, 0.02]]) mug(r, [x, 0.44, z], F.ivory)
      r.drum([-0.33, 0, 0.06], 0.042, 0.042, 0.11, F.leather, 14)
      r.drum([-0.33, 0.11, 0.06], 0.045, 0.045, 0.025, F.clay, 14)
      r.panel([-0.36, 0.03, 0.104], [0.06, 0, 0], [0, 0.05, 0], F.paper)
    })
  })
  r.put(hob + 0.36, work, back + 0.1, () => r.close(() => {
    // boards leaning on the wall, a kettle, and spoons in a pot
    r.box([-0.02, 0.24], [0, 0.36], [-0.1, -0.075], F.honeyPlain, { bevel: 0.008 })
    r.box([0.1, 0.32], [0, 0.27], [-0.072, -0.05], F.smokedPlain, { bevel: 0.008 })
    r.drum([0.5, 0, 0.02], 0.055, 0.06, 0.15, F.clay, 14)
    for (let i = 0; i < 6; i++) r.rod([0.5, 0.1, 0.02], [0.5 + Math.cos(i * 2.4) * 0.06, 0.3 + (i % 3) * 0.02, 0.02 + Math.sin(i * 2.4) * 0.05], 0.007, i % 2 ? F.honeyPlain : F.steel)
  }))

  island(r, work)
  r.put(x1 - 0.2, FLOOR, front - 0.42, () => potted(r, 1.45, F.bronze, 41, 14))
}

function island(r: Setting, work: number): void {
  const [x0, x1, z0, z1] = [3.62, 5.02, -3.42, -3.02]
  r.box([x0 + 0.03, x1 - 0.03], [LOW.floor, work - 0.022], [z0 + 0.02, z1 - 0.12], F.slabStone, { cell: 0.1, faces: 'flrk' })
  r.box([x0, x1], [work - 0.022, work], [z0, z1], F.slabStone, { cell: r.soft ? 0.07 : 0.2 })
  // the ends fall to the floor in one piece
  for (const [a, b] of [[x0, x0 + 0.022], [x1 - 0.022, x1]]) r.box([a, b], [LOW.floor, work - 0.02], [z0, z1], F.slabStone, { cell: 0.1 })
  for (const x of [3.9, 4.28, 4.66]) r.put(x, FLOOR, z1 + 0.07, () => stool(r), Math.PI + (x > 4.5 ? 0.5 : 0))
  r.put(4.76, work, z0 + 0.12, () => {
    r.box([-0.3, 0.3], [0.001, 0.003], [-0.1, 0.22], F.dark, { shade: false, bevel: 0 })
    r.tube([[0.0, 0, -0.18, 0.016], [0, 0.3, -0.18, 0.014], [0, 0.4, -0.1, 0.013], [0, 0.38, 0.02, 0.013], [0, 0.31, 0.04, 0.013]], 14, 6, F.brass)
    if (r.soft) r.rod([0.1, 0, -0.18], [0.1, 0.09, -0.18], 0.012, F.brass)
  })
  r.put(4.12, work, -3.2, () => {
    bowl(r, [0, 0, 0], 0.21, F.honeyPlain)
    for (const [x, z, k, y] of [[-0.07, 0.02, 0, 0], [0.05, 0.06, 0, 0], [0.03, -0.07, 1, 0], [-0.04, -0.06, 2, 0], [0.09, -0.01, 1, 0.01], [0.0, 0.0, 0, 0.07], [0.05, 0.02, 2, 0.06]]) r.ball([x, 0.08 + y, z], 0.045, F.fruit[k])
  })
  r.close(() => r.put(3.8, work, -3.2, () => {
    // somebody was cutting bread, and somebody else was reading
    r.inside(0, 0, 0, () => {
      r.box([-0.2, 0.2], [0, 0.022], [-0.13, 0.13], F.smokedPlain, { bevel: 0.006 })
      r.ball([-0.04, 0.07, 0], [0.12, 0.052, 0.06], F.leather, 2)
      r.box([0.12, 0.13], [0.024, 0.028], [-0.1, 0.09], F.steel, { shade: false, bevel: 0 })
    }, 0.2)
    r.inside(1.35, 0, 0.14, () => {
      r.box([-0.17, 0], [0, 0.01], [-0.12, 0.12], F.paper, { shade: false, bevel: 0 })
      r.box([0.004, 0.17], [0, 0.008], [-0.12, 0.12], F.paper, { shade: false, bevel: 0 })
    }, -0.25)
    mug(r, [1.75, 0, 0.2], F.bottle)
  }))
  for (const x of [3.88, 4.32, 4.76]) r.put(x, LOW.ceiling, -3.2, () => pendant(r, 0.92, times(WARM.work, 0.1), 0.13))
  r.put(4.5, LOW.ceiling, -4, () => downlights(r, [[-2.9, 0.1], [-1.9, 0.1], [1.2, 0.1], [2.5, 0.1]], times(WARM.work, 0.05)))
}
