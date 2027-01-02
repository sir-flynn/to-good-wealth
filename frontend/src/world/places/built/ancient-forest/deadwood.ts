import { Vector3 } from 'three'
import { Cards } from './Cards'
import { Clay, mixed, noise, type Station, tone } from './Clay'
import { saplings } from './conifers'
import { creekAt, off, offWalk } from './ground'
import type { Grove } from './grove'
import { beyond, BRIDGE, HEMLOCK_BARK, NURSE, PLATE, RED_WOOD, SPRUCE_BARK } from './measures'
import { fronds, hang, nap } from './moss'

const RAD = Math.PI / 180
/** Where a log's back is, so many metres along it, for whatever lives there. */
export const backOf = ({ floor }: Pick<Grove, 'floor'>, along: number): readonly [u: number, y: number, v: number] => {
  const [u, v] = beyond(NURSE.at, along, NURSE.way)
  return [u, floor(u, v) + NURSE.thick * 1.62 * (1 - along / NURSE.long * 0.3), v]
}

/** A spruce that fell some hundred years ago, soft and red, with a row of young hemlocks standing along its back. */
function nurse(grove: Grove) {
  const { floor, random: chance, share, work: { to } } = grove
  const random = chance(21)
  const [wood, cards] = [new Clay(share.solid), new Cards()]
  wood.lumps = [0.2, 0.9]
  // moss over its back; its sides are broken open here and there, and red
  const broken = (along: number, round: number) => noise(along * 13, Math.abs(round - 0.5) * 7) > 0.52 && Math.abs(round - 0.5) > 0.13
  wood.coat = (along, round) => (along < 0.02 || along > 0.98 ? [0.34, 4] : broken(along, round) ? [0.26, 2] : [0.42 + 0.55 * Math.sin(round * Math.PI), 1])
  const stations = Array.from({ length: 9 }, (_, i): Station => {
    const along = i / 8 * NURSE.long
    const [u, v] = beyond(NURSE.at, along, NURSE.way)
    const thick = NURSE.thick * (1 - 0.3 * i / 8)
    return [u, floor(u, v) + thick * 0.62, v, thick]
  })
  const log = wood.tube(stations, (along, round) => (along < 0.02 || along > 0.98 || broken(along, round) ? mixed(RED_WOOD, '#4a3526', along < 0.02 || along > 0.98 ? 0.75 : 0.55) : tone(SPRUCE_BARK)), 18, 52)
  nap(cards, log, random, share, 0.17, 46)
  hang(cards, log, random, share, { from: 0.03, to: 0.97, long: 0.5, low: (u, v) => floor(u, v) + 0.05, much: 0.8 })
  for (let n = 0; n < (share.fine ? 16 : 7); n++) fronds(cards, log.at(0.03 + 0.94 * random(), 0.5 + (random() - 0.5) * 0.3, -0.03), random, { count: 7, long: 0.35 + random() * 0.25, wide: 0.07, rise: 0.8, dark: '#4c6b28', light: '#8db145' })

  // the young ones, and their roots that ride over the log to the ground
  const young = Array.from({ length: 14 }, (_, i) => {
    const along = 1.6 + i * 1.6 + (random() - 0.5) * 0.7
    return { at: backOf(grove, along), along, high: [0.5, 2.4, 0.3, 4.6, 1.1, 6, 0.7, 3.2, 5.2, 0.4, 2, 3.8, 0.9, 1.5][i] }
  })
  wood.coat = [0.5, 0]
  wood.lumps = [0.1, 2]
  for (const { at: [u, y, v], high } of young) if (high > 2) for (const side of [-1, 1]) for (const lean of [-0.3, 0.35]) {
    const on = (out: number, drop: number, thick: number): Station => {
      const [a, b] = beyond(beyond([u, v], out * side, NURSE.way + 90), lean * out, NURSE.way)
      return [a, Math.max(y - drop, floor(a, b) - 0.06), b, thick * (0.4 + high * 0.1)]
    }
    wood.tube([on(0, -0.06, 0.09), on(0.42, 0.05, 0.08), on(0.74, 0.5, 0.07), on(0.88, 1, 0.055), on(1.25, 1.4, 0.03)], HEMLOCK_BARK, 6, 9)
  }
  wood.raise(to, 'nurse log')
  cards.raise(to, 'nurse log moss')
  saplings(grove, young, 'row of hemlocks', true)
}

/** The disc of roots and earth that a great tree tore up when it went over, higher than two people. */
function plate({ floor, random: chance, share, work: { to } }: Grove) {
  const random = chance(25)
  const [wood, cards] = [new Clay(share.solid), new Cards()]
  const { at: [u, v], way, high } = PLATE
  const y = floor(u, v) + high * 0.44
  const [ahead, aside] = [new Vector3(Math.sin(way * RAD), 0, -Math.cos(way * RAD)), new Vector3(Math.cos(way * RAD), 0, Math.sin(way * RAD))]
  const on = (a: number, r: number, out: number): Vector3 => new Vector3(u, y, v).addScaledVector(aside, Math.cos(a) * r).addScaledVector(ahead, out).setY(y + Math.sin(a) * r)
  const edge = (a: number) => high * 0.34 * (0.66 + 0.4 * noise(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + 4) + 0.3 * noise(Math.cos(a) * 7 + 4, Math.sin(a) * 7 + 9))
  wood.coat = (along, round) => [along > 0.55 && Math.sin(round * 6.283) > 0.1 ? 0.6 : 0.3, 0]
  // earth, bulging to the front and hollow nowhere, closed behind
  wood.skin(share.fine ? 44 : 22, 9, (p, q, out) => {
    const a = (p === 1 ? 0 : p) * 6.283
    const r = Math.sin(q * Math.PI * 0.94) * edge(a)
    return out.copy(on(a, r, Math.cos(q * Math.PI) * 0.62 + 0.34 * (noise(Math.cos(a) * r * 1.3 + 3, Math.sin(a) * r * 1.3) - 0.5)))
  }, (_, __, at) => mixed('#4a3626', '#86684a', noise(at.x * 2 + at.z, at.y * 2)), [9, 5], true)
  for (let i = 0; i < (share.fine ? 46 : 20); i++) {
    const a = i / (share.fine ? 46 : 20) * 6.283 + random() * 0.25
    const [long, thick, twist] = [high * (0.26 + random() ** 1.5 * 0.34), 0.03 + random() ** 2 * 0.11, (random() - 0.5) * 1.7]
    const p = (t: number, out: number, r: number): Station => { const { x, y: h, z } = on(a + twist * t * t, long * t, out); return [x, Math.max(h, floor(x, z) - 0.1), z, r] }
    wood.coat = Math.sin(a) > 0.3 ? [0.52, 2] : [0.2, 2]
    const root = wood.tube([p(0.08, 0.6, thick * 1.5), p(0.36, 0.6 + random() * 0.1, thick * 1.25), p(0.68, 0.4 + random() * 0.16, thick * 0.85), p(0.88, 0.2 + random() * 0.5, thick * 0.5), p(1, 0.1 + random() * 0.7, thick * 0.15)], mixed('#5a4636', '#8a7058', random()), 5, 9)
    if (Math.abs(Math.cos(a)) < 0.9) hang(cards, root, random, share, { long: 0.5, low: (x, z) => floor(x, z) + 0.1, from: 0.4, much: 0.7 })
  }
  // and the trunk that lies away behind it
  wood.coat = (_, round) => [0.45 + 0.5 * Math.sin(round * Math.PI), 1]
  wood.lumps = [0.16, 1]
  const log = wood.tube([0, 3, 7, 12, 17].map((back, i): Station => { const { x, z } = on(0, 0, -0.4 - back); return [x, i ? floor(x, z) + 0.45 - i * 0.05 : y - 0.5, z, 0.72 - i * 0.07] }), SPRUCE_BARK, 14, 18)
  nap(cards, log, random, share, 0.16, 26)
  wood.raise(to, 'root plate')
  cards.raise(to, 'root plate moss')
}

/** Logs, stumps, sticks and boughs that came down last winter, and stones under moss. */
/** Off the planks and the log bridge. */
const freeOfWalk = (u: number, v: number) => offWalk(u, v) > 1.1 && off([BRIDGE.from, beyond(BRIDGE.from, BRIDGE.long, BRIDGE.way)], u, v) > 1

function litter({ floor, water, free, random: chance, share, work: { to } }: Grove) {
  const random = chance(27)
  const [wood, cards] = [new Clay(share.solid), new Cards()]
  let wet = 0
  for (let n = 0, put = 0; n < 400 && put < (share.fine ? 15 : 8); n++) {
    const [u, v] = [(random() - 0.5) * 84 + 4, (random() - 0.5) * 76]
    const [turn, long, thick] = [random() * 360, 3 + random() * 9, 0.14 + random() * 0.32]
    if (Array.from({ length: 9 }, (_, i) => beyond([u, v], i / 8 * long, turn)).some(([a, b]) => !free(a, b, thick + 0.5))) continue
    put++
    wood.coat = (along, round) => (along < 0.02 || along > 0.98 ? [0.3, 4] : [0.4 + 0.55 * Math.sin(round * Math.PI), 2])
    wood.lumps = [0.2, 1.4]
    const log = wood.tube([0, 0.35, 0.7, 1].map((t, i): Station => { const [a, b] = beyond([u, v], t * long, turn + i * 1.5); return [a, floor(a, b) + thick * 0.55, b, thick * (1 - t * 0.35)] }), (along) => tone(along < 0.02 || along > 0.98 ? '#7a5238' : '#5d4a3c'), 10, 16)
    nap(cards, log, random, share, 0.13, 20)
    for (let k = 0; k < share.fine; k++) fronds(cards, log.at(random(), 0.5, -0.03), random, { count: 6, long: 0.3 + random() * 0.2, wide: 0.06, rise: 0.8, dark: '#4c6b28', light: '#8db145' })
  }
  wood.coat = [0.3, 0]
  wood.lumps = [0, 1]
  for (let n = 0; n < (share.fine ? 90 : 26); n++) {
    const [u, v] = [(random() - 0.5) * 52 + 3, (random() - 0.5) * 34]
    if (!free(u, v, 0.1)) continue
    const [turn, long] = [random() * 360, 0.5 + random() * 1.6]
    if (!free(...beyond([u, v], long, turn + 14), 0.1)) continue
    wood.tube([0, 0.5, 1].map((t, i): Station => { const [a, b] = beyond([u, v], t * long, turn + i * 14); return [a, floor(a, b) + 0.05 + t * 0.08, b, 0.022 * (1 - t * 0.7)] }), '#5b4c3f', 4, 3)
  }
  // stones in the creek and along it, with moss on their backs
  wood.coat = (_, __, p) => [Math.min(0.85, Math.max(0, (p.y - wet) * 3)), 3]
  for (let n = 0; n < (share.fine ? 46 : 22); n++) {
    const along = -16 + random() * 50
    const [u, v] = creekAt(along, (random() < 0.5 ? -1 : 1) * (1.45 + random() * 1.1))
    if (!freeOfWalk(u, v)) continue
    const size = 0.12 + random() ** 2 * 0.36
    wet = water(along) + 0.05
    wood.ball([u, wet - 0.05 + size * 0.12, v], [size * (1 + random() * 0.6), size * (0.6 + random() * 0.3), size * (0.8 + random() * 0.5)], mixed('#4d4a42', '#77736a', random()), 9)
  }
  // roots that cross the path, worn by boots
  wood.coat = [0.12, 0]
  wood.lumps = [0.2, 3]
  const across: [u: number, v: number, way: number][] = [[-7.5, -0.9, 168], [1.5, 1, 12], [8.3, 1.9, 190], [9.4, 2.2, 176], [14.6, 3, 24], [21.5, 3.4, 170]]
  for (const [u, v, way] of across) for (const part of [0, 1]) {
    const from = beyond([u, v], -1.5, way)
    wood.tube([0, 0.9, 1.9, 2.9, 3.6].map((t, i): Station => { const [a, b] = beyond(from, t, way + part * i * 9 + Math.sin(i * 2 + u) * 9); return [a, floor(a, b) + (i === 0 || i === 4 ? -0.1 : 0.005), b, 0.055 - part * 0.018] }), '#6d594a', 6, 12)
  }
  wood.raise(to, 'fallen wood')
  cards.raise(to, 'fallen wood moss')
}

/** The log that lies over the creek, hewn flat on top, with one rail. */
function bridge({ floor, random: chance, share, work: { to } }: Grove) {
  const random = chance(29)
  const [wood, cards] = [new Clay(share.fine ? 1 : 0.7), new Cards()]
  const { from, way, long, thick } = BRIDGE
  const y = Math.max(floor(...from), floor(...beyond(from, long, way))) + 0.16
  const frame = (along: number, aside: number, up: number): [number, number, number] => { const [u, v] = beyond(beyond(from, along, way), aside, way + 90); return [u, y + up, v] }
  wood.coat = (_, round) => (Math.abs(round - 0.5) < 0.17 ? [0.05, 2] : [0.62, 1])
  wood.skin(16, 20, (p, q, out) => {
    const a = (p === 1 ? 0 : p) * 6.283
    const r = q === 0 || q === 1 ? 0 : thick * (1 + 0.1 * (noise(q * 14, Math.cos(a) * 2) - 0.5))
    const along = Math.min(1, Math.max(0, (q * 20 - 1) / 18)) * long
    return out.set(...frame(along, -Math.sin(a) * r, Math.min(0.17, -Math.cos(a) * r) - 0.2))
  }, (_, round) => tone(Math.abs(round - 0.5) < 0.17 ? '#8b7a66' : SPRUCE_BARK), [thick * 6.283, long], true)
  wood.coat = [0.3, 2]
  for (const along of [0.5, 3.2, 5.9, 8.5]) { const [a, b] = [frame(along, 0.42, -0.3), frame(along, 0.46, 1.02)]; wood.tube([[...a, 0.05], [...b, 0.045]], '#83725f', 7, 1) }
  wood.tube([0, 3, 6, 9].map((along, i): Station => [...frame(along, 0.45, 1 + (i % 2) * 0.03), 0.05]), '#8b7a66', 7, 9)
  for (let n = 0; n < 60 * share.nap; n++) {
    const foot = new Vector3(...frame(random() * long, (random() < 0.5 ? -1 : 1) * 0.36, -0.08 - random() * 0.2))
    cards.put('nap', foot, new Vector3(Math.sin(way * RAD), 0, -Math.cos(way * RAD)).multiplyScalar(0.11), new Vector3(0, -0.2, 0), new Vector3(0, 1, 0), mixed('#8a8f3a', '#c3c04a', random() * 0.4))
  }
  wood.raise(to, 'log bridge')
  cards.raise(to, 'log bridge moss')
}

export function deadwood(grove: Grove) {
  nurse(grove)
  plate(grove)
  litter(grove)
  bridge(grove)
}
