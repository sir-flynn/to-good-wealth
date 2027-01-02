import { Color } from 'three'
import { describe, expect, it } from 'vitest'
import { CHARACTERS } from '../describe'
import { SPAN, drawHeights, drawPaints } from '../draw/fromAbove'
import { geometryOf } from '../draw/handOver'
import { FINE, bytesOf, weld } from '../draw/weld'
import { LANDMARKS, landmark } from '../landmarks'
import type { Plan } from '../plans/plan'
import { styleOf } from '../styles'
import { ON_PLOT } from '../works'
import { Bag } from './bag'
import { dice } from './dice'
import { FORMS, house } from './house'
import { BLOOMS, COATS, K, OPENING, bulb, colour, ink, plain } from './inks'
import { cutUp, fromLine, inside, noise } from './sums'
import { tree, type Tree } from './trees'

describe('dice', () => {
  const throws = (seed: number) => { const r = dice(seed); return Array.from({ length: 5 }, () => r()) }
  it('fall the same way for the same number, in every browser', () => {
    expect(throws(7)).toEqual(throws(7))
    expect(throws(7)).not.toEqual(throws(8))
    expect(dice(1)()).toBeCloseTo(0.5465, 3)
  })
  it('are fair enough, and stay from 0 up to 1', () => {
    const r = dice(3)
    const all = Array.from({ length: 4000 }, () => r())
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...all)).toBeLessThan(1)
    expect(all.reduce((a, b) => a + b) / all.length).toBeCloseTo(0.5, 1)
  })
  it('lend a set of their own that changes nothing for the next throw', () => {
    const [a, b] = [dice(5), dice(5)]
    const own = a.apart()
    for (let i = 0; i < 9; i++) own()
    b.apart()
    expect(a()).toBe(b())
  })
  it('shuffle without losing anything', () => expect(dice(2).shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]))
})

it('measures shapes on the ground', () => {
  const square = [[0, 0], [4, 0], [4, 4], [0, 4]] as const
  expect([inside(square, 2, 2), inside(square, 5, 2)]).toEqual([true, false])
  expect(fromLine([[0, 0], [10, 0]], 5, 3)).toBeCloseTo(3)
  const hills = noise(4)
  for (let i = 0; i < 50; i++) expect(Math.abs(hills(i * 1.7, i * 0.9))).toBeLessThanOrEqual(1)
})

describe('a bag of shapes', () => {
  it('faces every wall of a box outwards', () => {
    const bag = new Bag()
    bag.box([-1, 1], [0, 2], [-1, 1], plain('#ffffff'), '')
    expect(bag.triangles).toBe(12)
    for (let i = 0; i < bag.kinds.length; i++) {
      const [x, y, z] = bag.positions.slice(i * 3, i * 3 + 3)
      const [u, v, w] = bag.normals.slice(i * 3, i * 3 + 3)
      expect(x * u + (y - 1) * v + z * w).toBeGreaterThan(0)
    }
  })
  it('turns and moves what is drawn within it, one thing inside another', () => {
    const bag = new Bag()
    bag.at(10, 1, 0, Math.PI / 2, () => bag.at(0, 0, 2, 0, () => bag.triangle([0, 0, 0], [1, 0, 0], [0, 1, 0], plain('#ffffff'))))
    const [x, y, z] = bag.positions
    expect([x, y, z]).toEqual([expect.closeTo(12), 1, expect.closeTo(0)])
  })
  it('leaves out what is too small to see, but never a light as soon as the thing round it', () => {
    const bag = new Bag(1)
    bag.box([0, 0.5], [0, 0.5], [0, 0.5], plain('#ffffff'))
    expect(bag.triangles).toBe(0)
    bag.box([0, 0.5], [0, 0.5], [0, 0.5], bulb())
    expect(bag.triangles).toBeGreaterThan(0)
  })
  it('keeps a lump’s shape its own business: leaving one out changes no other', () => {
    const last = (least: number) => { const [bag, r] = [new Bag(least), dice(1)]; bag.blob([5, 0, 0], [0.2, 0.2, 0.2], plain('#ffffff'), r, 0.3); bag.blob([0, 0, 0], [3, 3, 3], plain('#ffffff'), r, 0.3, 0); return bag.positions.slice(-12) }
    expect(last(1)).toEqual(last(0))
  })
})

describe('putting bags together', () => {
  const [a, b] = [new Bag(), new Bag()]
  a.box([0, 1], [0, 1], [0, 1], ink(K.brick, '#a9604f', 1, 2, 3, 4), '')
  b.at(20, 3, -40, 0.4, () => b.as('roof', () => b.triangle([0, 0, 0], [1, 0, 0], [0, 1, 0], plain('#336699'))))
  const made = weld([a, b])
  it('keeps every corner to a few thousandths of a metre in twenty-eight bytes', () => {
    expect(bytesOf(made)).toBe(made.position.length / 4 * 28 + made.index.byteLength)
    for (let i = 0; i < 3; i++) expect(made.position[24 * 4 + i] / FINE).toBeCloseTo(b.positions[i], 2)
    expect(made.ink[3]).toBe(K.brick)
    expect([...made.info.slice(0, 4)]).toEqual([256, 512, 768, 256])
  })
  it('says where each bag’s parts are, so that one building may be brought in alone', () => {
    expect(made.ranges).toHaveLength(2)
    const [start, count] = made.ranges[1].roof
    expect(count).toBe(3)
    expect([...made.index.slice(start, start + count)].every((i) => i >= 24)).toBe(true)
    expect(geometryOf(made).index!.count).toBe(a.triangles * 3 + 3)
  })
})

it('draws the town from above: how high it stands, where its lamps fall and how its ground is laid', () => {
  const shore = [[-20, -20], [20, -20], [20, 20], [-20, 20]] as const
  const plan = { shores: [{ line: shore, stone: [false, false, false, false] }], ground: () => 2, lawns: [], squares: [{ edge: [[-5, -5], [5, -5], [5, 5], [-5, 5]], from: 'town' }], streets: [] } as unknown as Plan
  const bag = new Bag()
  bag.shade(8, 14, -3, 3, 28)
  bag.glow(-12, 0, 4)
  const size = 136
  const at = (x: number, z: number) => (Math.floor(z + SPAN / 2) * size + Math.floor(x + SPAN / 2)) * 4
  const { data: heights } = drawHeights(size, plan, [bag])
  expect(heights[at(11, 0)]).toBe(128)
  expect(heights[at(0, 0)]).toBe(9)
  expect(heights[at(40, 0)]).toBe(0)
  expect(heights[at(-12, 0) + 1]).toBeGreaterThan(110)
  expect(heights[at(0, 0) + 1]).toBe(0)
  const paved = (built: boolean) => drawPaints(size, plan, [bag], () => built).data[at(0, 0) + 1]
  expect([paved(true), paved(false)]).toEqual([255, 0])
})

describe('a house', () => {
  const plainly = (more: object = {}) => ({ ...styleOf('market', 1).house(dice(1)), wide: 6, party: [false, false] as const, ...more })
  it('stands for every form of roof, with its top over its eaves', () => {
    for (const form of FORMS) {
      const bag = new Bag(0.3)
      const { eaves, top } = house(bag, plainly({ form, floors: 3 }), dice(4))
      expect(eaves, form).toBeGreaterThan(7)
      expect(top, form).toBeGreaterThan(eaves)
      expect(bag.indices.roof.length, form).toBeGreaterThan(0)
    }
  })
  it('has windows on every wall but the low ones it shares, so that no blank wall is ever seen', () => {
    const windows = (party: readonly [boolean, boolean], floors = 2) => { const bag = new Bag(0.3); house(bag, plainly({ party, floors, shop: null }), dice(4)); return new Set(bag.kinds.flatMap((_, i) => (bag.infos[i * 4 + 3] >= 16 ? [`${bag.normals[i * 3].toFixed(1)},${bag.normals[i * 3 + 2].toFixed(1)}`] : []))).size }
    expect(windows([false, false])).toBe(4)
    expect(windows([true, true])).toBe(2)
    expect(windows([true, true], 4), 'and high up on a shared one, which may stand clear').toBe(4)
  })
  it('gives a level roof something to look at', () => {
    const bag = new Bag(0.3)
    house(bag, plainly({ form: 'flat', floors: 3, chimneys: false }), dice(4))
    const bare = new Bag(0.3)
    bare.box([-3, 3], [0, 9], [-7, 0], plain('#ffffff'))
    expect(bag.indices.roof.length + bag.indices.things.length).toBeGreaterThan(30)
  })
  it('is dimmer when it is run down', () => {
    const lit = (dim: boolean) => { const bag = new Bag(1); house(bag, plainly({ dim }), dice(4)); return bag.infos.some((v, i) => i % 4 === 3 && v >= 128) }
    expect([lit(false), lit(true)]).toEqual([false, true])
  })
})

it('builds each kind of town in a manner of its own', () => {
  for (const character of CHARACTERS) {
    const looks = Array.from({ length: 12 }, (_, look) => styleOf(character, look))
    const walls = new Set(looks.flatMap((style) => Array.from({ length: 4 }, (_, i) => String(style.wall(dice(i)).rgb))))
    expect(walls.size, character).toBeGreaterThan(5)
    for (const style of looks) for (let i = 0; i < 20; i++) expect(style.house(dice(i)).floors).toBeLessThanOrEqual(4)
  }
})

it('grows every tree there is, as one lump from far off and several close to', () => {
  for (const kind of ['round', 'blossom', 'poplar', 'cypress', 'pine', 'umbrella', 'bush', 'fruit'] as Tree[]) {
    const count = (least: number) => { const bag = new Bag(least); tree(bag, 0, 0, 0, kind, 6, dice(1)); return bag.triangles }
    expect(count(0.8), kind).toBeGreaterThan(8)
    expect(count(0.2), kind).toBeGreaterThan(count(0.8))
  }
})

it('draws every landmark, one for a name it does not know, and every work that stands on a plot', () => {
  const site = { r: dice(1), style: styleOf('hill', 1), colour: '#C0503F', wide: 10, deep: 10, foot: 1 }
  for (const [name, draw] of [...Object.keys(LANDMARKS).map((name) => [name, landmark(name)] as const), ['constructor', landmark('constructor')] as const, ...Object.entries(ON_PLOT)]) {
    const bag = new Bag(0.3)
    draw(bag, site)
    expect(bag.triangles, name).toBeGreaterThan(100)
    expect(bag.positions.every(Number.isFinite), name).toBe(true)
  }
  expect(OPENING.sash).toBe(0)
})

it('knows a colour as three.js does, without needing three.js', () => {
  for (const hex of [...BLOOMS, ...COATS, '#000000', '#FFFFFF', '#0a0b0c']) {
    const { r, g, b } = new Color(hex)
    colour(hex).forEach((v, i) => expect(v, hex).toBeCloseTo([r, g, b][i], 6))
  }
})

describe('cutting a shape into triangles', () => {
  const area = (shape: readonly (readonly [number, number])[]) => shape.reduce((sum, [x, z], i) => { const [u, v] = shape[(i + 1) % shape.length]; return sum + x * v - u * z }, 0) / 2
  const shapes: Record<string, [number, number][]> = {
    square: [[0, 0], [4, 0], [4, 4], [0, 4]],
    'square with a corner on a side, and one twice': [[0, 0], [2, 0], [4, 0], [4, 4], [4, 4], [0, 4]],
    'bay cut out of it': [[0, 0], [4, 0], [4, 4], [3, 4], [2, 1], [1, 4], [0, 4]],
    stairs: [[0, 0], [4, 0], [4, 1], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3], [1, 4], [0, 4]],
    'two pieces that a line joins': [[0, 0], [1, 0], [1, 4], [0, 4], [0, 3], [0.5, 3], [0.5, 1], [0, 1]],
  }
  it.each(Object.entries(shapes))('covers a %s once, whichever way round it is given', (_, shape) => {
    for (const each of [shape, [...shape].reverse()]) {
      const parts = cutUp(each).map((corners) => area(corners.map((i) => each[i])))
      expect(parts.every((part) => part * area(each) > 0)).toBe(true)
      expect(parts.reduce((sum, part) => sum + part, 0)).toBeCloseTo(area(each), 6)
    }
  })
  it('makes nothing of a line', () => { expect(cutUp([[0, 0], [1, 0], [2, 0]])).toEqual([]) })
})
