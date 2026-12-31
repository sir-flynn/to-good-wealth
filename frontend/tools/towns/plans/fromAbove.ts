// A small picture of a plan from above, to check it by eye without a browser.
import { deflateSync } from 'node:zlib'
import { fromLine, inside, type Spot } from '../../../src/scene/town/kit/sums'
import type { Lot, Plan } from '../../../src/scene/town/plans/plan'

const DIGITS = ['757', '262', '717', '717', '551', '747', '747', '711', '757', '757'].map((_, i) => ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'][i])
type Colour = [number, number, number]

export function picture(plan: Plan, scale = 7): Buffer {
  const [wide, tall] = [132 * scale, 100 * scale]
  const dots = new Uint8Array(wide * tall * 3)
  const corner = (lot: Lot): Spot[] => {
    const [c, s] = [Math.cos(lot.turn), Math.sin(lot.turn)]
    return ([[-lot.wide / 2, 0], [lot.wide / 2, 0], [lot.wide / 2, -lot.deep], [-lot.wide / 2, -lot.deep]] as const).map(([u, v]) => [lot.at[0] + u * c + v * s, lot.at[1] + v * c - u * s])
  }
  const lots: [Spot[], Colour][] = [
    ...plan.folk.map(({ lot, from }): [Spot[], Colour] => [corner(lot), from === 'town' ? [200, 170, 120] : from === 'city' ? [190, 140, 110] : [180, 110, 110]]),
    ...plan.blocks.map((lot): [Spot[], Colour] => [corner(lot), [150, 90, 80]]),
    [corner(plan.home), [240, 200, 90]], ...plan.old.map((lot): [Spot[], Colour] => [corner(lot), [230, 220, 200]]), [corner(plan.landmark), [230, 90, 200]],
    ...Object.values(plan.works).filter(({ line }) => line.length === 1).map(({ line: [at], ...rest }): [Spot[], Colour] => [corner({ ...rest, at, bow: 0 }), [90, 200, 220]]),
  ]
  const paint = (left: number, back: number, right: number, front: number, colour: (x: number, z: number) => Colour | null) => {
    for (let j = Math.max(0, Math.floor((back + 50) * scale)); j < Math.min(tall, (front + 50) * scale); j++) {
      for (let i = Math.max(0, Math.floor((left + 66) * scale)); i < Math.min(wide, (right + 66) * scale); i++) {
        const dot = colour((i + 0.5) / scale - 66, (j + 0.5) / scale - 50)
        if (dot) dots.set(dot.map((v) => Math.min(255, v)), (j * wide + i) * 3)
      }
    }
  }
  const round = (points: readonly Spot[], more: number, colour: (x: number, z: number) => Colour | null) => {
    const [xs, zs] = [points.map(([x]) => x), points.map(([, z]) => z)]
    paint(Math.min(...xs) - more, Math.min(...zs) - more, Math.max(...xs) + more, Math.max(...zs) + more, colour)
  }
  const area = (edge: readonly Spot[], colour: Colour) => round(edge, 0, (x, z) => (inside(edge, x, z) ? colour : null))
  const line = (points: readonly Spot[], half: number, colour: Colour) => points.slice(1).forEach((to, i) => {
    const part = [points[i], to]
    round(part, half, (x, z) => (fromLine(part, x, z) < half ? colour : null))
  })
  paint(-66, -50, 66, 50, () => [70, 50, 110])
  for (const { line: edge } of plan.shores) round(edge, 0, (x, z) => (inside(edge, x, z) ? [70 + plan.ground(x, z) * 9, 115 + plan.ground(x, z) * 7, 65 + plan.ground(x, z) * 6] : null))
  for (const edge of plan.lawns) area(edge, [110, 190, 90])
  for (const { edge } of plan.squares) area(edge, [205, 190, 200])
  for (const { line: way, wide: w, kind } of plan.streets) line(way, w / 2, kind === 'street' ? [180, 160, 180] : [215, 200, 205])
  for (const { at, room } of plan.trees) line([at, at], room, [50, 90, 45])
  for (const { at } of plan.lamps) line([at, at], 0.5, [255, 240, 120])
  for (const [edge, colour] of lots) area(edge, colour)
  for (const work of Object.values(plan.works)) line(work.line, 0.7, [60, 220, 240])
  for (const at of plan.stalls) line([at, at], 1.2, [220, 60, 60])
  for (const { a, b } of [...plan.piers, ...plan.bridges]) line([a, b], 1.4, [120, 80, 50])
  for (const { at, turn, kind } of plan.boats) {
    const [long, half] = { row: [2.1, 0.75], fishing: [4.5, 1.5], sail: [3.8, 1.1], barge: [6.5, 1.1] }[kind]
    round([at], long, (x, z) => {
      const [dx, dz] = [x - at[0], z - at[1]]
      return Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)) < half && Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)) < long ? [255, 255, 255] : null
    })
  }
  line([plan.flag, plan.flag], 1, [255, 0, 0])
  plan.blocks.forEach((lot, n) => {
    const [cx, cz] = [lot.at[0] - Math.sin(lot.turn) * lot.deep / 2, lot.at[1] - Math.cos(lot.turn) * lot.deep / 2]
    const mark = (x: number, z: number) => dots.set([255, 255, 255], (Math.round((z + 50) * scale) * wide + Math.round((x + 66) * scale)) * 3)
    ;[...String(n)].forEach((digit, k) => [...DIGITS[Number(digit)]].forEach((on, at) => {
      if (on === '1') for (let a = 0; a < 0.8; a += 0.12) for (let b = 0; b < 0.8; b += 0.12) mark(cx + k * 3.4 + (at % 3) * 0.9 + a - 1.5, cz + Math.floor(at / 3) * 0.9 + b - 2)
    }))
    const [fx, fz] = [Math.sin(lot.turn), Math.cos(lot.turn)] // which way it faces
    for (let t = -1; t < 1; t += 0.1) mark(lot.at[0] + fx * t, lot.at[1] + fz * t)
  })
  return png(wide, tall, dots)
}

export function png(wide: number, tall: number, dots: Uint8Array): Buffer {
  const lines = Buffer.alloc((wide * 3 + 1) * tall)
  for (let j = 0; j < tall; j++) lines.set(dots.subarray(j * wide * 3, (j + 1) * wide * 3), j * (wide * 3 + 1) + 1)
  const table = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const chunk = (name: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(name), data])
    let sum = 0xffffffff
    for (const byte of body) sum = table[(sum ^ byte) & 255] ^ (sum >>> 8)
    const [size, check] = [Buffer.alloc(4), Buffer.alloc(4)]
    size.writeUInt32BE(data.length)
    check.writeUInt32BE((sum ^ 0xffffffff) >>> 0)
    return Buffer.concat([size, body, check])
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(wide, 0)
  head.writeUInt32BE(tall, 4)
  head.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(lines)), chunk('IEND', Buffer.alloc(0))])
}
