import { PerspectiveCamera, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useGame } from '../../net/store'
import { forgetDots } from '../../settings/fewerDots'
import { useSettings } from '../../settings/store'
import { useDots } from '../stage/thrift'
import { player, state } from '../../ui/logic/testState'
import { mount } from '../../ui/logic/testMount'
import type { BoardSide } from '../../world'
import { emptyGlobe, emptyOuting, seatedCamera } from '../../world/journey/fixtures'
import { Journey } from '../../world/journey/journey'
import type { Outing } from '../../world/journey/outing'
import type { Stage } from '../../world/journey/schedule'
import { director } from '../camera/director'
import { loan } from '../camera/loan'
import { boardGlobe } from '../globe/boardGlobe'
import { stage } from '../stage/stage'
import { useBoard } from '../store'
import { askFor, choose, heed, stayHere, useAway, wishFor } from './away'
import { setOff } from './setOff'
import { World } from './World'

/** Runs the real thing with nothing to draw on: the test says when each picture is, and when a place has been made. */
const canvas = vi.hoisted(() => ({ three: {} as Record<string, unknown>, frame: (_: unknown, __: number) => {} }))
const world = vi.hoisted(() => ({ prepare: undefined as unknown, depart: undefined as unknown }))
vi.mock('@react-three/fiber', () => ({ useThree: (pick: (state: unknown) => unknown) => pick(canvas.three), useFrame: (each: typeof canvas.frame) => { canvas.frame = each } }))
vi.mock('./theWorld', () => ({ theWorld: async () => ({ destinations: [GLENEAGLES], maps: { trim() {} }, dotsMoving: () => 6e5, wake: async () => {}, ...world }), freeMaps() {} }))
vi.mock('../../environment/atmosphere', () => ({ look: { keyFrom: undefined } }))
vi.mock('../../environment/useEnvironment', () => ({ evening: { share: 0 } }))
vi.mock('../pace/useMoving', () => { const tell = () => {}; return { useMoving: () => tell } })
vi.mock('../../world/journey/still', () => ({ keepStill: () => ({ dispose() {} }) }))
vi.mock('../stage/Showing', () => ({ Showing: class { lay() {} dispose() {} } }))

const GLENEAGLES = vi.hoisted(() => ({ id: 'gleneagles', name: 'Gleneagles', where: '', told: '', credits: [], extracts: [] }))
const STEP = 1 / 30
let element: EventTarget & { width: number; height: number; clientHeight: number }
let open: boolean
let cardLost: boolean
/** What the page is told, as its tab is. */
let heard: EventTarget
let made: { done(): void; fail(): void; signal: AbortSignal; detail: string; outing: Outing }[]
let screen: ReturnType<typeof mount>
const away = () => useAway.getState()

/** Gives everything that waits for something else its turn. */
const settle = () => vi.advanceTimersByTimeAsync(0)
async function pictures(seconds: number, until = () => false) {
  for (let t = 0; t < seconds; t += STEP) {
    canvas.frame(null, STEP)
    stage.paint(canvas.three.gl as WebGLRenderer, STEP, () => {})
    await vi.advanceTimersByTimeAsync(STEP * 1000)
    if (until()) return t
  }
  if (until !== never) throw new Error('It never happened')
  return seconds
}
const never = () => false
const wait = (seconds: number) => pictures(seconds, never)
const until = (check: () => boolean, most = 15) => pictures(most, check)
const press = (key: string, target: unknown = null) => dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key }, target ? { target } : {}))

async function flyTo(where: Stage | 'home') {
  askFor(GLENEAGLES)
  await settle()
  made.at(-1)?.done()
  await until(() => away().stage === (where === 'home' ? 'there' : where))
  if (where !== 'home') return
  director.leave('place')
  await until(() => away().stage === 'home')
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  open = cardLost = false
  made = []
  element = Object.assign(new EventTarget(), { width: 1440, height: 900, clientHeight: 900 })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const page = new EventTarget()
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
  vi.stubGlobal('removeEventListener', page.removeEventListener.bind(page))
  vi.stubGlobal('dispatchEvent', page.dispatchEvent.bind(page))
  const camera: PerspectiveCamera = seatedCamera()
  const gl = { domElement: element, toneMappingExposure: 1.8, shadowMap: { autoUpdate: true, needsUpdate: false }, setRenderTarget() {}, getContext: () => ({ deleteSync() {}, isContextLost: () => cardLost }) }
  canvas.three = { gl, camera, setEvents: vi.fn(), size: {}, viewport: { dpr: 1 } }
  world.prepare = (_: string, { signal, detail }: { signal: AbortSignal; detail: string }) => new Promise<Outing>((resolve, reject) => {
    const outing = emptyOuting([], { dispose: vi.fn() })
    signal.addEventListener('abort', () => reject(signal.reason))
    made.push({ done: () => resolve(outing), fail: () => reject(new Error('no line')), signal, detail, outing })
  })
  world.depart = (_: string, board: BoardSide, onStage: (stage: Stage) => void) =>
    new Journey(gl as unknown as WebGLRenderer, { board, spot: { lat: 56, lng: -4, turn: 0 }, canvas: element as unknown as HTMLCanvasElement, onStage })
  boardGlobe.parts = emptyGlobe()
  useSettings.setState({ quality: 'medium', drawnQuality: 'medium' })
  useDots.setState({ side: 1, kept: 1, settling: false })
  heard = new EventTarget()
  screen = mount(World as (props: object) => unknown)
  Object.assign(document, { hidden: false, addEventListener: heard.addEventListener.bind(heard), removeEventListener: heard.removeEventListener.bind(heard) })
  screen.render({ screen: 'game' })
  Object.assign(document, { querySelector: () => (open ? {} : null) })
  await wait(0.1)
})

afterEach(async () => {
  screen.unmount()
  boardGlobe.withdraw()
  heed(null)
  director.leave('place', 'dream')
  await settle()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('leaves the game and its camera alone until the place is ready, and then sets off', async () => {
  expect(away().destinations).toEqual([GLENEAGLES])
  askFor(GLENEAGLES)
  await wait(20)
  expect(away()).toMatchObject({ getting: GLENEAGLES, ready: null, place: null })
  expect([loan.lent, director.visit]).toEqual([false, null])
  made[0].done()
  await until(() => away().place !== null, 0.5)
  await until(() => away().stage === 'there')
  expect(away().getting).toBeNull()
  expect(loan.lent).toBe(true)
})

it('does not wait for a camera that only drifts, as it does in the lobby', async () => {
  askFor(GLENEAGLES)
  await settle()
  made[0].done()
  await until(() => away().place !== null, 0.5)
  const { position } = canvas.three.camera as PerspectiveCamera
  await until(() => { if (!loan.lent) position.x += 0.25 * STEP; return loan.lent }, 0.5)
})

it('waits with setting off until nothing is open and the table does not need them', async () => {
  open = true
  heed('table')
  askFor(GLENEAGLES)
  await settle()
  made[0].done()
  await wait(3)
  expect(away()).toMatchObject({ ready: 'gleneagles', place: null })
  open = false
  await wait(1)
  expect(away().place).toBeNull()
  heed(null)
  await until(() => away().place !== null, 0.5)
})

it('lets their own roll and walk end first', async () => {
  useGame.setState({ state: state([player()]), myId: 'me' })
  screen.render({ screen: 'game' })
  useBoard.setState({ moving: ['me'] })
  askFor(GLENEAGLES)
  await settle()
  made[0].done()
  await wait(1)
  expect(away()).toMatchObject({ ready: 'gleneagles', place: null })
  useBoard.setState({ moving: [] })
  await until(() => away().place !== null, 0.5)
  useGame.setState({ state: null, myId: null })
})

it('stops the work when somebody would rather stay', async () => {
  askFor(GLENEAGLES)
  await settle()
  stayHere()
  screen.render({ screen: 'game' })
  await settle()
  expect(made[0].signal.aborted).toBe(true)
  await wait(2)
  expect(away()).toMatchObject({ place: null, problem: null })
})

it('gives the machine back to the board as soon as the list is closed again', async () => {
  choose(true)
  screen.render({ screen: 'game' })
  await settle()
  expect(made).toHaveLength(1)
  choose(false)
  screen.render({ screen: 'game' })
  expect(made[0].signal.aborted).toBe(true)
})

it('goes on with what the list began when somebody asks to go', async () => {
  choose(true)
  screen.render({ screen: 'game' })
  await settle()
  askFor(GLENEAGLES)
  screen.render({ screen: 'game' })
  await settle()
  expect(made).toHaveLength(1)
  expect(made[0].signal.aborted).toBe(false)
})

it('says so when a place cannot be made, with the game as it was, and lets them try again', async () => {
  askFor(GLENEAGLES)
  await settle()
  made[0].fail()
  await settle()
  expect(away()).toMatchObject({ getting: null, place: null, problem: 'Gleneagles could not be reached just now.' })
  await flyTo('there')
  expect(made).toHaveLength(2)
})

it('brings somebody home in a second and a half when the table needs them', async () => {
  await flyTo('there')
  heed('table')
  expect(await until(() => away().place === null, 3)).toBeLessThan(1.7)
})

it('hurries somebody who is flying home already when the table needs them', async () => {
  await flyTo('home')
  await wait(1)
  heed('table')
  expect(await until(() => away().place === null, 3)).toBeLessThan(1.7)
})

it('takes its time on the way home for somebody nobody waits for', async () => {
  await flyTo('home')
  expect(await until(() => away().place === null)).toBeGreaterThan(7)
})

it('is home soon for somebody who asks for their turn', async () => {
  await flyTo('there')
  wishFor('hurry')
  director.leave('place')
  expect(await until(() => away().place === null, 3)).toBeLessThan(1.7)
})

it.each([
  ['a press on the picture', () => element.dispatchEvent(new Event('pointerdown'))], ['a key', () => press('a')], ['what the bar offers', () => wishFor('arrive')],
])('is there at once by %s, and home at once in the same way', async (_, skip) => {
  await flyTo('out')
  skip()
  await until(() => away().stage === 'there', 0.2)
  await wait(1)
  director.leave('place')
  await until(() => away().stage === 'home', 1)
  skip()
  await until(() => away().place === null, 0.7)
})

it('takes a press or a key on the way to a place that nobody asked for as a wish to be back', async () => {
  for (const back of [() => element.dispatchEvent(new Event('pointerdown')), () => press('a')]) {
    useAway.setState({ coming: 'gleneagles' })
    screen.render({ screen: 'game' })
    await settle()
    made.at(-1)?.done()
    await settle()
    expect(away().ready).toBe('gleneagles')
    void setOff('gleneagles', true)
    await until(() => away().stage === 'out')
    back()
    expect(await until(() => away().place === null, 3)).toBeLessThan(1.7)
  }
})

it('tries again by itself for a journey that nobody asked for, and says nothing of it', async () => {
  useAway.setState({ coming: 'gleneagles' })
  screen.render({ screen: 'game' })
  await settle()
  made[0].fail()
  await wait(31)
  expect(made).toHaveLength(2)
  made[1].done()
  await settle()
  expect(away()).toMatchObject({ ready: 'gleneagles', problem: null })
})

it('leaves a place alone that could not be made three times, until somebody asks for it', async () => {
  useAway.setState({ coming: 'gleneagles' })
  screen.render({ screen: 'game' })
  await settle()
  for (const seconds of [31, 121, 600]) {
    made.at(-1)!.fail()
    await wait(seconds)
  }
  expect(made).toHaveLength(3)
  expect(away().hopeless).toBe('gleneagles')
  await flyTo('there')
  expect(away().hopeless).toBeNull()
  expect(made).toHaveLength(4)
})

it('makes nothing out of sight for somebody who only has the list open, and goes on when the page is seen again', async () => {
  const hide = (hidden: boolean) => {
    Object.assign(document, { hidden })
    heard.dispatchEvent(new Event('visibilitychange'))
  }
  choose(true)
  screen.render({ screen: 'game' })
  await settle()
  hide(true)
  await wait(200)
  expect(made).toHaveLength(1)
  expect(made[0].signal.aborted).toBe(true)
  hide(false)
  await settle()
  expect(made).toHaveLength(2)
})

it('leaves the list open that was opened before this part had come', async () => {
  screen.unmount()
  choose(true)
  screen = mount(World as (props: object) => unknown)
  screen.render({ screen: 'game' })
  expect(away().choosing).toBe(true)
  screen.render({ screen: 'over' })
  expect(away().choosing).toBe(false)
})

it('knows of a graphics card that gave up before this part had come', async () => {
  screen.unmount()
  cardLost = true
  screen = mount(World as (props: object) => unknown)
  screen.render({ screen: 'game' })
  expect(away().lost).toBe(true)
  useAway.setState({ lost: false })
})

it('waits until a visit to a town is over, and leaves the wide view at once', async () => {
  const town = director.ask({ kind: 'town', playerId: 'bot' }, 'asked')
  askFor(GLENEAGLES)
  await settle()
  made[0].done()
  await wait(1)
  expect(away()).toMatchObject({ ready: 'gleneagles', place: null })
  town.end()
  director.ask({ kind: 'board', view: 'wide' }, 'asked')
  await until(() => away().place !== null, 0.5)
})

it('is made for somebody who asked, also when the page is hidden meanwhile', async () => {
  askFor(GLENEAGLES)
  await settle()
  Object.assign(document, { hidden: true })
  heard.dispatchEvent(new Event('visibilitychange'))
  expect(made[0].signal.aborted).toBe(false)
  made[0].done()
  await until(() => away().place !== null, 0.5)
})

it('goes home with Escape, and leaves a flight alone for keys that mean something else', async () => {
  await flyTo('out')
  for (const key of ['Shift', 'Tab', 'F5', 'AudioVolumeUp']) press(key)
  await wait(0.5)
  expect(away().stage).toBe('out')
  press('Escape')
  await until(() => away().stage === 'home', 0.2)
  press('Escape')
  await until(() => away().place === null, 0.7)
})

it('ends a journey, and offers none, once the finer globe has gone', async () => {
  await flyTo('there')
  boardGlobe.withdraw()
  await wait(STEP)
  expect(away()).toMatchObject({ place: null, destinations: [] })
  expect(loan.lent).toBe(false)
  expect(made[0].outing.dispose).toHaveBeenCalled()
})

it('still knows the way after the level has been changed there and back', async () => {
  for (const level of ['low', 'medium'] as const) {
    useSettings.setState({ drawnQuality: level })
    screen.render({ screen: 'game' })
    await wait(0.2)
  }
  expect(away().destinations).toEqual([GLENEAGLES])
  await flyTo('there')
})

it('makes the place again when the level was changed while it was being made', async () => {
  askFor(GLENEAGLES)
  await settle()
  useSettings.setState({ drawnQuality: 'high' })
  screen.render({ screen: 'game' })
  made[0].done()
  await wait(0.2)
  expect(made.map(({ detail }) => detail)).toEqual(['medium', 'high'])
  expect(away().place).toBeNull()
  made[1].done()
  await until(() => away().place !== null, 0.5)
})

it('is at the board, with nowhere to go, once the graphics card has given up', async () => {
  await flyTo('there')
  element.dispatchEvent(new Event('webglcontextlost'))
  expect(away()).toMatchObject({ place: null, stage: null, destinations: [], getting: null })
  expect([loan.lent, director.visit]).toEqual([false, null])
})

it('makes places as plain as a phone has them, and as sharp, once the board is too much for the card, if the page may choose', async () => {
  const went = async () => {
    await flyTo('home')
    await until(() => away().place === null)
    return made.at(-1)!.detail
  }
  useSettings.setState({ quality: 'medium' })
  useDots.setState({ kept: 0.8 })
  screen.render({ screen: 'game' })
  await wait(0.1)
  expect(await went()).toBe('medium') // whoever has chosen a level gets it
  useSettings.setState({ quality: 'auto' })
  screen.render({ screen: 'game' })
  await wait(0.1)
  expect(await went()).toBe('medium') // what has been made already will do
  await wait(121)
  expect(await went()).toBe('phone')
  useDots.setState({ kept: 1 })
  screen.render({ screen: 'game' })
  await wait(0.1)
  await went()
  expect(made).toHaveLength(2)
  await wait(121)
  expect(await went()).toBe('phone') // as it goes on for as long as nobody says otherwise
  forgetDots()
  await wait(121)
  expect(await went()).toBe('medium')
  useSettings.setState({ drawnQuality: 'low' })
  screen.render({ screen: 'game' })
  await wait(0.1)
  expect(await went()).toBe('low')
})
