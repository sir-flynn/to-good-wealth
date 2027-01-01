import { act, createRoot, type ReconcilerRoot } from '@react-three/fiber'
import { BufferGeometry, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RoomsGeometry } from './build'
import type { Making, Part } from './setting'

interface Order { making: Making; part: Part; unwanted: AbortSignal; deliver: (rooms: RoomsGeometry) => void; fail: () => void }
const { orders, reloadIfReplaced } = vi.hoisted(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  return { orders: [] as Order[], reloadIfReplaced: vi.fn(async () => {}) }
})
vi.mock('../../dreams/load/workshop', () => ({
  furnish: (making: Making, part: Part, unwanted: AbortSignal) => new Promise((deliver, reject) => {
    const fail = () => reject(new Error('It could not be downloaded.'))
    unwanted.addEventListener('abort', fail)
    orders.push({ making, part, unwanted, deliver, fail })
  }),
}))
vi.mock('../../../newRelease', () => ({ reloadIfReplaced }))

/** Rooms that note when the graphics card is given its room back. */
function furnished() {
  const inside = new BufferGeometry()
  const disposed = vi.fn()
  inside.addEventListener('dispose', disposed)
  return { rooms: { inside, outside: null, glass: null }, disposed }
}

let useRooms: typeof import('./useRooms').useRooms
let root: ReconcilerRoot<HTMLCanvasElement>
let shown: RoomsGeometry | null
function Probe({ making, wanted }: { making: Making; wanted: boolean }) {
  shown = useRooms(making, 'close', wanted)
  return null
}
const ask = (making: Making, wanted = true) => act(async () => root.render(<Probe making={making} wanted={wanted} />))
const deliver = (order: Order, rooms: RoomsGeometry) => act(async () => order.deliver(rooms))

beforeEach(async () => {
  orders.length = 0
  vi.resetModules() // what one test was given is not kept for the next
  useRooms = (await import('./useRooms')).useRooms
  reloadIfReplaced.mockClear()
  vi.stubGlobal('window', new EventTarget())
  const page = Object.assign(new EventTarget(), { style: {} }) as unknown as HTMLCanvasElement
  root = createRoot(page)
  const gl = { render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, xr: { addEventListener() {}, removeEventListener() {} }, shadowMap: {}, domElement: page } as unknown as WebGLRenderer
  await root.configure({ gl, frameloop: 'never', dpr: 1, size: { width: 10, height: 10, top: 0, left: 0 } })
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('shows the last rooms until those of another level are there, and then frees them', async () => {
  const [soft, fine] = [furnished(), furnished()]
  await ask('soft')
  expect(shown).toBeNull()
  await deliver(orders[0], soft.rooms)
  await ask('fine')
  expect(shown).toBe(soft.rooms)
  expect(soft.disposed).not.toHaveBeenCalled()
  await deliver(orders[1], fine.rooms)
  expect(shown).toBe(fine.rooms)
  expect(soft.disposed).toHaveBeenCalledOnce()
  expect(fine.disposed).not.toHaveBeenCalled()
})

it('draws nothing, and holds nothing on the graphics card, once nothing is wanted', async () => {
  const fine = furnished()
  await ask('fine')
  await deliver(orders[0], fine.rooms)
  await ask('plain', false) // as when the level drops while the house is looked at
  expect(shown).toBeNull()
  expect(fine.disposed).toHaveBeenCalledOnce()
  await ask('fine')
  expect(shown).toBe(fine.rooms)
  expect(orders).toHaveLength(1)
})

it('gives up what is no longer wanted, so that the worker can leave it out', async () => {
  await ask('fine')
  await ask('soft')
  expect(orders.map(({ making, unwanted }) => [making, unwanted.aborted])).toEqual([['fine', true], ['soft', false]])
  await ask('soft', false)
  expect(orders[1].unwanted.aborted).toBe(true)
  await ask('soft')
  expect(orders).toHaveLength(3)
  const soft = furnished()
  await deliver(orders[2], soft.rooms)
  expect(shown).toBe(soft.rooms)
})

it('asks whether there is a new release once it has failed three times', async () => {
  vi.useFakeTimers()
  await ask('fine')
  for (const [times, wait] of [[1, 1_000], [2, 3_000], [3, 9_000]]) {
    expect(orders).toHaveLength(times)
    expect(reloadIfReplaced).not.toHaveBeenCalled()
    await act(async () => orders[times - 1].fail())
    await act(async () => { await vi.advanceTimersByTimeAsync(wait) })
  }
  expect(reloadIfReplaced).toHaveBeenCalledOnce()
  expect(orders).toHaveLength(4)
})
