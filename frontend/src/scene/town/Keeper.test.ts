import { Group, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TOWN_PLACES } from '../layout'
import { FAR, NEAR } from './draw/detail'
import type { TownLight } from './draw/material'
import { BoardTowns } from './handle'
import { Keeper, onBoard, type Form, type Wanted } from './Keeper'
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
const STILL = { camera: lookingAt(0, 60), visited: null, sun: new Vector3(0, 1, 0), lamps: 1, still: true }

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
      mesh: new Mesh(), ranges: [], steps: 0, light: { uClock: { value: 0 }, uLamps: { value: 0 }, uSun: { value: new Vector3() }, uSunk: { value: Array(12).fill(0) } } as unknown as TownLight,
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
  const pictures = async (count = 40, moment: Partial<Parameters<Keeper['tick']>[1]> = {}) => {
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

it('rises out of the water, and does so at once for somebody who wants no movement', async () => {
  const { keeper, want, pictures } = setUp()
  want(three.slice(0, 1))
  await pictures(10, { still: false })
  expect(keeper.group.children[0].position.y).toBeLessThan(-1)
  expect(keeper.tick(0.016, { ...STILL, still: false })).toBe(true)
  expect(keeper.tick(0.016, STILL)).toBe(false)
  expect(keeper.group.children[0].position.y).toBe(0)
})

it('tries again after a failure, and after three in a row does without towns', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  let failures = 1
  const once = setUp({ fails: () => failures-- > 0 })
  once.want(three)
  await once.pictures()
  expect(once.orders).toHaveLength(1)
  vi.advanceTimersByTime(1000)
  await once.pictures()
  expect(once.orders).toHaveLength(4)
  expect(warn).not.toHaveBeenCalled()

  const never = setUp({ fails: () => true })
  never.want(three)
  for (let i = 0; i < 10; i++) { await never.pictures(5); vi.advanceTimersByTime(10_000) }
  expect(never.orders).toHaveLength(3)
  expect(warn).toHaveBeenCalledOnce()
  expect(never.keeper.group.children).toEqual([])
  expect(handle.whereIs('ada')).toBeNull()
  warn.mockRestore()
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
