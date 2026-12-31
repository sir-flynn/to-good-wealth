import { act, advance, createRoot, type ReconcilerRoot } from '@react-three/fiber'
import { PerspectiveCamera, Vector3, type WebGLRenderer } from 'three'
import type { OrbitControls } from 'three-stdlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettings } from '../../settings/store'
import { lookWide, recentre, useBoard, view } from '../store'
import { CameraRig } from './CameraRig'
import { director } from './director'
import { FOV } from './framing'
import type { Screen } from './insets'
import { loan } from './loan'

const upright = vi.hoisted(() => {
  const upright = { matches: false }
  const never = { addEventListener() {}, removeEventListener() {} }
  globalThis.matchMedia = ((query: string) => ({ ...never, get matches() { return query.includes('portrait') ? upright.matches : query.includes('min') && !upright.matches } })) as unknown as typeof matchMedia
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  return upright
})

const FRAME = 1 / 60
/** How fast the rig eases the distance and the angle, and what it looks at. */
const EASES = { distance: 2, angle: 2, aim: 1.8 }

/** As much of a canvas as the controls ask for, and the real controls on it. */
class Page extends EventTarget {
  style = {}
  clientHeight = 900
  ownerDocument = new EventTarget()
  setPointerCapture() {}
  releasePointerCapture() {}
}
let page: Page
let root: ReconcilerRoot<HTMLCanvasElement>
let camera: PerspectiveCamera
let controls: OrbitControls
let scene: ReturnType<typeof root.render>
let time = 0

const press = (type: string, at: object, on: EventTarget = page) => act(async () => {
  on.dispatchEvent(Object.assign(new Event(type), { pointerType: 'mouse', pointerId: 1, button: 0, ...at }))
})
const down = (clientX = 500, clientY = 400) => press('pointerdown', { clientX, clientY })
const drag = (clientX: number, clientY: number) => press('pointermove', { clientX, clientY }, page.ownerDocument)
const up = () => press('pointerup', {}, page.ownerDocument)
const wheel = (deltaY: number) => press('wheel', { deltaY })
/** Something the store or the director is told, with whatever React makes of it. */
const tell = (what: () => void) => act(async () => what())

async function open(width: number, height: number, screen: Screen = 'game') {
  upright.matches = height > width
  page = new Page()
  camera = new PerspectiveCamera(FOV, width / height, 0.5, 3000)
  camera.position.set(-8, 10, 18)
  root = createRoot(page as unknown as HTMLCanvasElement)
  await resize(width, height)
  await tell(() => { scene = root.render(<CameraRig screen={screen} />) })
  controls = scene.getState().controls as unknown as OrbitControls
  settle()
}

const resize = (width: number, height: number) => act(async () => {
  const gl = { render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, xr: { addEventListener() {}, removeEventListener() {} }, shadowMap: {}, domElement: page } as unknown as WebGLRenderer
  await root.configure({ gl, camera, frameloop: 'never', dpr: 1, size: { width, height, top: 0, left: 0 } })
})


interface Stand { distance: number; polar: number; turn: number; aim: Vector3 }
function stand(): Stand {
  const { target } = controls
  const [x, y, z] = camera.position.clone().sub(target).toArray()
  const distance = Math.hypot(x, y, z)
  return { distance, polar: Math.acos(y / distance), turn: Math.atan2(x, z), aim: target.clone() }
}

/** One picture, with the rig and then the controls, as in the game. */
function frame(): Stand {
  time += FRAME
  advance(time)
  return stand()
}
function settle(seconds = 12) {
  for (let i = 0; i < seconds / FRAME; i++) frame()
}

/** Watches the camera to where it comes to rest. In no picture may it go further than easing over the whole way would take it in the first. */
function glides(seconds = 12) {
  const seen = [stand()]
  for (let i = 0; i < seconds / FRAME; i++) seen.push(frame())
  const last = seen[seen.length - 1]
  const most = (speed: number, way: (from: Stand, to: Stand) => number, short = 0) => {
    const furthest = Math.max(...seen.map(each => way(each, last))) + short
    const steps = seen.slice(1).map((to, i) => way(seen[i], to))
    expect(Math.max(...steps)).toBeLessThanOrEqual(furthest * (1 - Math.exp(-speed * FRAME)) * 1.001 + 1e-6)
  }
  most(EASES.distance, (from, to) => Math.abs(from.distance - to.distance))
  most(EASES.angle, (from, to) => Math.abs(from.polar - to.polar))
  most(EASES.angle, (from, to) => Math.abs(from.turn - to.turn))
  most(EASES.aim, (from, to) => from.aim.distanceTo(to.aim), 0.05) // it may come to rest a little short
  return seen
}

/** A journey takes the camera away from the board, and puts it back where it was. */
function travel() {
  director.ask({ kind: 'place', placeId: 'gleneagles' }, 'asked')
  loan.lent = true
}
const abroad = () => {
  const was = camera.position.clone()
  camera.position.set(0.3, 0.9, 0.4)
  for (let i = 0; i < 60; i++) advance(time += FRAME)
  camera.position.copy(was)
}

const GO = {
  near: recentre,
  wide: () => lookWide(true),
  dream: () => view('lake-cabin'),
  town: () => { director.ask({ kind: 'town', playerId: 'bea', plot: 1 }, 'asked') },
  journey: travel,
}
type Where = keyof typeof GO
const PLACES = Object.keys(GO) as Where[]

async function go(where: Where) {
  if (loan.lent) {
    abroad()
    loan.lent = false
    await tell(() => director.leave('place'))
  }
  await tell(GO[where])
}

beforeEach(() => {
  time = 0
  useSettings.setState({ reducedMotion: false })
  vi.spyOn(performance, 'now').mockImplementation(() => time * 1000)
})
afterEach(async () => {
  loan.lent = false
  await tell(() => {
    director.leave('board', 'dream', 'town', 'place')
    useBoard.setState({ viewing: null, covered: null, moving: [] })
  })
  await tell(() => root.unmount())
  vi.restoreAllMocks()
})

const WINDOWS = [[1440, 900], [390, 844], [844, 390]] as const

describe.each(WINDOWS)('in a window of %d by %d', (width, height) => {
  beforeEach(() => open(width, height))

  it.each(PLACES.flatMap(from => PLACES.filter(to => to !== from).map(to => [from, to] as const)))('goes from %s to %s without a jump', async (from, to) => {
    await go(from)
    if (from !== 'journey') settle()
    await go(to)
    if (to === 'journey') await go('near')
    glides()
  })

  it('may change its mind on the way', async () => {
    for (const where of ['wide', 'dream', 'near', 'wide', 'town', 'dream', 'wide'] as const) {
      await go(where)
      settle(0.4)
      const before = stand()
      expect(Math.abs(frame().distance - before.distance)).toBeLessThan(before.distance * 0.1)
    }
    glides()
  })

  it.each(PLACES.filter(place => place !== 'journey'))('stays where it is when a hand takes hold on the way to %s, and when it lets go', async (where) => {
    await go(where === 'wide' ? 'near' : 'wide')
    settle()
    await go(where)
    settle(0.2)
    const before = stand()
    await down()
    expect(frame().distance).toBeCloseTo(before.distance)
    await up()
    expect(frame().distance).toBeCloseTo(before.distance)
    expect(stand().turn).toBeCloseTo(before.turn)
    glides()
  })
})

/** The look round that nobody asked for, as a game begins or while it is paused. */
const lookRound = () => tell(() => { director.ask({ kind: 'board', view: 'wide' }, 'mine') })

describe.each(WINDOWS)('a hand that ends a look round nobody asked for, in a window of %d by %d', (width, height) => {
  beforeEach(async () => {
    await open(width, height)
    await lookRound()
    settle()
  })

  it('turns the picture, which stays as it was turned while the camera comes in', async () => {
    const before = stand()
    await down()
    expect(useBoard.getState().wide).toBe(false)
    for (let i = 1; i <= 20; i++) {
      await drag(500 + i * 8, 400 - i * 4)
      frame()
      expect(stand().distance).toBeCloseTo(before.distance)
    }
    const turned = stand()
    expect(Math.abs(turned.turn - before.turn)).toBeGreaterThan(0.3)
    await up()
    const last = glides().at(-1)!
    expect(last.turn).toBeCloseTo(turned.turn)
    expect(last.polar).toBeCloseTo(turned.polar)
    await tell(recentre)
    settle()
    expect(last.distance).toBeCloseTo(stand().distance, 1) // as far off as the board is played from
  })

  it('brings the camera to the usual distance even when it was still on its way out', async () => {
    await tell(recentre)
    settle()
    const { distance } = stand()
    await lookRound()
    settle(0.3)
    await down()
    frame()
    await up()
    glides()
    expect(stand().distance).toBeCloseTo(distance)
  })

  it('may do no more than press or roll the wheel', async () => {
    const before = stand()
    await wheel(-100)
    expect(useBoard.getState().wide).toBe(false)
    expect(stand().distance).toBeLessThan(before.distance)
    expect(stand().distance).toBeGreaterThan(before.distance * 0.9)
    glides()
    expect(stand().turn).toBeCloseTo(before.turn)
  })

  it('lets go of its angle for the next thing that is asked for', async () => {
    await down()
    await drag(700, 300)
    await up()
    const { turn } = stand()
    await tell(() => lookWide(true))
    glides()
    expect(Math.abs(stand().turn - turn)).toBeGreaterThan(0.1)
  })
})

it('keeps a hand within the usual limits, and draws a picture beyond them no further out', async () => {
  await open(1440, 900)
  const usual = stand().distance
  for (let i = 0; i < 80; i++) await wheel(200)
  expect(frame().distance).toBeCloseTo(usual * 1.5)
  for (let i = 0; i < 80; i++) await wheel(-200)
  expect(frame().distance).toBeCloseTo(usual * 0.38)
  await down()
  await drag(500, -3000)
  expect(frame().polar).toBeCloseTo(1.36)
  await drag(500, 6000)
  expect(frame().polar).toBeCloseTo(0.12)
  await up()

  await tell(recentre)
  await tell(() => lookWide(true))
  settle()
  await tell(() => lookWide(false))
  const { distance } = frame()
  await wheel(200)
  expect(frame().distance).toBeCloseTo(distance)
})

it('keeps the zoom of a hand when the sheet on a phone opens or folds, without a jump', async () => {
  await open(390, 844)
  await tell(() => useBoard.setState({ covered: 160 }))
  settle()
  const usual = stand().distance
  await wheel(-300)
  const share = frame().distance / usual
  await tell(() => useBoard.setState({ covered: 440 }))
  expect(stand().distance).toBeCloseTo(usual * share)
  glides()
  const zoomed = stand()
  await tell(recentre)
  settle()
  expect(zoomed.distance / stand().distance).toBeCloseTo(share, 2)
})

it('keeps the angle and the zoom of a hand when the window changes', async () => {
  await open(1440, 900)
  const usual = stand().distance
  await wheel(-300)
  const before = frame()
  await resize(1000, 900)
  const after = frame()
  await tell(recentre)
  settle()
  expect(after.distance / stand().distance).toBeCloseTo(before.distance / usual, 2)
  expect(after.turn).toBeCloseTo(before.turn)
})

it('keeps the angle and the zoom of a hand when the window changes while they are away', async () => {
  await open(1440, 900)
  const usual = stand().distance
  await wheel(-300)
  const before = frame()
  await tell(travel)
  await resize(1000, 900)
  abroad()
  loan.lent = false
  await tell(() => director.leave('place'))
  const after = frame()
  await tell(recentre)
  settle()
  expect(after.distance / stand().distance).toBeCloseTo(before.distance / usual, 2)
})

it('goes at once where less movement was asked for', async () => {
  await open(1440, 900)
  useSettings.setState({ reducedMotion: true })
  await tell(() => lookWide(true))
  const { distance } = frame()
  settle(3)
  expect(stand().distance).toBeCloseTo(distance)
})
