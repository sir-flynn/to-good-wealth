import { expect, it } from 'vitest'
import { slope, testSite } from '../../fixtures'
import { chance } from '../random'
import { trianglesIn } from '../shape'
import { layGround } from './ground'
import { parkCars } from './parked'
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
