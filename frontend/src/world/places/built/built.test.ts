import { expect, it, describe } from 'vitest'
import { DETAILS } from '../detail'
import { LARGEST, madeUp } from '../plain/fixtures'
import { makingOf } from '../plain/making'
import { TOLD } from '../plain/told'
import { made as starter } from '../starter/making'
import { madeReady } from './ground'
import { mapLike } from './homes'
import type { Country } from './kind'
import { madeIds } from './made'
import { builtIds } from './shown'
import { standIn } from './standIn'

const HOME = Object.keys(TOLD).find((id) => TOLD[id].home)!

it('has every place there is, so that none is drawn from its pack alone', () => {
  for (const ids of [builtIds, madeIds]) expect(ids).toEqual(Object.keys(TOLD).sort())
})

describe('a home built by hand', () => {
  it('shows no true house, street, hedge, water or tree, and lets none lift the camera', () => {
    const made = { ...starter, build: () => {} }
    for (const level of ['low', 'ultra'] as const) {
      const making = makingOf(HOME, LARGEST, {}, undefined, made)!
      expect(making.build(LARGEST, DETAILS[level]).parts.map(({ name }) => name)).toEqual(['ground'])
      expect(making.stood!.roofs.every((roof) => roof === -Infinity)).toBe(true)
      const strokes: string[] = []
      const pen = new Proxy({}, { get: (_, name: string) => () => { strokes.push(name); return { addColorStop() {} } }, set: () => true }) as never
      for (const square of [making.near, making.far]) makingOf(HOME, LARGEST, {}, undefined, { ...made, paint: undefined })!.plan!(pen, 64, square)
      expect(strokes).not.toContain('lineTo')
      expect(strokes).not.toContain('stroke')
    }
  })

  it('is told from one that gives its land away', () => {
    const fine: Country = { height: (x) => x * 0.05, colour: '#8a7a55', invented: { trees: [[20, 20, 6, 3]], water: [{ y: -1, rings: [[40, 40, 60, 40, 60, 60]] }] } }
    expect(mapLike(fine, ['const [WIDE, HIGH] = [12.25, 0.375]'])).toEqual([])
    expect(standIn(fine).water).toHaveLength(1)
    for (const more of [{ houses: [[0, 0, 1, 1, 1]] }, { streets: [[5, 0, 0, 1, 1]] }, { areas: { park: [] } }, { water: [] }, { sea: { y: 0, edge: [] } }] as unknown as Country[]) expect(mapLike({ ...fine, ...more }, []), Object.keys(more)[0]).toHaveLength(1)
    for (const text of ['const LAT = 1', '// its longitude', 'at: [12.3456, 1]', "// 12° 34' north"]) expect(mapLike(fine, [text]), text).toHaveLength(1)
  })
})

describe('the land of a place built by hand', () => {
  const made = { clears: [], build: () => {} }
  const site = madeUp({ houses: 12, corners: 4, trees: 0, streets: 0, sea: true })
  const names = (more: object, level: 'low' | 'medium' = 'medium') => makingOf('aqualot', site, {}, undefined, { ...made, ...more })!.build(site, DETAILS[level]).parts.map(({ name }) => name)
  it('is laid for it, but for the ground and the sea that it has itself', () => {
    for (const level of ['low', 'medium'] as const) {
      expect(names({}, level)).toEqual(expect.arrayContaining(['ground', 'sea']))
      for (const has of ['ground', 'sea'] as const) expect(names({ has: [has] }, level)).toEqual(names({}, level).filter((name) => name !== has))
    }
  })
  it('has snow on its sloping roofs where there is any, and none that lies flat on the tiles', () => {
    const town = { ...TOLD['alpine-winter'].town!, pitched: 1 }
    const [bare, white] = [town, { ...town, snow: 0.6 }].map((each) => makingOf('aqualot', site, {}, undefined, { ...made, look: { town: each } })!.build(site, DETAILS.medium))
    const tiles = (model: typeof bare) => model.parts.filter(({ name }) => name.startsWith('town tiles'))
    expect(tiles(bare).length).toBeGreaterThan(0)
    expect(tiles(white).map(({ name, finish }) => [name, finish])).toEqual(tiles(bare).map(({ name }) => [name, 'snow']))
    tiles(white).forEach(({ shape, ball }, i) => {
      const [above, under] = [white.shapes[shape], bare.shapes[tiles(bare)[i].shape]].map(({ attributes }) => attributes.position.array)
      expect(above.length).toBeGreaterThan(under.length)
      under.forEach((value, n) => expect(above[n]).toBeCloseTo(value + (n % 3 === 1 ? 0.6 : 0), 3))
      expect(ball[3]).toBeGreaterThan(0)
    })
  })
})

describe('the ground of a place built by hand', () => {
  const site = madeUp({ houses: 60, corners: 4, trees: 200, streets: 60 })
  const clears = [{ at: [0, 0], within: 90 }] as const
  it('leaves out what stands where it builds, and keeps the rest as it was', () => {
    const left = madeReady({ ...site, yards: [[0, 0, 0, 1, 0, 1, 1], [59, 0, 0, 1, 0, 1, 1]] }, { clears })
    expect(left.buildings.length).toBeGreaterThan(0)
    expect(left.buildings.length).toBeLessThan(site.buildings.length)
    expect(left.kinds).toEqual(left.buildings.map((each) => site.kinds![site.buildings.indexOf(each)]))
    expect(left.yards).toEqual([[left.buildings.length - 1, 0, 0, 1, 0, 1, 1]])
    for (const [, , ...line] of left.lines) for (let i = 0; i < line.length; i += 2) expect(Math.hypot(line[i], line[i + 1])).toBeGreaterThan(88)
  })
  it('leaves out only what it is told to', () => {
    const left = madeReady(site, { clears: [{ ...clears[0], of: ['trees'] }] })
    expect(left.buildings).toEqual(site.buildings)
    expect(left.lines).toEqual(site.lines)
    expect(left.trees.length).toBeLessThan(site.trees.length)
  })
  it('lets a place shape it, on a grid as fine as it asks for', async () => {
    const left = madeReady(site, { clears: [], ground: (u, v) => (Math.hypot(u, v) < 30 ? 5 : 0), finer: { step: 2, reach: 40 } })
    expect(left.cx.length).toBeGreaterThan(site.cx.length)
    const { groundOf, readSurvey } = await import('../kit/land/survey')
    const ground = groundOf(readSurvey(left))
    expect([ground(0, 0), ground(20, 0), ground(60, 0)]).toEqual([5, 5, 0])
  })
})
