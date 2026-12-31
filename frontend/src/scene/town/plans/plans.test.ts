import { describe, expect, it } from 'vitest'
import { CHARACTERS, PLANS } from '../describe'
import { inside, type Spot } from '../kit/sums'
import { ON_LINE, ON_PLOT } from '../works'
import { RANKS } from '../weights'
import { readPlan, type PlanFile } from './file'
import { DEALT, planFor, planName, planNamed, plansOf } from './index'
import type { Lot, Plan } from './plan'

const files = import.meta.glob<PlanFile>('./*-*.json', { eager: true, import: 'default' })
const plans = Object.entries(files).map(([path, file]) => [path.slice(2, -5), readPlan(file)] as const)

/** The corners of a lot in the town's metres, front left first. */
const corners = ({ at: [x, z], turn, wide, deep }: Pick<Lot, 'at' | 'turn' | 'wide' | 'deep'>): Spot[] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return [[-wide / 2, 0], [wide / 2, 0], [wide / 2, -deep], [-wide / 2, -deep]].map(([u, v]) => [x + u * c + v * s, z + v * c - u * s])
}
const area = (shape: readonly Spot[]) => Math.abs(shape.reduce((sum, [x, z], i) => { const [u, v] = shape[(i + 1) % shape.length]; return sum + x * v - u * z }, 0)) / 2
/** Whether two oblongs cross, by the lines that part them. `slack` metres may be shared. */
const crossing = (a: readonly Spot[], b: readonly Spot[], slack: number) => [a, b].every((shape) => [0, 1].every((i) => {
  const [[ax, az], [bx, bz]] = [shape[i], shape[i + 1]]
  const long = Math.hypot(bx - ax, bz - az)
  const reach = (other: readonly Spot[]) => other.map(([x, z]) => (x * (bx - ax) + z * (bz - az)) / long)
  const [p, q] = [reach(a), reach(b)]
  return Math.min(Math.max(...p), Math.max(...q)) - Math.max(Math.min(...p), Math.min(...q)) > slack
}))
const works = (plan: Plan) => Object.entries(plan.works).filter(([name]) => Object.hasOwn(ON_PLOT, name)).map(([, work]) => ({ ...work, at: work.line[0] }))
const lots = (plan: Plan) => [...plan.blocks, ...plan.folk.map(({ lot }) => lot), plan.home, plan.office, plan.landmark, ...plan.old, ...works(plan)]

it('has two plans for each of the six kinds of town', () => {
  for (const character of CHARACTERS) expect(plansOf(character)).toEqual([`${character}-1`, `${character}-2`])
})

it('finds a plan for each number a town may have, and the same one every time', async () => {
  for (const character of CHARACTERS) for (let plan = 0; plan < 16; plan++) expect((await planFor({ character, plan }, DEALT)).character).toBe(character)
  expect(await planFor({ character: 'hill', plan: 3 }, DEALT)).toBe(await planNamed('hill-2'))
})

it('leaves every town of a running game on its plan when plans are added', () => {
  for (const character of CHARACTERS) {
    const now = plansOf(character)
    const files = (count: number) => Array.from({ length: count }, (_, i) => `./${character}-${i + 1}.json`)
    for (const later of [3, 5, 12]) {
      const then = plansOf(character, files(later).reverse())
      expect(then.slice(0, now.length), 'a new plan has the next number').toEqual(now)
      for (let plan = 0; plan < PLANS; plan++) {
        expect(planName({ character, plan }, DEALT, then)).toBe(planName({ character, plan }, DEALT, now))
        expect(planName({ character, plan }, undefined, then), 'a game that kept no number').toBe(`${character}-${(plan % 2) + 1}`)
      }
      expect(new Set(Array.from({ length: PLANS }, (_, plan) => planName({ character, plan }, later, then))).size, 'a new game has them all').toBe(later)
    }
  }
})

it('takes what is not a number of plans for a game that kept none', async () => {
  for (const kept of [0, null, undefined, NaN, -2, 1.5, Infinity]) expect(planName({ character: 'hill', plan: 3 }, kept), String(kept)).toBe('hill-2')
  expect((await planFor({ character: 'hill', plan: 3 }, 0)).character).toBe('hill')
})

it('says so when the game deals from more plans than this page has, and shows no other town instead', async () => {
  const more = plansOf('hill').length + 1
  expect(() => planName({ character: 'hill', plan: 0 }, more)).toThrow(`from ${more} plans`)
  await expect(planFor({ character: 'hill', plan: 0 }, more)).rejects.toThrow('this page has')
})

it('deals from plans that every kind of town has', () => {
  for (const character of CHARACTERS) expect(plansOf(character).length).toBeGreaterThanOrEqual(DEALT)
})

describe.each(plans)('%s', (name, plan) => {
  it('has twelve blocks, a home, a landmark, two or three old houses, a quay and a flag', () => {
    expect(name).toBe(`${plan.character}-${name.split('-')[1]}`)
    expect(plan.blocks).toHaveLength(12)
    expect(plan.old.length).toBeGreaterThanOrEqual(2)
    // a fishing town has a beach, and every other a built quay
    expect(plan.shores.some(({ stone }) => stone.includes(true))).toBe(plan.character !== 'fishing')
    expect(plan.lamps.length).toBeGreaterThan(12)
    expect(plan.trees.length).toBeGreaterThan(40)
  })
  it('keeps to its island, ten units by seven and a bit', () => {
    for (const { line } of plan.shores) for (const [x, z] of line) {
      expect(Math.abs(x)).toBeLessThan(61)
      expect(Math.abs(z)).toBeLessThan(46)
      expect(Math.hypot(x / 62, z / 47)).toBeLessThan(1.2)
    }
  })
  it('stands every plot on dry land', () => {
    for (const lot of lots(plan)) for (const [x, z] of corners(lot)) expect(plan.shores.some(({ line }) => [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([u, v]) => inside(line, x + u, z + v))), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true)
  })
  it('puts no plot over another', () => {
    const all = lots(plan).map(corners)
    all.forEach((a, i) => all.slice(i + 1).forEach((b, j) => expect(crossing(a, b, 0.6), `${i} and ${i + 1 + j}`).toBe(false)))
  })
  it('leaves nearly half of the island open', () => {
    const land = plan.shores.reduce((sum, { line }) => sum + area(line), 0)
    expect(lots(plan).reduce((sum, { wide, deep }) => sum + wide * deep, 0) / land).toBeLessThan(0.55)
  })
  it('has room for every public work its kind of town may build, and a drawing of each', () => {
    for (const work of Object.keys(plan.works)) expect(Object.hasOwn(ON_PLOT, work) || Object.hasOwn(ON_LINE, work), work).toBe(true)
  })
  it('gives the ground a height everywhere, over the water ashore', () => {
    for (const { at: [x, z] } of [...plan.lamps, ...plan.trees]) expect(plan.ground(x, z)).toBeGreaterThan(0.3)
    expect(Number.isFinite(plan.ground(500, -500))).toBe(true)
  })
  it('has a ferry at a landing stage of its own, once it is a metropolis', () => {
    const [ferry] = plan.boats.filter(({ kind }) => kind === 'ferry')
    expect(ferry.from).toBe('metropolis')
    const stage = plan.piers.find(({ from }) => from === 'metropolis')!
    expect(Math.hypot(ferry.at[0] - stage.b[0], ferry.at[1] - stage.b[1])).toBeLessThan(3)
    expect(plan.shores.some(({ line }) => inside(line, ...stage.a)), 'the stage starts ashore').toBe(true)
  })
  it('keeps its boats afloat', () => {
    for (const { at: [x, z] } of plan.boats) expect(plan.shores.some(({ line }) => inside(line, x, z))).toBe(false)
  })
  it('adds to itself as the town grows, and says when', () => {
    for (const { from } of [...plan.streets, ...plan.lamps, ...plan.boats, ...plan.folk]) expect(RANKS).toContain(from)
  })
})
