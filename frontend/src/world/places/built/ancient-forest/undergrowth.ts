import { Color, Vector3 } from 'three'
import type { Stand } from '../../kit/parts'
import type { Random } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import { Cards } from './Cards'
import { Clay, mixed, type Station } from './Clay'
import { saplings } from './conifers'
import { byCreek, offPath, offSight, onRound, outOfHall } from './ground'
import type { Grove } from './grove'
import { CELL, FERN, OURS, SORREL, spot } from './measures'
import { sprays } from './moss'

/** A sword fern, a unit high: fronds that rise and bow from one foot, a few of last year's lying brown beneath. */
function fern(random: Random, count: number, steps: number): Shape {
  const cards = new Cards()
  for (let i = 0; i < count; i++) {
    const old = i % 6 === 5
    const turn = (i * 0.618 + random() * 0.08) * 6.283
    const inner = random()
    const [reach, rise] = old ? [0.85, 0.35] : [0.55 + inner * 0.55, 1.55 - inner * 0.75]
    const way = new Vector3(Math.sin(turn), 0, Math.cos(turn))
    const line = Array.from({ length: steps + 1 }, (_, k) => { const t = k / steps; return way.clone().multiplyScalar(reach * (0.06 + 0.94 * t)).setY(rise * t - (rise * 0.52 + 0.14) * t * t) })
    const side = new Vector3(way.z, (random() - 0.5) * 0.7, -way.x).normalize().multiplyScalar(0.09 + random() * 0.03)
    cards.strip(CELL.fern, line, side, way.clone().multiplyScalar(0.5).setY(0.85).normalize(), old ? [mixed('#4a3a20', '#6b4f28', random()), mixed('#6b4f28', '#8a6a34', random())] : [mixed('#2c3418', FERN, 0.3), mixed(FERN, '#98a24c', random() * 0.8)], { loose: 0.018, flip: i % 2 > 0 })
  }
  return cards.shape()
}

/** A patch of wood sorrel, its leaves held level a hand over the ground. */
function sorrel(random: Random, count: number): Shape {
  const cards = new Cards()
  for (let i = 0; i < count; i++) {
    const [a, turn] = [i / count * 6.283 + random(), random() * 6.283]
    const far = i ? 0.3 + random() * 0.24 : 0
    const along = new Vector3(Math.sin(turn), (random() - 0.5) * 0.3, Math.cos(turn)).multiplyScalar(0.42)
    const at = new Vector3(Math.sin(a) * far, 0.1 + random() * 0.14, Math.cos(a) * far)
    cards.strip(CELL.sorrel, [at.clone().sub(along), at.clone().add(along)], new Vector3(along.z, (random() - 0.5) * 0.14, -along.x), new Vector3(0, 1, 0), [mixed('#47552a', SORREL, random()), mixed('#54662f', SORREL, 0.5 + random() * 0.5)])
  }
  return cards.shape()
}

/** Salmonberry and huckleberry: loose leaves about thin stems, a unit high. */
function bush(random: Random, count: number): Shape {
  const cards = new Cards()
  for (let i = 0; i < count; i++) {
    const [a, turn] = [random() * 6.283, random() * 6.283]
    const y = 0.2 + 0.75 * random()
    const far = Math.sqrt(random()) * (0.3 + 0.3 * Math.sin(y * 3))
    const at = new Vector3(Math.sin(a) * far, y, Math.cos(a) * far)
    const along = new Vector3(Math.sin(turn), (random() - 0.5) * 0.9, Math.cos(turn)).multiplyScalar(0.17)
    cards.strip(CELL.bush, [at.clone().sub(along), at.clone().add(along)], new Vector3(along.z, (random() - 0.5) * 0.1, -along.x), new Vector3(Math.sin(a) * 0.5, 0.8, Math.cos(a) * 0.5).normalize(), [mixed('#3b5522', '#6f9138', y * random()), mixed('#4b6a2a', '#86a845', y)], { loose: 0.01 })
  }
  return cards.shape()
}

/** All that grows to the knee and to the shoulder. Almost no earth is bare. */
export function undergrowth(grove: Grove) {
  const { random: chance, share, floor, free, work: { to } } = grove
  const random = chance(61)
  const fine = share.fine > 0
  const about = { frame: 'building', finish: 'foliage', receives: true } as const

  /** Spots so wide apart, thickest near the grove and `most` metres out. */
  const scatter = (count: number, most: number, wide: number, apart: number, ok: (u: number, v: number) => boolean = () => true) => {
    const cells = new Map<string, [number, number][]>()
    const found: [u: number, v: number][] = []
    for (let n = 0; n < count * 12 && found.length < count; n++) {
      const [u, v] = spot(most * random() ** 0.72, random() * 360)
      if (!free(u, v, wide) || !ok(u, v)) continue
      const [i, j] = [Math.floor(u / apart), Math.floor(v / apart)]
      const close = [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => cells.get(`${i + a},${j + b}`)?.some(([x, z]) => Math.hypot(x - u, z - v) < apart)))
      if (close) continue
      const key = `${i},${j}`
      cells.set(key, [...cells.get(key) ?? [], [u, v]])
      found.push([u, v])
    }
    return found
  }
  /** Larger along the path and by the trees' feet, where somebody looks. */
  const stands = (spots: [number, number][], size: () => number, light = 1, sink = 0.04): Stand[] => spots.map(([u, v]) => {
    const [s, l, warm] = [size(), light * (0.72 + random() * 0.45), 0.94 + random() * 0.14]
    return { at: [u, floor(u, v) - sink, v], turn: random() * 6.283, size: [s * (0.9 + random() * 0.3), s, s * (0.9 + random() * 0.3)], colour: new Color(l * warm, l, l * 0.9) }
  })

  const ferns = scatter(share.ferns, share.wall > 100 ? 62 : 46, 0.42, 1.15, (u, v) => random() < 0.4 + 0.6 * (outOfHall(u, v) > 0.75 || offPath(u, v) < 2.6 ? 1 : 0))
  const near = ferns.filter(([u, v]) => Math.hypot(u - 3, v) < (fine ? 27 : 15))
  const far = ferns.filter((each) => !near.includes(each))
  for (const i of [0, 1, 2]) to.crowd(to.shape(`sword fern ${i}`, () => fern(chance(80 + i), fine ? 19 : 12, fine ? 3 : 2)), stands(near.filter((_, n) => n % 3 === i), () => 0.72 + random() * 0.5), { ...about, name: 'forest ferns', casts: fine })
  to.crowd(to.shape('sword fern far', () => fern(chance(84), 9, 1)), stands(far, () => 0.8 + random() * 0.55), { ...about, name: 'forest ferns far' })

  to.crowd(to.shape('sorrel', () => sorrel(chance(90), fine ? 5 : 4)), stands(scatter(share.plants, fine ? 34 : 24, 0.16, 0.5), () => 0.75 + random() * 0.6, 0.9, 0.05), { ...about, name: 'forest sorrel' })
  to.crowd(to.shape('bush', () => bush(chance(92), fine ? 30 : 16)), stands(scatter(fine ? 110 : 44, 64, 0.8, 2.6, (u, v) => offSight(u, v) > 2.2 && !onRound(u, v, 1) && (outOfHall(u, v) > 1.25 || Math.abs(byCreek(u, v)[1]) < 5)), () => 1 + random() * 0.9), { ...about, name: 'forest bushes', casts: fine })

  // vine maples: several thin stems that bow over, with leaves in level tiers
  const [wood, cards] = [new Clay(fine ? 1 : 0.7), new Cards()]
  wood.coat = (along) => [0.66 - along * 0.5, 0]
  for (const [u, v] of scatter(fine ? 15 : 8, 44, 1, 7, (a, b) => outOfHall(a, b) > 1.2 && offPath(a, b) > 3 && offSight(a, b) > 4.5 && !onRound(a, b, 3.5))) {
    for (let s = 0; s < 4; s++) {
      const [a, high] = [random() * 6.283, 2.6 + random() * 2]
      const on = (out: number, y: number, thick: number): Station => [u + Math.sin(a) * out, floor(u, v) + y, v + Math.cos(a) * out, thick]
      const stem = wood.tube([on(0.1, -0.1, 0.045), on(0.5, high * 0.5, 0.034), on(1.4, high * 0.86, 0.024), on(2.5, high * 0.95, 0.016), on(3.4, high * 0.78, 0.008)], '#56603a', 5, 9)
      sprays(cards, stem, random, Math.round(26 * share.leaves), 0.35, 0.26, 0.8)
    }
  }
  wood.raise(to, 'vine maples')
  cards.raise(to, 'vine maple leaves', { casts: fine })

  const young = scatter(fine ? 46 : 24, Math.min(OURS, share.wall) - 6, 1.2, 4.5, (u, v) => outOfHall(u, v) > 1.4 && offPath(u, v) > 3.5 && offSight(u, v) > 3.5 && !onRound(u, v, 1.5))
  saplings(grove, young.map(([u, v]) => ({ at: [u, floor(u, v), v] as const, high: 2 + random() ** 2 * 9 })), 'saplings')
}
