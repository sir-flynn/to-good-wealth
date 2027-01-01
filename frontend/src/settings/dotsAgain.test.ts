import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cardTime } from '../scene/pace/CardTime'
import { measured } from '../scene/pace/FrameTimes'
import { useDots } from '../scene/stage/thrift'
import { mount } from '../ui/logic/testMount'
import { AutoQuality } from './AutoQuality'
import { dotsOf, forgetDots, sidesFor } from './fewerDots'
import type { Quality } from './levels'
import { LowResolution } from './LowResolution'
import { QualityChoice } from './QualityChoice'
import { leaveTopLevel, useSettings } from './store'

/** A canvas with nothing on it, whose card never says how long it took. */
const canvas = vi.hoisted(() => ({ frame: (() => {}) as () => void }))
vi.mock('@react-three/fiber', () => ({
  useThree: (pick: (state: unknown) => unknown) => pick({ gl: { getContext: () => CONTEXT } }),
  useFrame: (each: () => void) => { canvas.frame = each },
}))
vi.mock('../audio', () => ({ audio: { play() {} } }))
const CONTEXT = vi.hoisted(() => ({ getExtension: () => null }))

const open: { unmount(): void }[] = []
let now = 0

/** What `Outer` puts on the canvas by itself. */
function put(Outer: () => ReactElement | null) {
  const outer = mount(Outer)
  const { type, props } = outer.render({})!
  outer.unmount()
  const inner = mount(type as (props: object) => unknown)
  inner.render(props as object)
  open.push(inner)
}
function pictures(ms: number, seconds: number) {
  for (const end = now + seconds * 1000; now < end;) {
    now += ms
    measured.ms = ms
    canvas.frame()
  }
}

/** Presses a level as a finger or a mouse does: a click always, and a change only where there is one. The space bar makes neither in Chromium where the level is chosen already. */
function press(wanted: Quality, key?: string) {
  const page = mount(QualityChoice)
  const inside = (node: ReactNode): ReactElement<Record<string, unknown>>[] => {
    if (Array.isArray(node)) return node.flatMap(inside)
    return isValidElement<Record<string, unknown>>(node) ? [node, ...inside(node.props.children as ReactNode)] : []
  }
  const option = inside(page.render({})).find(({ key }) => key === wanted)!
  const { props } = inside(option).find(({ type }) => type === 'input')!
  if (key) {
    page.unmount()
    return (props.onKeyDown as (event: object) => void)({ key, repeat: false, preventDefault() {} })
  }
  ;(props.onClick as (() => void) | undefined)?.()
  if (!props.checked) (props.onChange as () => void)()
  page.unmount()
}

beforeEach(() => {
  now = 1e6
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('removeEventListener', () => {})
  Object.assign(globalThis, { innerWidth: 1000, innerHeight: 600, devicePixelRatio: 2 })
  useSettings.setState({ quality: 'high', activeQuality: 'high', drawnQuality: 'high', shownQuality: 'high' })
})
afterEach(() => {
  for (const { unmount } of open.splice(0)) unmount()
  forgetDots()
  measured.ms = 0
  cardTime.now = null
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('gives the board all of its dots at once for a level that is chosen again, and none before', () => {
  put(LowResolution)
  pictures(60, 60)
  const soft = useDots.getState()
  expect(soft.kept).toBeLessThan(0.8)
  expect(soft.settling).toBe(false)
  pictures(10, 600)
  expect(useDots.getState().kept).toBe(soft.kept)
  press('high')
  expect(useDots.getState()).toMatchObject({ kept: 1, settling: true })
  expect(useSettings.getState().quality).toBe('high')
  pictures(10, 60)
  expect(useDots.getState()).toMatchObject({ kept: 1, settling: false })
  pictures(60, 30)
  expect(useDots.getState().kept).toBeLessThan(1) // and it watches as before
})

it('looks again soon, however seldom it looked before', () => {
  put(LowResolution)
  pictures(10, 60)
  press('high')
  pictures(10, 2)
  expect(useDots.getState().settling).toBe(false)
})

it.each(['auto', 'medium'] as const)('forgets what the board and every place had let go of for %s too', (level) => {
  const held = ['board high', 'board medium', 'somewhere high'].map(what => dotsOf(what, sidesFor(2)))
  for (const dots of held) dots.hear(true, 0)
  press(level)
  expect(held.map(({ side }) => side)).toEqual([1, 1, 1])
  expect(useSettings.getState().quality).toBe(level)
})

it('hears the space bar on the level that is chosen, and leaves every other key and level to the browser', () => {
  const dots = dotsOf('board high', sidesFor(2))
  dots.hear(true, 0)
  press('high', 'Tab')
  press('low', ' ')
  expect(dots.side).toBeLessThan(1)
  press('high', ' ')
  expect(dots.side).toBe(1)
  expect(useSettings.getState().quality).toBe('high')
})

it('gives nothing back where the page itself goes to another level', () => {
  const dots = dotsOf('board ultra', sidesFor(2))
  dots.hear(true, 0)
  useSettings.setState({ quality: 'ultra', activeQuality: 'ultra' })
  leaveTopLevel()
  expect(useSettings.getState().quality).toBe('high')
  expect(dots.side).toBeLessThan(1)
})

it('draws Low in full again, whether or not it is what is shown', () => {
  useSettings.setState({ quality: 'low', activeQuality: 'low', shownQuality: 'low' })
  put(LowResolution)
  pictures(60, 30)
  expect(useSettings.getState().renderScale).toBe(0.5)
  press('low')
  expect(useSettings.getState().renderScale).toBe(1)
  pictures(60, 30)
  expect(useSettings.getState().renderScale).toBe(0.5)
  open.pop()!.unmount()
  press('high')
  useSettings.setState({ shownQuality: 'low' })
  put(LowResolution)
  expect(useSettings.getState().renderScale).toBe(1)
})

it('leaves Auto on the level it has come to when it is chosen again, and has it settle before it judges', () => {
  const auto = () => useSettings.getState().activeQuality
  useSettings.setState({ quality: 'auto', activeQuality: 'high', shownQuality: 'high' })
  put(AutoQuality)
  pictures(60, 4.9) // just before it has seen enough
  press('auto')
  expect(auto()).toBe('high')
  pictures(60, 4.9)
  expect(auto()).toBe('high')
  pictures(60, 2)
  expect(auto()).toBe('medium')
})
