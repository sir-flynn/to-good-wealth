import { Mesh } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useSettings } from '../../settings/store'
import { useMissing } from '../../spare'
import { mount } from '../../ui/logic/testMount'
import { measured, tellJudges } from '../pace/FrameTimes'
import { useBoard } from '../store'
import { useAway } from '../world/away'
import { calm, useFineGlobe } from './useFineGlobe'

const canvas = vi.hoisted(() => ({ three: {} as Record<string, unknown> }))
const world = vi.hoisted(() => ({ whole: undefined as unknown, buildGlobe: undefined as unknown }))
vi.mock('@react-three/fiber', () => ({ useThree: (pick: (state: unknown) => unknown) => pick(canvas.three) }))
vi.mock('virtual:world-there', () => ({ default: { fine: true, light: true, trial: false } }))
vi.mock('../world/theWorld', () => ({ closeWorld() {}, theWorld: async () => ({ maps: { whole: () => (world.whole as () => unknown)() }, buildGlobe: (wanted: unknown) => (world.buildGlobe as (_: unknown) => unknown)(wanted) }) }))
vi.mock('../../settings/device', async original => ({ ...await original<object>(), drawsInSoftware: () => false }))
vi.mock('../compile', () => ({ elsewhere: null, compileFor: async () => {} }))
vi.mock('../effects/finishing', () => ({ finishes: () => false }))

Object.assign(globalThis, { addEventListener() {}, removeEventListener() {} }) // what is fetched listens for the line to come back
const LONG_MS = 5000
let page: ReturnType<typeof mount<object, ReturnType<typeof useFineGlobe>>>
const piece = () => ({ ball: new Mesh(), band: new Mesh(), metal: new Mesh(), dispose: vi.fn() })
const later = async (ms = LONG_MS) => {
  await vi.advanceTimersByTimeAsync(ms)
  return page.render({})
}

beforeEach(async () => {
  vi.useFakeTimers()
  canvas.three = { gl: { domElement: new EventTarget(), getContext: () => null }, scene: {}, camera: {} }
  world.whole = async () => {}
  world.buildGlobe = vi.fn(async () => piece())
  useBoard.setState({ picture: 'drawn' })
  useSettings.setState({ reducedMotion: false, drawnQuality: 'medium' })
  page = mount(useFineGlobe)
  page.render({})
})

afterEach(async () => {
  page.unmount()
  await vi.advanceTimersByTimeAsync(0)
  vi.useRealTimers()
})

it('stands once the board has been drawn for a while', async () => {
  expect(page.now()).toBeNull()
  expect(await later()).not.toBeNull()
})

it('gives way to the usual globe when somebody asks for less movement, and comes back when they no longer do', async () => {
  const stood = await later()
  useSettings.setState({ reducedMotion: true })
  expect(await later()).toBeNull()
  expect(stood!.dispose).toHaveBeenCalledOnce()
  expect(world.buildGlobe).toHaveBeenCalledOnce()
  useSettings.setState({ reducedMotion: false })
  await later()
  expect(await later()).not.toBeNull()
})

it('goes on judging the machine while the map is only being waited for', async () => {
  let come = () => {}
  world.whole = () => new Promise<void>(resolve => { come = resolve })
  let build = () => {}
  world.buildGlobe = () => new Promise(resolve => { build = () => resolve(piece()) })
  const judged = () => {
    tellJudges(20)
    return measured.ms === 20
  }
  await later()
  expect(judged()).toBe(true)
  come()
  await later(0)
  expect(judged()).toBe(false)
  build()
  await later(0)
  expect(judged()).toBe(true)
})

it.each<[string, (on: boolean) => void]>([
  ['somebody has set off, though they do not hold the globe yet', on => useAway.setState({ folded: on })],
  ['a piece is on its way', on => useBoard.setState({ moving: on ? ['me'] : [] })],
])('changes no globe while %s', async (_, set) => {
  const changed = vi.fn()
  set(true)
  void calm(new AbortController().signal).then(changed)
  await vi.advanceTimersByTimeAsync(5000)
  expect(changed).not.toHaveBeenCalled()
  set(false)
  await vi.advanceTimersByTimeAsync(500)
  expect(changed).toHaveBeenCalledOnce()
})

it('leaves the asking for a map to whoever keeps them, who knows when it is no use any more', async () => {
  world.whole = vi.fn(async () => { throw new Error('This map could not be had') })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  await later()
  await later(300_000)
  expect(world.whole).toHaveBeenCalledOnce()
  expect(useMissing.getState().parts).toEqual([])
  expect(page.now()).toBeNull()
})
