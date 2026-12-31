import { describe, expect, it } from 'vitest'
import world from '../../../../world/sites.json'
import dreams from '../../../../../backend/internal/game/content/dreams.json'
import { DETAILS, type DetailName } from '../detail'
import { groundOf, readSurvey } from '../kit/land/survey'
import { type Model, trianglesOf } from '../kit/parts'
import { makingOf } from './making'
import { aboutOf, introduce } from './about'
import { madeUp } from './fixtures'
import { inside, levelled } from './level'
import { Mass } from './Mass'
import { AFLOAT, type OursKind, TOLD } from './told'

/** As much as the largest packs have: 27,000 corners of houses in Mayfair, and the trees of the rainforest. And as little as the smallest. */
const LARGEST = madeUp({ houses: 3500, corners: 8, trees: 480, streets: 6740 })
const FOREST = madeUp({ houses: 10, corners: 6, trees: 3650, streets: 30 })
const SMALLEST = madeUp({ houses: 0, corners: 4, trees: 0, streets: 0 })
const names = Object.keys(DETAILS) as DetailName[]
const MB = 1e6

/** What a place may ask of the graphics card at each level: its triangles in all, and the megabytes of its shapes. */
const MOST: Record<DetailName, [triangles: number, megabytes: number]> = {
  low: [120_000, 10], phone: [200_000, 10], medium: [500_000, 22], high: [824_000, 22], ultra: [824_000, 22],
}
const bytesOf = ({ shapes, parts }: Model) => Object.values(shapes).reduce((sum, { attributes, index }) => sum + Object.values(attributes).reduce((all, { array }) => all + array.byteLength, index?.byteLength ?? 0), 0)
  + parts.reduce((sum, { crowd }) => sum + (crowd ? crowd.matrices.byteLength + (crowd.colours?.byteLength ?? 0) : 0), 0)
const build = (id: string, site: typeof LARGEST, level: DetailName = 'medium', look = { look: 200, width: 60 }) => makingOf(id, site, look)!.build(site, DETAILS[level])
const named = (model: Model, starts: string) => model.parts.filter(({ name }) => name.startsWith(starts))

describe('what it asks of the card', () => {
  it.each(names)('stays within its share at %s, for the largest pack and the smallest', (level) => {
    const [triangles, megabytes] = MOST[level]
    for (const [id, site] of [['young-founders', LARGEST], ['ancient-forest', FOREST], ['invisible-house', SMALLEST]] as const) {
      const model = build(id, site, level)
      expect(trianglesOf(model), id).toBeLessThan(triangles)
      expect(bytesOf(model) / MB, id).toBeLessThan(megabytes)
    }
  })

  it('draws the lamps, the lit windows and the glow at every level alike', () => {
    const site = madeUp({ houses: 60, corners: 6, trees: 120, streets: 40 })
    const counted = (level: DetailName) => {
      const { shapes, parts } = build('young-founders', site, level)
      return ['own window', 'lamp glow', 'lamp light'].map((part) => trianglesOf({ shapes, parts: parts.filter(({ name }) => name.startsWith(part)) }))
    }
    for (const level of names) expect(counted(level), level).toEqual(counted('ultra'))
  })
})

describe('every place', () => {
  const site = madeUp({ houses: 60, corners: 6, trees: 120, streets: 40, sea: true })
  it.each(Object.keys(TOLD))('is built with nothing amiss, and seen from above the ground: %s', (id) => {
    const making = makingOf(id, site, { look: 250, width: 60 })!
    const model = making.build(site, DETAILS.medium)
    for (const { attributes } of Object.values(model.shapes)) for (const { array } of Object.values(attributes)) expect(array.every(Number.isFinite)).toBe(true)
    expect(named(model, 'own').length).toBeGreaterThan(0)
    const { stood } = making
    const about = aboutOf(id, stood!)
    expect(about.door.eye.y).toBeGreaterThan(about.groundOf(site)(about.door.eye.x, about.door.eye.z) + 1)
    // the camera looks the way it was told to, with south counted from the bottom of the map
    const [x, , z] = about.door.at.clone().sub(about.door.eye).toArray()
    expect((Math.atan2(x, -z) * 180 / Math.PI + 360) % 360).toBeCloseTo(250, 0)
  })

  it('is called what the board calls it', () => {
    const board = new Map(dreams.map(({ id, name }) => [id, name]))
    for (const [id, { name }] of Object.entries(TOLD)) if (board.has(id)) expect(name).toBe(board.get(id))
  })

  it('says that the ground of a private home and its picture from the air are real, and the house is not', () => {
    for (const id of Object.keys(TOLD).filter((each) => TOLD[each].home)) expect(introduce(id)!.told).toMatch(/invented house.*the land and its picture from the air are real/)
  })

  it('says how true it is', () => {
    for (const id of Object.keys(TOLD)) expect(introduce(id)!.told).toMatch(TOLD[id].home ? /invented/ : /Not connected with or approved by this place\.$/)
    expect(introduce('toString')).toBeUndefined()
  })
})

describe('where somebody lives', () => {
  const homes = Object.keys(TOLD).filter((id) => TOLD[id].home)
  it('is marked so here and for the baker alike', () => expect(homes.toSorted()).toEqual(world.sites.filter((site) => 'home' in site && site.home).map(({ id }) => id).toSorted()))
  it.each(homes)('shows the ground and one house of ours, whatever is in the pack: %s', (id) => {
    const model = build(id, LARGEST)
    expect(model.parts.map(({ name }) => name.split(' ')[0]).filter((name) => !['ground', 'own', 'lamp', 'lantern'].includes(name))).toEqual([])
    for (const { ball: [x, , z, radius] } of model.parts.filter(({ frame }) => frame === 'building')) expect(Math.hypot(x, z) + radius).toBeLessThan(60)
  })
  it.each(homes)('paints no street and no outline there: %s', (id) => {
    const strokes: string[] = []
    const pen = new Proxy({}, { get: (_, name: string) => (...given: unknown[]) => { strokes.push(name); return name === 'createRadialGradient' ? { addColorStop() {} } : given[0] }, set: () => true }) as never
    const making = makingOf(id, LARGEST)!
    for (const square of [making.near, making.far]) making.plan!(pen, 64, square)
    expect(strokes).not.toContain('lineTo')
    expect(strokes).not.toContain('stroke')
  })
})

describe('the ground', () => {
  it('is made level with the place, with the sea under it and the shore where the map has it', () => {
    const site = levelled(madeUp({ houses: 0, corners: 4, trees: 0, streets: 0, sea: true }))
    const ground = groundOf(readSurvey(site))
    expect(ground(0, 0)).toBeCloseTo(0, 0)
    expect(ground(-300, 0)).toBeGreaterThan(site.sea!)
  })

  it('lifts an island that the survey has under the sea', () => {
    const flat = madeUp({ houses: 0, corners: 4, trees: 0, streets: 0 })
    const h = btoa(String.fromCharCode(...new Uint8Array(new Int16Array(127 * 127).fill(-40).buffer)))
    const island = [-150, -150, 150, -150, 150, 150, -150, 150, -150, -150]
    const site = levelled({ ...flat, h, sea: 0, coast: [island] })
    const ground = groundOf(readSurvey(site))
    expect(ground(0, 0) - site.sea!).toBeGreaterThan(1)
    expect(ground(400, 0)).toBeLessThan(site.sea!)
  })

  it('knows what is inside an outline', () => {
    expect(inside([0, 0, 10, 0, 10, 10, 0, 10], 5, 5)).toBe(true)
    expect(inside([0, 0, 10, 0, 10, 10, 0, 10], 15, 5)).toBe(false)
  })
})

it('floats what lies on the water', () => {
  const site = madeUp({ houses: 0, corners: 4, trees: 0, streets: 0, sea: true })
  for (const id of Object.keys(TOLD).filter((id) => AFLOAT.includes(TOLD[id].ours as OursKind))) {
    const model = build(id, site)
    const low = Math.min(...named(model, 'own').map(({ shape }) => model.shapes[shape].attributes.position.array.reduce((least, value, i) => (i % 3 === 1 ? Math.min(least, value) : least), 0)))
    expect(low, id).toBeGreaterThan(-3)
  }
})

it('leaves a courtyard open to the sky', () => {
  const mass = new Mass()
  mass.cap([[0, 0], [10, 0], [10, 10], [0, 10]], 5, '#ffffff', [[[3, 3], [3, 7], [7, 7], [7, 3]]])
  const { attributes: { position: { array } }, index } = mass.shape()!
  let area = 0
  for (let i = 0; i < index!.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index![i + k] * 3)
    area += Math.abs((array[b] - array[a]) * (array[c + 2] - array[a + 2]) - (array[b + 2] - array[a + 2]) * (array[c] - array[a])) / 2
  }
  expect(area).toBeCloseTo(84)
})
