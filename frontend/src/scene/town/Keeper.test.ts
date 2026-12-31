import { Group, Mesh, PerspectiveCamera, Vector3, Vector4 } from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TOWN_PLACES } from '../layout'
import { FAR, NEAR } from './draw/detail'
import type { TownLight } from './draw/material'
import { BoardTowns } from './handle'
import { Keeper, onBoard, type Form, type Moment, type Wanted } from './Keeper'
import type { PublicTown } from './publicTown'
import type { Resident } from './residents'
import type { Studio } from './studio'
import type { Drawn, Order } from './worker'

const LOT = { at: [0, 0] as const, turn: 0, wide: 12, deep: 12, high: 2, foot: 0, bow: 0 }
const EMPTY: PublicTown = { goodLife: false, children: 0, holdings: [], stakes: [] }
const resident = (id: string, street: number, more: Partial<PublicTown> = {}): Resident => ({ id, street, colour: '#9DB8AE', piece: 'yacht', town: { ...EMPTY, ...more } })
/** A camera that far in front of a place and to the side of it, looking at it. */
function lookingAt(place: number, away = 7, aside = 0) {
  const { position: [x, y, z], rotation } = TOWN_PLACES[place]
  const camera = new PerspectiveCamera()
  camera.position.set(x + Math.sin(rotation + aside) * away, y + 4, z + Math.cos(rotation + aside) * away)
  camera.lookAt(x, y, z)
  return camera
}
const STILL = { camera: lookingAt(0, 60), visited: null, sun: new Vector3(0, 1, 0), lamps: 1, still: true, shown: true }

let handle: BoardTowns
/** What is on the graphics card. */
let onCard: Set<Form>
beforeEach(() => {
  handle = new BoardTowns()
  onCard = new Set()
  vi.useFakeTimers({ now: 0 })
  return () => { vi.useRealTimers() }
})

function setUp({ steps = 1, fails = () => false }: { steps?: number; fails?: () => boolean } = {}) {
  const orders: string[] = []
  const forgotten: string[] = []
  const studio: Studio = {
    draw: async (order: Omit<Order, 'id'>) => {
      orders.push(order.of)
      if (fails()) throw new Error('offline')
      return { id: 1, blocks: Array(12).fill(LOT), tops: Array(12).fill(14), fresh: 1, drawn: {} } as unknown as Drawn
    },
    forget: (of) => { forgotten.push(of) }, dispose: vi.fn(),
  }
  const makeForm = (): Form => {
    let left = steps
    const form: Form = {
      mesh: new Mesh(), ranges: [], steps: 0,
      light: { uClock: { value: 0 }, uLamps: { value: 0 }, uSun: { value: new Vector3() }, uSunk: { value: Array(12).fill(0) }, uPits: { value: 0 }, uPit: { value: Array.from({ length: 12 }, () => new Vector4()) }, uPitOf: { value: Array.from({ length: 12 }, () => new Vector3()) } } as unknown as TownLight,
      step: () => --left <= 0, dispose: () => { onCard.delete(form) },
    }
    onCard.add(form)
    return form
  }
  const keeper = new Keeper(studio, makeForm, () => ({ corners: new Float32Array(), faces: new Uint32Array() }), handle)
  const want = (residents: Resident[], more: Partial<Wanted> = {}) => keeper.want({
    seed: 3, residents, places: new Map(residents.map(({ id, street }) => [id, TOWN_PLACES[street]])), myId: residents[0]?.id ?? null, turnId: null, far: FAR.low, near: NEAR.low, ...more,
  })
  /** As many pictures as it takes for everything asked for to be there. */
  const pictures = async (count = 40, moment: Partial<Moment> = {}) => {
    for (let i = 0; i < count; i++) { keeper.tick(0.016, { ...STILL, ...moment }); await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }
  }
  return { keeper, orders, forgotten, studio, want, pictures }
}
const three = [resident('ada', 0), resident('bea', 1), resident('cy', 2)]

it('draws my own town first, then that of whoever is playing, then the rest, and each once', async () => {
  const { orders, want, pictures } = setUp()
  want(three, { myId: 'bea', turnId: 'cy' })
  await pictures()
  expect(orders).toEqual(['bea far', 'cy far', 'ada far'])
  expect(onCard.size).toBe(3)
})

it('draws only the town that has changed, and leaves nothing of the last one behind', async () => {
  const { keeper, orders, want, pictures } = setUp()
  want(three)
  await pictures()
  orders.length = 0
  want([three[0], resident('bea', 1, { children: 1 }), three[2]])
  await pictures()
  expect(orders).toEqual(['bea far'])
  expect(onCard.size).toBe(3)
  expect(keeper.group.children.map((town) => town.children.length)).toEqual([1, 1, 1])
})

it('shows a new drawing only when all of it has been handed over, and the last until then', async () => {
  const { keeper, want, pictures } = setUp({ steps: 10 })
  want(three.slice(0, 1))
  await pictures(8)
  expect(handle.shown('ada')).toBeNull()
  await pictures()
  const [first] = (keeper.group.children[0] as Group).children
  want([resident('ada', 0, { children: 2 })])
  await pictures(8)
  expect((keeper.group.children[0] as Group).children).toEqual([first])
  await pictures()
  expect((keeper.group.children[0] as Group).children).not.toEqual([first])
  expect(handle.shown('ada')!.town.home.children).toBe(2)
})

describe('the fine drawing', () => {
  it.each([
    ['the camera is sent there', { visited: 'bea' }],
    ['the camera is brought close by hand', { camera: lookingAt(1) }],
  ])('is made when %s, and let go of afterwards', async (_, moment) => {
    const { want, pictures, orders, forgotten } = setUp()
    want(three)
    await pictures()
    await pictures(20, moment)
    expect(orders.at(-1)).toBe('bea near')
    expect(handle.shown('bea')!.near).toBe(true)
    expect(onCard.size).toBe(4)
    await pictures()
    expect(handle.shown('bea')!.near).toBe(false)
    expect(onCard.size).toBe(3)
    expect(forgotten).toContain('bea near')
  })
  it('is made for whoever asks through the handle, and for one town at a time', async () => {
    const { want, pictures } = setUp()
    want(three)
    await pictures()
    const [first, second] = [handle.askNear('ada'), handle.askNear('cy')]
    await pictures()
    expect([handle.shown('ada')!.near, handle.shown('cy')!.near]).toEqual([false, true])
    second()
    await pictures()
    expect([handle.shown('ada')!.near, handle.shown('cy')!.near]).toEqual([true, false])
    first()
    await pictures()
    expect(onCard.size).toBe(3)
  })
  it('is of the town in the middle of the picture, though another be nearer to the camera', async () => {
    const { want, pictures } = setUp()
    want([resident('ada', 5), resident('bea', 4)])
    await pictures()
    const camera = lookingAt(4, 10.3, 0.44)
    const from = (place: number) => camera.position.distanceTo(new Vector3(...TOWN_PLACES[place].position))
    expect(from(5)).toBeLessThan(from(4))
    await pictures(20, { camera })
    expect([handle.shown('ada')!.near, handle.shown('bea')!.near]).toEqual([false, true])
  })
  it('is not kept if it comes too late', async () => {
    const { want, pictures } = setUp({ steps: 10 })
    want(three)
    await pictures(80)
    await pictures(5, { visited: 'bea' })
    await pictures()
    expect(onCard.size).toBe(3)
  })
})

it('waits before it changes a town that is held, and then catches up', async () => {
  const { want, pictures } = setUp()
  want(three)
  await pictures()
  const release = handle.hold('ada')
  want([resident('ada', 0, { children: 3 }), ...three.slice(1)])
  await pictures()
  expect(handle.shown('ada')!.town.home.children).toBe(0)
  release()
  await pictures()
  expect(handle.shown('ada')!.town.home.children).toBe(3)
})

it('lowers a block through every drawing until it is raised again', async () => {
  const { want, pictures } = setUp()
  want(three)
  handle.raise('ada', 14, 0)
  await pictures()
  const sunk = () => [...onCard].map(({ light }) => light.uSunk.value[2])
  expect(sunk()).toEqual([42, 0, 0])
  want([resident('ada', 0, { children: 1 }), ...three.slice(1)])
  await pictures()
  expect(sunk().toSorted()).toEqual([0, 0, 42])
  handle.raise('ada', 14, 1)
  await pictures(1)
  expect(sunk()).toEqual([0, 0, 0])
})

it('takes the shade of a lowered block off the ground at once, and brings it back gently', async () => {
  const { keeper, want, pictures } = setUp()
  want(three)
  await pictures()
  const [{ light }] = [...onCard]
  const depth = () => (light.uPits.value ? Math.round(light.uPitOf.value[0].z) : 0)
  const moving = { ...STILL, still: false }
  handle.raise('ada', 3, 0)
  keeper.tick(0.016, moving)
  expect([light.uPits.value, depth(), light.uPit.value[0].toArray()]).toEqual([1, 42, [0, -6, 1, 0]])
  handle.raise('ada', 3, 1)
  expect(keeper.tick(0.3, moving)).toBe(true)
  expect([light.uSunk.value[3], depth()]).toEqual([0, 21])
  keeper.tick(0.3, moving)
  expect(keeper.tick(0.3, moving)).toBe(false)
  expect(light.uPits.value).toBe(0)
  handle.raise('ada', 3, 0)
  keeper.tick(0.016, STILL)
  handle.raise('ada', 3, 1)
  expect(keeper.tick(0.016, STILL)).toBe(false) // with less motion asked for, at once
  expect(light.uPits.value).toBe(0)
})

it('rises out of the water, and does so at once for somebody who wants no movement', async () => {
  const { keeper, want, pictures } = setUp()
  want(three.slice(0, 1))
  await pictures(10, { still: false })
  expect(keeper.group.children[0].position.y).toBeLessThan(-1)
  expect(keeper.tick(0.016, { ...STILL, still: false })).toBe(true)
  expect(keeper.tick(0.016, STILL)).toBe(false)
  expect(keeper.group.children[0].position.y).toBe(0)
})

describe('when a drawing fails', () => {
  let warn: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    return () => warn.mockRestore()
  })
  const wait = (ms: number) => { vi.advanceTimersByTime(ms) }

  it('sets that town aside, draws the others and keeps what stands, and waits longer each time', async () => {
    const { orders, want, pictures } = setUp({ fails: () => orders.at(-1) === 'bea far' })
    want(three)
    await pictures()
    expect(orders).toEqual(['ada far', 'bea far', 'cy far'])
    const tries = () => orders.filter((of) => of === 'bea far').length
    const seen: number[] = []
    for (let second = 0; second < 120; second++) { wait(1000); await pictures(3); seen.push(tries()) }
    expect([seen[0], seen[4], seen[14], seen[44], seen[104]]).toEqual([2, 3, 4, 5, 6])
    expect(seen.at(-1)).toBe(6)
    want([resident('ada', 0, { children: 1 }), three[1], three[2]])
    await pictures()
    expect(handle.shown('ada')!.town.home.children).toBe(1)
    expect([handle.shown('bea'), onCard.size]).toEqual([null, 2])
    expect(handle.whereIs('bea')).not.toBeNull()
    expect(warn).not.toHaveBeenCalled()
  })

  it('has every town back after ten seconds without a network, however many changes were missed', async () => {
    let offline = false
    const { want, pictures } = setUp({ fails: () => offline })
    want(three)
    await pictures()
    offline = true
    for (let second = 0; second < 10; second++) {
      want(three.map(({ id, street }) => resident(id, street, { children: 1 + (second % 3) })))
      await pictures(5)
      wait(1000)
    }
    expect(onCard.size).toBe(3) // what stood there still does
    offline = false
    wait(10_000)
    await pictures()
    expect(three.map(({ id }) => handle.shown(id)!.town.home.children)).toEqual([1, 1, 1])
    expect(warn).not.toHaveBeenCalled()
  })

  it('tries at once when the network is back', async () => {
    let offline = false
    const { keeper, want, pictures } = setUp({ fails: () => offline })
    want(three)
    await pictures()
    offline = true
    want([resident('ada', 0, { children: 2 }), three[1], three[2]])
    for (let i = 0; i < 6; i++) { await pictures(5); wait(60_000) }
    await pictures(5)
    offline = false
    await pictures()
    expect(handle.shown('ada')!.town.home.children).toBe(0)
    keeper.retry()
    await pictures()
    expect(handle.shown('ada')!.town.home.children).toBe(2)
  })

  it('does without towns only if none was ever drawn, and begins again when the network is back', async () => {
    let offline = true
    const { keeper, orders, want, pictures } = setUp({ fails: () => offline })
    want(three)
    for (let i = 0; i < 100; i++) { await pictures(3); wait(1000) }
    expect(orders).toHaveLength(12)
    expect(new Set(orders).size).toBe(3)
    expect(warn).toHaveBeenCalledOnce()
    expect(handle.whereIs('ada')).toBeNull()
    want(three)
    expect(handle.whereIs('ada')).toBeNull()
    offline = false
    keeper.retry()
    expect(handle.whereIs('ada')).not.toBeNull()
    await pictures()
    expect(keeper.group.children.map((town) => town.children.length)).toEqual([1, 1, 1])
  })

  it('leaves the far form be when only the near one fails', async () => {
    const { orders, want, pictures } = setUp({ fails: () => orders.at(-1)!.endsWith('near') })
    want(three)
    await pictures()
    await pictures(20, { visited: 'bea' })
    want([three[0], resident('bea', 1, { children: 1 }), three[2]])
    await pictures(20, { visited: 'bea' })
    expect(handle.shown('bea')).toMatchObject({ near: false, town: { home: { children: 1 } } })
  })
})

describe('a town seen close to', () => {
  const changed = [three[0], resident('bea', 1, { children: 1 }), three[2]]
  it('changes there first, and in the far form after', async () => {
    const { orders, want, pictures } = setUp()
    want(three)
    await pictures(60, { visited: 'bea' })
    orders.length = 0
    want(changed)
    await pictures(40, { visited: 'bea' })
    expect(orders).toEqual(['bea near', 'bea far'])
    expect(onCard.size).toBe(4)
  })
  it('never goes back to how it was when the camera leaves before the far form is there', async () => {
    const { want, pictures } = setUp({ steps: 12 })
    want(three)
    await pictures(120, { visited: 'bea' })
    want(changed)
    const seen: number[] = []
    const stop = handle.watch(() => seen.push(handle.shown('bea')!.town.home.children))
    while (!seen.length) await pictures(1, { visited: 'bea' })
    await pictures(80)
    stop()
    expect(seen).toEqual([1, 1])
    expect(handle.shown('bea')!.near).toBe(false)
    expect(onCard.size).toBe(3)
  })
})

it('gives a town that is held its near form, as it looked when it was taken hold of', async () => {
  const { want, pictures } = setUp()
  want(three)
  await pictures()
  const release = handle.hold('bea')
  want([three[0], resident('bea', 1, { children: 3 }), three[2]])
  await pictures(40, { visited: 'bea' })
  expect(handle.shown('bea')).toMatchObject({ near: true, town: { home: { children: 0 } } })
  release()
  await pictures(40, { visited: 'bea' })
  expect(handle.shown('bea')).toMatchObject({ near: true, town: { home: { children: 3 } } })
})

it('does not show a change that was on its way when somebody took hold', async () => {
  const { want, pictures } = setUp({ steps: 10 })
  want(three)
  await pictures(80)
  want([resident('ada', 0, { children: 3 }), three[1], three[2]])
  await pictures(4)
  handle.hold('ada')
  await pictures()
  expect(handle.shown('ada')!.town.home.children).toBe(0)
  expect(onCard.size).toBe(3)
})

it('begins and hands over nothing while the board is not shown, and goes on from there', async () => {
  const { keeper, orders, want, pictures } = setUp({ steps: 5 })
  want(three)
  await pictures(20, { shown: false })
  expect(orders).toEqual([])
  await pictures(1)
  expect(orders).toEqual(['ada far'])
  await pictures(20, { shown: false }) // its answer comes meanwhile
  expect(onCard.size).toBe(0)
  await pictures(3)
  expect(onCard.size).toBe(1)
  await pictures(20, { shown: false })
  expect(keeper.group.children.flatMap((town) => town.children)).toEqual([])
  await pictures(60)
  expect(keeper.group.children.map((town) => town.children.length)).toEqual([1, 1, 1])
})

it('goes on where it was when the graphics card comes back, with whatever was held and asked for', async () => {
  const before = setUp()
  before.want(three)
  await before.pictures()
  const letGo = handle.hold('ada')
  const enough = handle.askNear('cy')
  handle.raise('bea', 2, 0.5)
  const now = [resident('ada', 0, { children: 2 }), three[1], three[2]]
  before.want(now)
  before.keeper.dispose(true)
  setUp().keeper.dispose(true) // and once more before anything has been drawn
  expect([onCard.size, handle.shown('ada'), handle.whereIs('ada')]).toEqual([0, null, null])

  const after = setUp()
  after.want(now)
  await after.pictures(60)
  expect(handle.shown('ada')!.town.home.children).toBe(0)
  expect(handle.shown('cy')!.near).toBe(true)
  expect(handle.raised('bea')[2]).toBe(0.5)
  letGo()
  enough()
  await after.pictures()
  expect(handle.shown('ada')!.town.home.children).toBe(2)
  expect(handle.shown('cy')!.near).toBe(false)
})

it('leaves nothing on the graphics card, in the scene or in the handle when the game is left, even half way through', async () => {
  for (const count of [2, 5, 80]) {
    const { keeper, studio, want, pictures } = setUp({ steps: 6 })
    want(three)
    handle.askNear('bea')
    await pictures(count)
    keeper.dispose()
    await pictures(3)
    expect(onCard.size).toBe(0)
    expect(keeper.group.children).toEqual([])
    expect(studio.dispose).toHaveBeenCalled()
    expect([handle.whereIs('ada'), handle.shown('ada'), handle.nearAsked]).toEqual([null, null, null])
  }
})

it('says where a block stands on the board, by the middle of its ground', () => {
  const place = { position: [10, 0, -20] as [number, number, number], rotation: Math.PI / 2 }
  const { position, rotation, wide, high } = onBoard({ ...LOT, at: [24, 6] }, place, 14) // twelve metres to a unit, so its middle is 2 to the side and level with the middle of the town
  expect(position.map((v) => +v.toFixed(3))).toEqual([10, 0.167, -22])
  expect([rotation, wide, high]).toEqual([Math.PI / 2, 1, 1])
})
