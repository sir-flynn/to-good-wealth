import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import world from '../../../../world/sites.json'
import dreams from '../../../../../backend/internal/game/content/dreams.json'
import { DETAILS, type DetailName } from '../detail'
import { plotPath } from '../../journey/path'
import { HOMES_INVENTED } from '../../../scene/world/words'
import { madeOf } from '../built/made'
import { groundOf, readSurvey } from '../kit/land/survey'
import { Collector, type Model, trianglesOf } from '../kit/parts'
import { makingOf } from './making'
import { aboutOf, introduce } from './about'
import { bytesOf, LARGEST, madeUp, MOST } from './fixtures'
import { base64, inside, levelled } from './level'
import { Mass } from './Mass'
import { AFLOAT, type OursKind, TOLD } from './told'
import { buildTown } from './town'
import { standing } from './view'

/** The trees of the rainforest. And as little as the smallest. */
const FOREST = madeUp({ houses: 10, corners: 6, trees: 3650, streets: 30 })
const SMALLEST = madeUp({ houses: 0, corners: 4, trees: 0, streets: 0 })
const names = Object.keys(DETAILS) as DetailName[]
const MB = 1e6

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

  it.each(['low', 'phone', 'high'] as const)('leaves out of a map with too much round about what is least missed at %s, and nothing that is near', { timeout: 60_000 }, (level) => {
    const size = level === 'low' ? 4500 : 9000
    const town = madeUp({ houses: size, corners: 24, trees: size, streets: 400 })
    const making = makingOf('young-founders', town, { look: 200, width: 60 })!
    const model = making.build(town, DETAILS[level])
    const [least, most] = [MOST[level][0] * 0.94, MOST[level][0]]
    expect(trianglesOf(model)).toBeLessThan(most)
    expect(trianglesOf(model)).toBeGreaterThan(least) // and no more than it must
    const alone = (within: number) => makingOf('young-founders', { ...town, buildings: town.buildings.filter(([, , , , , x, z]) => Math.hypot(x, z) < within), kinds: town.kinds!.filter((_, i) => Math.hypot(town.buildings[i][5], town.buildings[i][6]) < within) }, { look: 200, width: 60 })!.build(town, DETAILS[level])
    for (const part of ['town walls near', 'town tiles near', 'town roofs near']) expect(trianglesOf({ ...model, parts: named(model, part) }), part).toBe(trianglesOf({ ...model, ...(({ shapes, parts }) => ({ shapes, parts: parts.filter(({ name }) => name === part) }))(alone(300)) }))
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

  it('says that the house of a private home is invented, and of the land and its picture from the air what is real', () => {
    for (const id of Object.keys(TOLD).filter((each) => TOLD[each].home)) expect(introduce(id)!.told).toMatch(/invented house.*the land and its picture from the air (are )?real/)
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

describe('what is said of a private home', () => {
  /** What somebody would call the things that a home lays farther off than any garden or wood of its own, by what its parts are called. Light in the sky is none. */
  const CALLED = { city: /^own (city|plain|cars|towers)/, mountains: /^own ranges/, sea: /^own sea/ }
  const [MILE, FAR] = [1609, 3100]
  it.each(Object.keys(TOLD).filter((id) => TOLD[id].home))('is true of %s', { timeout: 30_000 }, async (id) => {
    const made = (await madeOf(id))!
    const { told } = introduce(id)!
    // how far its own ground reaches, and whether the words say so
    let reach = 0
    if (made.ground) for (let away = 10; away < 12_000; away += 10) for (let turn = 0; turn < 24; turn++) {
      const [u, v] = [Math.cos(turn * 0.2618) * away, Math.sin(turn * 0.2618) * away]
      if (Math.abs(made.ground(u, v, 77, () => 77) - 77) > 0.5) reach = away
    }
    const from = /from about (\w+) miles off/.exec(told)?.[1]
    if (reach < 200) expect(told).toMatch(/: the land and its picture from the air are real/)
    else expect({ two: 2 * MILE }[from ?? ''], `its own ground reaches ${reach} m`).toBeGreaterThan(reach)
    const model = makingOf(id, SMALLEST, { width: 60 }, undefined, made)!.build(SMALLEST, DETAILS.medium)
    const far = model.parts.filter(({ name }) => name.startsWith('own ') && name !== 'own sun').filter(({ shape, crowd }) => {
      const { array, size } = crowd ? { array: crowd.matrices, size: 16 } : model.shapes[shape].attributes.position
      const first = crowd ? 12 : 0
      for (let i = first; i < array.length; i += size) if (Math.hypot(array[i], array[i + 2]) > FAR) return true
      return false
    }).map(({ name }) => name)
    for (const name of far) expect(Object.values(CALLED).some((called) => called.test(name)), name).toBe(true)
    const said = /and so are (.*) in the distance/.exec(told)?.[1] ?? ''
    for (const [word, called] of Object.entries(CALLED)) {
      const there = far.some((name) => called.test(name))
      expect(said.includes(word), word).toBe(there)
      if (there) expect(HOMES_INVENTED).toMatch(new RegExp(`${word}.* in the distance at .*${TOLD[id].name.replace(/^\d+ /, '')}`))
    }
    expect(HOMES_INVENTED.includes(`At ${TOLD[id].name} the land is made up too`)).toBe(reach >= 200)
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

describe('the last of the way in', () => {
  const flat = madeUp({ houses: 0, corners: 4, trees: 0, streets: 0 })
  /** The same place with the ground as high as `up` says, in metres. Who arrives looks north, and so comes in from the south, which is down the map. */
  const shaped = (up: (x: number, z: number) => number) => ({ ...flat, h: base64(Int16Array.from(flat.cz.flatMap((z) => flat.cx.map((x) => Math.round(Math.max(-1600, Math.min(1600, up(x, z))) * flat.per!))))) })
  const arrive = (site: typeof flat) => standing(site, TOLD['vegas-modest'], { look: 0, width: 60 })
  /** The least height of the camera over the ground on the way that it really takes, from a few miles up to where it comes to rest. */
  function least({ stood, ground }: ReturnType<typeof arrive>) {
    const [position, at] = [new Vector3(...stood.eye), new Vector3(...stood.at)]
    const camera = new PerspectiveCamera(stood.fov, 1.6)
    camera.position.copy(position)
    camera.lookAt(at)
    const seat = { position: new Vector3(-8, 8, 20), quaternion: new Quaternion(), fov: 35, shift: [0, 0] as const }
    const path = plotPath({ centre: new Vector3(0, 0.806, 1.12), radius: 0.65, site: new Quaternion() }, seat, { position, quaternion: camera.quaternion, fov: stood.fov, shift: [0, 0], at }, 1.6)
    let low = Infinity
    for (let share = 0; share <= 1; share += 0.0005) {
      const { eye, left } = path.at(share)
      if (left < 5000) low = Math.min(low, eye.y + at.y - ground(eye.x, eye.z))
    }
    return low
  }
  const steepness = ({ stood: { eye, at } }: ReturnType<typeof arrive>) => Math.atan2(eye[1] - at[1], eye[2]) * 180 / Math.PI

  /** The same from whichever side they come. */
  const steepest = ({ stood: { eye, at } }: ReturnType<typeof arrive>) => Math.atan2(eye[1] - at[1], Math.hypot(eye[0] - at[0], eye[2] - at[2])) * 180 / Math.PI

  it('leads over a steep hill behind whoever arrives, and not through it', () => {
    const open = arrive(shaped(() => 0))
    const hill = arrive(shaped((_, z) => Math.min(160, Math.max(0, z - 60) * 0.6)))
    expect([open.clear, hill.clear]).toEqual([true, true])
    expect(steepness(open)).toBeLessThan(12)
    expect(steepness(hill)).toBeGreaterThan(steepness(open) + 3)
    expect(Math.min(least(open), least(hill))).toBeGreaterThan(1)
  })

  it('says so where no way in is clear of the hill, and then stands at the lowest spot that sees the place', () => {
    const shut = arrive(shaped((_, z) => Math.max(0, z - 90) * 4))
    expect(shut.clear).toBe(false)
    expect(steepness(shut)).toBeCloseTo(steepness(arrive(shaped(() => 0))), 5)
  })

  it('minds the hill behind whoever arrives, whichever way that is, and none on another side', () => {
    const east = shaped((x) => Math.min(160, Math.max(0, x - 60) * 0.6))
    const from = (look: number) => standing(east, TOLD['vegas-modest'], { look, width: 60 })
    expect(steepest(from(270))).toBeGreaterThan(steepest(from(0)) + 3) // who looks west comes in from the east
    for (const look of [0, 90, 180]) expect(steepest(from(look)), `${look}`).toBeCloseTo(steepest(from(0)), 5)
    const cliff = shaped((x) => Math.max(0, x - 90) * 4)
    expect([0, 90, 270].map((look) => standing(cliff, TOLD['vegas-modest'], { look, width: 60 }).clear)).toEqual([true, true, false]) // from the north the way in leans over the cliff
  })

  it('is kept free of trees, for a good way behind where it ends', () => {
    const spots = Array.from({ length: 21 }, (_, i) => (i - 10) * 6).flatMap((x) => Array.from({ length: 40 }, (_, j) => [x, 6 + j * 6]))
    const site = { ...flat, trees: base64(Int16Array.from(spots.flatMap(([x, z]) => [x * 10, z * 10, 0, 300, 120, 50]))) }
    const look = { look: 0, width: 60 }
    const eye = makingOf('race-crew', site, look)!.stood!.eye[2]
    const trees = named(build('race-crew', site, 'medium', look), 'trees').flatMap(({ crowd }) => Array.from({ length: crowd!.matrices.length / 16 }, (_, i) => [crowd!.matrices[i * 16 + 12], crowd!.matrices[i * 16 + 14]]))
    const behind = trees.filter(([x]) => Math.abs(x) < 10).map(([, z]) => z)
    expect(Math.min(...behind)).toBeGreaterThan(eye + 60)
    expect(trees.some(([x, z]) => Math.abs(x) > 50 && z < eye + 60)).toBe(true)
  })
})

it('paints no lane where a park or a yard of ours takes its place, and the others as they are', () => {
  const lanes = [[2, 0, 50, 20, 70, 30], [2, 0, -300, 10, 300, 10], [2, 0, -300, 80, 300, 80]]
  const site = { ...madeUp({ houses: 0, corners: 4, trees: 0, streets: 0 }), lines: lanes }
  const painted = (id: string) => {
    const begun: number[] = []
    const pen = new Proxy({}, { get: (_, name: string) => (...given: number[]) => { if (name === 'moveTo') begun.push(given[1]); return name === 'createRadialGradient' ? { addColorStop() {} } : undefined }, set: () => true }) as never
    const making = makingOf(id, site)!
    making.plan!(pen, 64, making.near)
    return lanes.filter(([, , , z]) => begun.includes(z)).map((lane) => lanes.indexOf(lane))
  }
  expect(TOLD['namesake-park'].ours).toBe('park')
  // the first lies wholly in the park, the second crosses its middle, and the third only its edge
  expect(painted('namesake-park')).toEqual([2])
  expect(painted('race-crew')).toEqual([0, 1, 2])
})

it('floats what lies on the water', () => {
  const site = madeUp({ houses: 0, corners: 4, trees: 0, streets: 0, sea: true })
  for (const id of Object.keys(TOLD).filter((id) => AFLOAT.includes(TOLD[id].ours as OursKind))) {
    const model = build(id, site)
    const low = Math.min(...named(model, 'own').map(({ shape }) => Array.from(model.shapes[shape].attributes.position.array).reduce((least, value, i) => (i % 3 === 1 ? Math.min(least, value) : least), 0)))
    expect(low, id).toBeGreaterThan(-3)
  }
})

it('gives a great block courts of its own where the map has none', () => {
  const block = { outline: [[0, 0], [200, 0], [200, 90], [0, 90]] as [number, number][], yards: [], low: 0, base: 0, ridge: 24, eaves: 24, kind: 'offices', roof: '', area: 18_000, middle: [300, 300] as [number, number] }
  const facing = (look: object) => {
    const to = new Collector()
    buildTown(to, [block], { walls: ['#ffffff'], roofs: ['#808080'], pitched: 0, ...look })
    return to.model
  }
  const { shapes, parts } = facing({ grand: { over: 6000, roof: '#808080' } })
  const walls = shapes[parts.find(({ name }) => name.startsWith('town walls'))!.shape].attributes
  const inner = Array.from({ length: walls.position.array.length / 3 }, (_, i) => i * 3).filter((i) => walls.position.array[i] > 5 && walls.position.array[i] < 195 && walls.position.array[i + 2] > 5 && walls.position.array[i + 2] < 85)
  expect(inner).toHaveLength(3 * 4 * 4 * 2) // three courts of four walls, each with a strip of wall over it beside the roof
  for (let i = 0; i < inner.length; i += 4) { // each looks into its court, whose middle lies before it
    const [x, z] = [0, 2].map((axis) => inner.slice(i - i % 16, i - i % 16 + 16).reduce((sum, at) => sum + walls.position.array[at + axis], 0) / 16)
    expect((x - walls.position.array[inner[i]]) * walls.normal.array[inner[i]] + (z - walls.position.array[inner[i] + 2]) * walls.normal.array[inner[i] + 2]).toBeGreaterThan(0)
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
