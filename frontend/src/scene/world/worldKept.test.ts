import type { WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Level } from '../../settings/levels'
import { useSettings } from '../../settings/store'
import { mount } from '../../ui/logic/testMount'
import { boardGlobe, type GlobeParts } from '../globe/boardGlobe'
import { useAway } from './away'
import { closeWorld } from './theWorld'
import { World } from './World'

const inn = { id: 'inn', name: 'The inn', where: '', told: '', credits: [], extracts: [] }
const canvas = Object.assign(new EventTarget(), { width: 360, height: 240 })
const gl = { getContext: () => ({ isContextLost: () => false }), domElement: canvas, shadowMap: {} } as unknown as WebGLRenderer
const eye = {}
const frames = vi.hoisted(() => new Set<(state: unknown, delta: number) => void>())
const made = vi.hoisted(() => ({ trim: vi.fn(), prepare: vi.fn(), dispose: vi.fn() }))

vi.mock('@react-three/fiber', async () => {
  const { useEffect } = await import('react')
  return {
    useThree: (pick: (state: unknown) => unknown) => pick({ gl, camera: eye, setEvents() {}, size: canvas, viewport: { dpr: 1 } }),
    useFrame: (draw: (state: unknown, delta: number) => void) => useEffect(() => {
      frames.add(draw)
      return () => { frames.delete(draw) }
    }),
  }
})
vi.mock('../../world', () => ({
  createWorld: () => ({ destinations: [inn], globeCredits: [], maps: { trim: made.trim }, prepare: made.prepare, wake: async () => {}, dispose() {} }),
}))

const page = new EventTarget()
/** Mounting puts a page in place that hears nothing, and this one does. */
const open = () => {
  world = mount(World)
  Object.assign(document, { hidden: false, addEventListener: page.addEventListener.bind(page), removeEventListener: page.removeEventListener.bind(page) })
}
let world: ReturnType<typeof mount<{ screen: 'game' }, unknown>>
const picture = async () => {
  world.render({ screen: 'game' })
  for (const draw of frames) draw(null, 0.016)
  await new Promise(resolve => setTimeout(resolve, 5))
}
const level = (drawnQuality: Level) => useSettings.setState({ drawnQuality })
const outing = { awake: () => true, dispose: made.dispose }

beforeEach(async () => {
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('removeEventListener', () => {})
  open()
  made.prepare.mockResolvedValue(outing)
  level('low')
  useSettings.setState({ world: true })
  useAway.setState(useAway.getInitialState())
  boardGlobe.parts = {} as GlobeParts
  await picture()
  await vi.waitFor(() => expect(useAway.getState().destinations).toEqual([inn]))
})
afterEach(() => {
  world.unmount()
  boardGlobe.withdraw()
  closeWorld()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('can still be flown to after a change of graphics level', async () => {
  level('high')
  await picture()
  expect(useAway.getState()).toMatchObject({ destinations: [inn], lost: false })
  boardGlobe.parts = {} as GlobeParts // the globe with more sides that takes its place
  for (const draw of frames) draw(null, 0.016)
  expect(useAway.getState().destinations).toEqual([inn]) // not for a moment without them, or the button would go from under the keyboard
  await picture()
  await picture()
  expect(useAway.getState()).toMatchObject({ destinations: [inn], lost: false })
})

it('can be flown to from another board, which finds the places again', async () => {
  world.unmount()
  expect(useAway.getState()).toMatchObject({ destinations: [], lost: false })
  open()
  await picture()
  await picture()
  expect(useAway.getState().destinations).toEqual([inn])
})

it('is over once the graphics card has really gone', () => {
  canvas.dispatchEvent(new Event('webglcontextlost'))
  expect(useAway.getState()).toMatchObject({ destinations: [], lost: true })
})

/** A place is at hand, as when somebody has just come home from it. */
async function haveAtHand() {
  useAway.setState({ coming: 'inn' })
  await picture()
  await vi.waitFor(() => expect(useAway.getState().ready).toBe('inn'))
  made.trim.mockClear()
}

it('frees a place and its maps at once when maps are refused', async () => {
  await haveAtHand()
  useSettings.setState({ world: false })
  await picture()
  expect(made.dispose).toHaveBeenCalledOnce()
  await vi.waitFor(() => expect(made.trim).toHaveBeenCalledWith(0))
})

it('lets go of a place that nobody has set off for when the page is hidden, and has it again afterwards', async () => {
  await haveAtHand()
  Object.assign(document, { hidden: true })
  page.dispatchEvent(new Event('visibilitychange'))
  expect(useAway.getState()).toMatchObject({ coming: null, ready: null })
  expect(made.dispose).toHaveBeenCalledOnce()
  await vi.waitFor(() => expect(made.trim).toHaveBeenCalledWith(0))
  Object.assign(document, { hidden: false })
  await haveAtHand()
  expect(made.prepare).toHaveBeenCalledTimes(2)
})
