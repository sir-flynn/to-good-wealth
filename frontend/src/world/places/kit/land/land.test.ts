import { describe, expect, it } from 'vitest'
import { slope, testSite } from '../../fixtures'
import { Kit } from '../building/Kit'
import { chance } from '../random'
import { trianglesIn } from '../shape'
import { layGround } from './ground'
import { parkCars } from './parked'
import { paintPlan, type Pen } from './plan'
import { alongLine } from './rows'
import { coarser, groundOf, readSurvey } from './survey'
import { plantTrees, type Wood } from './trees'
import { wholeNumbers } from './survey'
import { layWater } from './water'

const survey = readSurvey(testSite)
const ground = groundOf(survey)
const wood = (more: Partial<Wood> = {}): Wood => ({ random: chance(11), middle: [30, 90], share: 1, close: () => false, bare: () => false, bank: () => null, ...more })
const count = (groves: ReturnType<typeof plantTrees>) => groves.reduce((sum, { stands }) => sum + stands.length, 0)

it('reads the ground where it is drawn, and holds on to its edge', () => {
  expect(ground(12, 34)).toBeCloseTo(slope(12, 34), 1)
  expect(ground(-9999, 0)).toBeCloseTo(0, 1)
  expect(trianglesIn(layGround(survey))).toBe(40 * 40 * 2)
})

it('turns down a survey whose heights do not fit its grid', () => {
  expect(() => readSurvey({ ...testSite, cx: [0, 1] })).toThrow('do not fit')
})

it('leaves out lines of the grid far from the middle alone, for the smallest screens', () => {
  const light = coarser(survey, 260, 2)
  expect(light.cx.filter((x) => Math.abs(x) < 260)).toEqual(survey.cx.filter((x) => Math.abs(x) < 260))
  expect(light.cx.length).toBeLessThan(survey.cx.length)
  expect([light.cx[0], light.cx.at(-1)]).toEqual([survey.cx[0], survey.cx.at(-1)])
  expect(groundOf(light)(700, 700)).toBeCloseTo(slope(700, 700), 0)
})

it('plants every crown the survey found, on the ground, finer the nearer they are', () => {
  const groves = plantTrees(wholeNumbers(testSite.trees), ground, wood())
  expect(count(groves)).toBe(72)
  const rings = (ring: number) => groves.filter((grove) => grove.ring === ring).reduce((sum, { stands }) => sum + stands.length, 0)
  expect([rings(2), rings(1), rings(0)]).toEqual([24, 24, 24])
  for (const { stands } of groves) for (const { at: [x, y, z] } of stands) expect(y).toBeLessThanOrEqual(ground(x, z))
})

it('takes one tall spike far off by itself for a post', () => {
  const spike = (x: number) => [x * 10, 900, 0, 14 * 20, 4 * 50, 0]
  const planted = (...list: number[][]) => count(plantTrees(Int16Array.from(list.flat()), ground, wood()))
  expect([planted(spike(500)), planted(spike(500), spike(510)), planted(spike(100))]).toEqual([0, 2, 1])
})

it('plants nothing where something was made by hand, and a bank of shrubs where there is one', () => {
  expect(count(plantTrees(wholeNumbers(testSite.trees), ground, wood({ bare: ({ x }) => x > 30 })))).toBeLessThan(50)
  const [grove, ...others] = plantTrees(wholeNumbers(testSite.trees), ground, wood({ bank: (tree) => [tree, tree] }))
  expect([grove.kind, grove.stands.length, others.length]).toEqual(['laurel', 144, 0])
})

it('plants the same wood every time', () => {
  const [once, again] = [0, 1].map(() => plantTrees(wholeNumbers(testSite.trees), ground, wood()))
  expect(again).toEqual(once)
})

it('parks cars within the lines and off the road', () => {
  const cars = parkCars(testSite, ground, chance(31))
  expect(cars.length).toBeGreaterThan(10)
  for (const { at: [x, , z] } of cars) expect(x > -300 && x < -240 && z > -200 && z < -150).toBe(true)
})

it('lays water level, with its island cut out', () => {
  const { attributes: { position, normal } } = layWater(testSite.water[0])
  for (let i = 0; i < position.array.length; i += 3) expect(position.array[i + 1]).toBeCloseTo(-8.95)
  expect(normal.array[1]).toBeCloseTo(1)
  expect(Math.min(...position.array.filter((_, i) => i % 3 === 2))).toBe(400)
})

describe('a hedge along a line', () => {
  /** Every upright corner of it, by the spot where it stands and the way it is lit. */
  const lit = (line: number[], finish = 'hedge') => {
    const k = new Kit(chance(1))
    alongLine(k, finish, line, () => 0, { high: 2, thick: 1 })
    const { shape: { attributes: { position, normal, metres } } } = k.raise()[0]
    return Array.from({ length: position.array.length / 3 }, (_, i) => ({ at: [...position.array.slice(i * 3, i * 3 + 3)].map((value) => value.toFixed(3)).join(), n: [...normal.array.slice(i * 3, i * 3 + 3)], up: metres.array[i * 2 + 1] })).filter(({ n }) => Math.abs(n[1]) < 0.5)
  }
  const ways = (corners: ReturnType<typeof lit>) => {
    const at = new Map<string, Set<string>>()
    for (const { at: spot, n } of corners) at.set(spot, (at.get(spot) ?? new Set()).add(n.map((value) => (value + 0).toFixed(2).replace('-0.00', '0.00')).join()))
    return [...at.values()].map((each) => each.size)
  }
  const circle = Array.from({ length: 25 }, (_, i) => [Math.sin(i / 12 * Math.PI) * 9, Math.cos(i / 12 * Math.PI) * 9]).flat()

  it('is lit as one curve where it bends, all the way round a ring', () => {
    const corners = lit(circle)
    expect(corners).toHaveLength(24 * 2 * 6) // and no ends
    expect(Math.max(...ways(corners))).toBe(1)
    for (const { at, n } of corners) {
      const [x, , z] = at.split(',').map(Number)
      expect(Math.abs((x * n[0] + z * n[2]) / Math.hypot(x, z))).toBeCloseTo(1, 2) // straight out from the middle, or in
    }
  })

  it('has sharp corners where the line turns sharply', () => {
    expect(Math.max(...ways(lit([0, 0, 10, 0, 10, 10])))).toBe(2)
  })

  it('draws a railing from its foot to its top, however high the land lies', () => {
    const ups = lit([0, 0, 10, 0], 'railing').map(({ up }) => up)
    expect(Math.max(...ups.slice(0, 12))).toBe(1)
  })
})

it('leaves a clearing in a wood open, and cuts it out of that wood alone', () => {
  const paths: number[][][] = []
  const filled: [number, unknown][] = []
  const pen = new Proxy({}, {
    get: (_, name) => (...given: number[]) => {
      if (name === 'beginPath') paths.push([])
      if (name === 'moveTo') paths.at(-1)!.push([])
      if (name === 'moveTo' || name === 'lineTo') paths.at(-1)!.at(-1)!.push(...given)
      if (name === 'fill') filled.push([paths.length - 1, given[0]])
    },
    set: () => true,
  }) as unknown as Pen
  const [first, second, clearing] = [[0, 0, 90, 0, 90, 90], [200, 0, 290, 0, 290, 90], [230, 10, 250, 10, 250, 30]]
  paintPlan(pen, 64, { x: 0, z: 0, span: 300 }, { areas: { wood: [first, second] }, holes: { wood: [[1, ...clearing]] }, lines: [] })
  expect(filled.map(([path, rule]) => [paths[path], rule])).toEqual([[[first], 'evenodd'], [[second, clearing], 'evenodd']])
})
