import type { Work } from '../kind'
import { along, DARK, DECK, GREY, LONG, MAIN, NAVY, OCHRE, WHITE, WORK } from './measures'
import type { At, Solid } from '../../kit/building/Solid'
import { smooth } from '../../kit/noise'

const [KEEL, THICK] = [-1.7, 0.14]
/** The top of her side: low about the working deck, a step up before the house, and rising to the bow. */
export const sheer = (t: number) => 3.3 + 2.6 * smooth(0.405, 0.455, t) + 1.1 * smooth(0.6, 1, t)
/** Half her breadth at a share of her length, `h` being how high up her side. The bow flares. */
const half = (t: number, h: number) => {
  const entry = Math.max(0, 1 - (Math.max(0, t - 0.52) / 0.48) ** (1.9 + 0.9 * Math.max(0, h)))
  return 5.2 * (0.93 + 0.07 * smooth(0, 0.12, t)) * entry * (0.94 + 0.06 * Math.max(0, h))
}
const upOn = (t: number, y: number) => Math.max(0, y) / sheer(t)
const back = (t: number, h: number) => LONG * t - 3.6 * (1 - h) * smooth(0.6, 1, t) + 0.7 * (1 - h) * (1 - smooth(0, 0.1, t))
/** A spot on her side, `way` being 1 to starboard. */
export const side = (t: number, y: number, way: number, inner = 0): At => {
  const h = upOn(t, y)
  return [along(back(t, h)), y, way * Math.max(0, half(t, h) - inner)]
}
/** The share of her length that has its deck's edge over a u. */
export const shareAt = (u: number, y: number) => {
  let [a, b] = [0, 1]
  for (let i = 0; i < 22; i++) {
    const m = (a + b) / 2
    if (side(m, y, 1)[0] < u) a = m
    else b = m
  }
  return (a + b) / 2
}

/** Her deck before the break, which rises a little to the bow. */
export const fore = (t: number) => MAIN + 0.95 * smooth(0.6, 1, t)

export function hull(s: Solid, { detail }: Work) {
  const fine = detail.mouldings
  const long = fine ? 64 : 34
  const lines = Array.from({ length: long + 1 }, (_, i) => { // closer where she bends
    const t = i / long
    return t < 0.5 ? t * (0.9 + 0.2 * t) : 1 - (1 - t) * (1.2 - 0.4 * (1 - t))
  })
  const bands: [low: (t: number) => number, high: (t: number) => number, rows: number, colour: string][] = [
    [() => KEEL, () => 0.35, 2, '#713a33'], [() => 0.35, () => 0.6, 1, WHITE], [() => 0.6, (t) => sheer(t) - 0.28, fine ? 7 : 4, NAVY], [(t) => sheer(t) - 0.28, sheer, 1, WHITE],
  ]
  for (const way of [1, -1]) {
    for (const [low, high, rows, colour] of bands) s.skin('plates', long, rows, (t, k) => side(t, low(t) + (high(t) - low(t)) * k, way), colour, { flip: way < 0, lines, metres: (t, k) => [t * LONG, low(t) + (high(t) - low(t)) * k] })
    // the bulwark has a thickness and an inner face, white as the deckhouse
    s.skin('paintwork', long, 1, (t, k) => side(t, sheer(t), way, THICK * k), WHITE, { flip: way < 0, lines })
    s.skin('paintwork', long, 1, (t, k) => side(t, sheer(t) - k * (sheer(t) - (t < 0.43 ? WORK : fore(t))), way, THICK), '#cfcec6', { flip: way < 0, lines })
    // a fender of steel along the low side, where small boats lie
    s.pipe('paintwork', Array.from({ length: 13 }, (_, i) => side(0.008 + i / 12 * 0.4, 2.35, way, -0.05)), 0.12, '#1a263b', fine ? 6 : 4)
    if (fine) {
      for (const t of [0.07, 0.15, 0.23, 0.31, 0.38]) { // slots that let the water off the deck
        const [a, b] = [side(t - 0.011, 2.72, way, -0.02), side(t + 0.011, 2.72, way, -0.02)]
        s.face('paintwork', way > 0 ? [a, b, [b[0], 2.95, b[2]], [a[0], 2.95, a[2]]] : [b, a, [a[0], 2.95, a[2]], [b[0], 2.95, b[2]]], '#10161f')
        for (const inner of [THICK + 0.01]) {
          const [p, q] = [side(t - 0.011, 2.56, way, inner), side(t + 0.011, 2.56, way, inner)]
          s.face('paintwork', way > 0 ? [q, p, [p[0], 2.82, p[2]], [q[0], 2.82, q[2]]] : [p, q, [q[0], 2.82, q[2]], [p[0], 2.82, p[2]]], '#1b2532')
        }
      }
    }
    // round lights along the cabins below
    const ports = fine ? 9 : 6
    for (let i = 0; i < ports; i++) {
      const u = 1.2 + i * 14 / ports
      const t = shareAt(u, 3.9)
      disc(s, u, 3.9, side(t, 3.9, way)[2], way, 0.27, '#aeb2b2', 'paintwork', 0.02, fine ? 12 : 7)
      disc(s, u, 3.9, side(t, 3.9, way)[2], way, 0.19, i % 4 === 2 ? '#1a222b' : '#ffd49a', i % 4 === 2 ? 'gloss' : 'glow', 0.05, fine ? 12 : 7)
    }
    // the anchor in its pipe, and the rust that runs down from it
    const t = shareAt(17.4, 4.9)
    const [, , z] = side(t, 4.9, way)
    disc(s, 17.4, 4.9, z, way, 0.3, '#11161f', 'paintwork', 0.03, 12)
    s.pipe('paintwork', [[17.4, 5, z + way * 0.06], [17.35, 4.1, side(shareAt(17.35, 4.1), 4.1, way)[2] + way * 0.16]], 0.1, '#5d6063', 6)
    s.pipe('paintwork', [[16.95, 4.42, side(shareAt(16.95, 4.42), 4.42, way)[2] + way * 0.14], [17.35, 4.02, side(shareAt(17.35, 4.02), 4.02, way)[2] + way * 0.2], [17.75, 4.42, side(shareAt(17.75, 4.42), 4.42, way)[2] + way * 0.14]], 0.11, '#5d6063', 6)
    for (const [du, low] of [[0.14, 1.6], [-0.2, 2.5], [0.34, 2.9]]) {
      const at = (u: number, y: number): At => [u, y, side(shareAt(u, y), y, way)[2] + way * 0.025]
      const edge: At[] = [at(17.35 + du - 0.05, low), at(17.35 + du + 0.05, low), at(17.35 + du + 0.09, 3.9), at(17.35 + du - 0.09, 3.9)]
      s.face('paintwork', way > 0 ? edge : edge.toReversed(), '#4a3a3f')
    }
    if (fine) for (let i = 0; i < 6; i++) { // how deep she lies, marked at the bow and the stern
      const y = 0.75 + i * 0.3
      for (const u of [-21.4, 19.6 + i * 0.1]) {
        const at = (du: number, dy: number): At => [u + du, y + dy, side(shareAt(u + du, y + dy), y + dy, way)[2] + way * 0.02]
        const edge = [at(0, 0), at(0.16, 0), at(0.16, 0.13), at(0, 0.13)]
        s.face('paintwork', way > 0 ? edge : edge.toReversed(), WHITE)
      }
    }
  }
  // her stern, flat and leaning in to the water
  const lows = [KEEL, 0.35, 0.6, sheer(0) - 0.28, sheer(0)]
  lows.slice(1).forEach((y1, i) => {
    const y0 = lows[i]
    s.face('paintwork', [side(0, y0, -1), side(0, y0, 1), side(0, y1, 1), side(0, y1, -1)], bands[i][3])
  })
  const top = sheer(0)
  const [u0, , wide] = side(0, top, 1)
  s.box('paintwork', [u0, WORK, -wide + 0.1], [u0 + THICK, top, -2.6], '#cfcec6', '', WHITE)
  s.box('paintwork', [u0, WORK, 2.6], [u0 + THICK, top, wide - 0.1], '#cfcec6', '', WHITE)
  s.box('paintwork', [u0, WORK, -2.6], [u0 + THICK, top - 0.02, 2.6], '#cfcec6', '', OCHRE)

  // the working deck, planked between two steel waterways
  const end = along(20.9)
  s.skin('paintwork', 10, 1, (k, way) => {
    const t = 0.002 + k * (shareAt(end, WORK) - 0.002)
    return [side(t, 3.3, 1)[0], WORK, (1 - 2 * way) * half(t, 0.8)]
  }, DECK, { flip: false })
  s.face('boards', [[along(1.1), WORK + 0.035, 4.3], [along(19), WORK + 0.035, 4.3], [along(19), WORK + 0.035, -4.3], [along(1.1), WORK + 0.035, -4.3]], '#a98a62')
  // the step up to the deck beside the house
  for (const way of [1, -1]) {
    const edge = side(shareAt(end, WORK), WORK, 1, 0.1)[2]
    const [z0, z1] = way > 0 ? [4, edge] : [-edge, -4]
    s.face('paintwork', [[end, WORK, z0], [end, WORK, z1], [end, MAIN, z1], [end, MAIN, z0]], WHITE)
  }
  const first = shareAt(end, MAIN)
  s.skin('paintwork', fine ? 26 : 14, 1, (k, way) => {
    const t = first + (1 - first) * k
    const [u, , z] = side(t, fore(t), 1, THICK * 0.5)
    return [u, fore(t), (1 - 2 * way) * z]
  }, DECK, { metres: (k, way) => [k * 26, way * 9] })
  s.face('paintwork', [[end, MAIN + 0.001, -4.1], [end, MAIN + 0.001, 4.1], [end, MAIN - 0.2, 4.1], [end, MAIN - 0.2, -4.1]], GREY)
  foredeck(s, fine)
}

/** A round plate on her side, facing out. */
function disc(s: Solid, u: number, y: number, z: number, way: number, r: number, colour: string, finish: string, out: number, sides: number) {
  // it lies as her side does there
  s.face(finish, Array.from({ length: sides }, (_, k): At => {
    const a = k / sides * Math.PI * 2 * way
    const [pu, py] = [u + Math.cos(a) * r, y + Math.sin(a) * r]
    return [pu, py, (Math.abs(z) < 0.3 ? z : side(shareAt(pu, py), py, way)[2]) + way * out]
  }), colour)
}

/** The windlass, the bollards, the chains, and a staff with a lamp at the very bow. */
function foredeck(s: Solid, fine: boolean) {
  const y = (u: number) => fore(shareAt(u, 5.6))
  const at = along(40.3)
  const foot = y(at)
  s.box('paintwork', [at - 0.7, foot, -1.1], [at + 0.7, foot + 0.55, 1.1], GREY)
  s.box('paintwork', [at - 0.35, foot + 0.55, -0.45], [at + 0.45, foot + 1.25, 0.45], OCHRE)
  for (const z of [-1.1, 1.1]) {
    s.pipe('paintwork', [[at, foot + 0.9, z - 0.35], [at, foot + 0.9, z + 0.35]], 0.3, DARK, fine ? 12 : 7)
    for (const out of [-0.38, 0.38]) s.pipe('paintwork', [[at, foot + 0.9, z + out - 0.04], [at, foot + 0.9, z + out + 0.04]], 0.5, OCHRE, fine ? 14 : 8)
    s.pipe('paintwork', [[at + 0.3, foot + 0.95, z], [at + 1.8, foot + 0.4, z * 1.05], [at + 2.3, foot + 0.1, z * 1.1]], 0.07, '#3a3532', 5)
    for (const u of [along(37.9), along(41.3)]) for (const d of [0, 0.5]) s.lathe('paintwork', [u + d, z > 0 ? (u > 17 ? 1.75 : 3.1) : -(u > 17 ? 1.75 : 3.1)], [[0.14, y(u) - 0.05], [0.14, y(u) + 0.5], [0.2, y(u) + 0.52], [0.2, y(u) + 0.62], [0, y(u) + 0.62]], DARK, fine ? 10 : 6)
  }
  // a low breakwater before the house, folded in the middle
  const u = along(38.6)
  for (const way of [1, -1]) {
    const line: At[] = [[u, y(u), way * 2.9], [u + 1, y(u), 0], [u + 1, y(u) + 0.8, 0], [u, y(u) + 0.8, way * 2.9]]
    s.face('paintwork', line, WHITE)
  }
  s.pipe('paintwork', [[along(45.5), 5.8, 0], [along(45.9), 9, 0]], [0.07, 0.045], WHITE, 5)
  s.box('glow', [along(45.75), 9, -0.13], [along(46.05), 9.28, 0.13], '#ffe6bd')
  s.lathe('paintwork', [along(42), 0], [[0.32, y(along(42)) - 0.1], [0.32, y(along(42)) + 0.5], [0.42, y(along(42)) + 0.75], [0.2, y(along(42)) + 0.95], [0, y(along(42)) + 0.98]], WHITE)
}
