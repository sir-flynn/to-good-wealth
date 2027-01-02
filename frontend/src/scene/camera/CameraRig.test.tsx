import { act, advance, createRoot, type ReconcilerRoot } from '@react-three/fiber'
import { PerspectiveCamera, Vector3, type WebGLRenderer } from 'three'
import type { OrbitControls } from 'three-stdlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettings } from '../../settings/store'
import { endRoom, useCeremony } from '../honours/room'
import { live } from '../pieces/live'
import { pathPose } from '../pieces/travel'
import { departed, lookAlone, lookAt, lookWide, recentre, useBoard, view } from '../store'
import { CameraRig } from './CameraRig'
import { TurnKeys } from './TurnKeys'
import { director } from './director'
import { FOV, houseReach } from './framing'
import type { Screen } from './insets'
import { loan } from './loan'

const upright = vi.hoisted(() => {
  const upright = { matches: false, roomy: true }
  const never = { addEventListener() {}, removeEventListener() {} }
  globalThis.matchMedia = ((query: string) => ({ ...never, get matches() { return query.includes('portrait') ? upright.matches : query.includes('height') ? upright.roomy && !upright.matches : query.includes('min') && !upright.matches } })) as unknown as typeof matchMedia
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
  Object.assign(upright, { matches: height > width, roomy: height >= 560 })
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
  house: () => { if (!useBoard.getState().house) lookAt('house') },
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
  loan.lent = live.travelling = false
  await tell(() => {
    director.leave('board', 'dream', 'house', 'town', 'place')
    useBoard.setState({ viewing: null, cover: null, moving: [], alone: false })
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
  await tell(() => useBoard.setState({ cover: { top: 60, right: 0, bottom: 160, left: 0 } }))
  settle()
  const usual = stand().distance
  await wheel(-300)
  const share = frame().distance / usual
  await tell(() => useBoard.setState({ cover: { top: 60, right: 0, bottom: 440, left: 0 } }))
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

describe('a piece on its way, in a laptop window', () => {
  const STEPS_A_SECOND = 5
  let at = 0
  /** A picture with the piece a little further on. */
  const walk = () => {
    const { x, y, z } = pathPose('outer', at += STEPS_A_SECOND * FRAME)
    live.travelling = true
    live.position.set(x, y, z)
    return frame()
  }
  const walkFor = (seconds: number) => Array.from({ length: seconds / FRAME }, walk)
  const stop = () => { live.travelling = false }
  const wait = (seconds: number) => Array.from({ length: seconds / FRAME }, frame)
  const seen = () => director.visit?.subject.kind ?? null

  beforeEach(async () => {
    at = 0
    await open(1440, 900)
  })

  it('is gone along with from nearer, all the way round the board, and then the camera eases back to where it was', async () => {
    const usual = stand()
    const spot = camera.position.clone()
    const places = [spot]
    const watched = (draw: () => Stand, seconds: number) => {
      for (let i = 0; i < seconds / FRAME; i++) {
        draw()
        places.push(camera.position.clone())
      }
    }
    watched(walk, 1.5)
    expect(seen()).toBe('piece')
    expect(stand().distance).toBeLessThan(usual.distance * 0.75)
    watched(walk, 5)
    expect(stand().aim.distanceTo(live.position)).toBeLessThan(2.5)
    stop()
    watched(frame, 0.5)
    expect(stand().distance).toBeLessThan(usual.distance * 0.75)
    expect(stand().aim.distanceTo(live.position)).toBeLessThan(0.5)
    watched(frame, 1.7)
    expect(seen()).toBeNull()
    expect(stand().distance).toBeCloseTo(usual.distance, 0)
    watched(frame, 6)
    expect(camera.position.distanceTo(spot)).toBeLessThan(0.1)
    const steps = places.slice(1).map((place, i) => place.clone().sub(places[i]))
    expect(Math.max(...steps.map(step => step.length()))).toBeLessThan(0.4)
    expect(Math.max(...steps.slice(1).map((step, i) => step.distanceTo(steps[i])))).toBeLessThan(0.1) // it sets off and stops gently, too: easing alone would begin with three times that
  })

  it('goes round towards the side that the piece is on', () => {
    live.travelling = true
    const from = (x: number) => { live.position.set(x, 0.2, 0); settle(4); return stand().turn }
    expect(from(5.4) - from(-5.4)).toBeCloseTo(0.6, 1)
  })

  it('is left alone where little movement was asked for, in the wide view and beside a dream', async () => {
    useSettings.setState({ reducedMotion: true })
    const { distance } = stand()
    walkFor(1)
    expect([seen(), stand().distance]).toEqual([null, distance])
    useSettings.setState({ reducedMotion: false })
    for (const look of [() => lookWide(true), () => view('lake-cabin'), () => lookAt('house')]) {
      stop()
      await tell(look)
      settle()
      const before = stand()
      walkFor(1)
      expect(seen()).not.toBe('piece')
      expect(stand().distance).toBeCloseTo(before.distance, 1)
    }
  })

  it.each([['a town', 'town'], ['a dream', 'dream'], ['the house', 'house'], ['the whole bay', 'wide']] as const)('makes way for %s at once, and does not take the camera back', async (_, where) => {
    walkFor(1)
    await tell(GO[where])
    const before = stand()
    walk()
    expect(seen()).not.toBe('piece')
    expect(Math.abs(stand().distance - before.distance)).toBeLessThan(before.distance * 0.15)
    walkFor(1)
    expect(seen()).not.toBe('piece')
  })

  it('makes way for a journey, and is not gone along with until the camera is back', async () => {
    walkFor(1)
    await go('journey')
    walkFor(1)
    expect(seen()).toBe('place')
    loan.lent = false
    await tell(() => director.leave('place'))
    walk()
    expect(seen()).toBe('piece')
  })

  it('is not gone along with while somebody is being honoured, who is seen from the usual place', async () => {
    const { distance } = stand()
    useCeremony.setState({ playerId: 'bea' })
    walkFor(1)
    expect(seen()).toBeNull()
    expect(stand().distance).toBeCloseTo(distance, 1)
    endRoom()
    stop()
    frame()
    walkFor(1)
    expect(seen()).toBe('piece')
  })

  it('lets go for a hand, which keeps its angle while the camera goes back to the usual distance', async () => {
    const usual = stand().distance
    walkFor(1.2)
    const before = stand()
    await down()
    expect(seen()).toBeNull()
    expect(frame().distance).toBeCloseTo(before.distance)
    for (let i = 1; i <= 20; i++) {
      await drag(500 + i * 8, 400)
      walk()
    }
    const { turn } = stand()
    await up()
    stop()
    settle()
    expect(stand().distance).toBeCloseTo(usual, 1)
    expect(stand().turn).toBeCloseTo(turn)
    expect(stand().aim.length()).toBeLessThan(0.1)
    walkFor(1)
    expect([seen(), stand().distance < usual * 0.9]).toEqual([null, false]) // the view is theirs now
    stop()
    await tell(recentre)
    walkFor(1)
    expect(seen()).toBe('piece')
  })

  it('is let go by a press for the rest of its way, but the next one is gone along with again', async () => {
    walkFor(1)
    await down()
    await up()
    walkFor(1)
    expect(seen()).toBeNull()
    stop()
    settle()
    await down() // on a space, to read its name
    await up()
    walkFor(1)
    expect(seen()).toBe('piece')
  })

  it('has the camera go back as soon as the next dice are thrown, and come closer again for the next piece', async () => {
    walkFor(1.5)
    stop()
    const { distance } = frame()
    await tell(() => departed('bea'))
    wait(0.5)
    expect(stand().distance).toBeGreaterThan(distance + 0.5)
    walkFor(1.5)
    expect(seen()).toBe('piece')
    expect(stand().distance).toBeCloseTo(distance, 0)
  })

  it('leaves nothing behind when the window becomes a phone or the game ends', async () => {
    walkFor(1)
    await resize(390, 844)
    upright.matches = true
    await tell(() => { scene = root.render(<CameraRig screen="over" />) })
    walk()
    expect(seen()).toBeNull()
  })
})

it.each([[390, 844], [844, 390]])('goes on following a piece as before in a window of %d by %d', async (width, height) => {
  await open(width, height)
  live.travelling = true
  live.position.set(4, 0.2, 4)
  settle(1)
  expect(director.visit).toBeNull()
})

describe.each(WINDOWS)('a dream looked at by itself in the lobby, in a window of %d by %d', (width, height) => {
  const listeners = new EventTarget()
  const key = (type: string, name: string) => act(async () => { listeners.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { key: name })) })
  beforeEach(async () => {
    vi.stubGlobal('addEventListener', listeners.addEventListener.bind(listeners))
    vi.stubGlobal('removeEventListener', listeners.removeEventListener.bind(listeners))
    vi.stubGlobal('document', { querySelector: () => null })
    await open(width, height, 'lobby')
    await tell(() => { view('lake-cabin'); lookAlone(true) })
    await tell(() => { scene = root.render(<><TurnKeys /><CameraRig screen="lobby" /></>) })
    controls = scene.getState().controls as unknown as OrbitControls
    settle()
  })
  afterEach(async () => {
    await tell(() => { root.render(null) })
    vi.unstubAllGlobals()
  })

  it('is turned and brought closer by a hand, stays so, and is where it was once the panels are back', async () => {
    const before = stand()
    await down()
    for (let i = 1; i <= 10; i++) { await drag(500 + i * 10, 400); frame() }
    await up()
    for (let i = 0; i < 4; i++) await wheel(-300)
    settle()
    expect(Math.abs(stand().turn - before.turn)).toBeGreaterThan(0.2)
    expect(stand().distance).toBeLessThan(before.distance * 0.95)
    await tell(() => lookAlone(false))
    settle()
    expect(useBoard.getState().viewing?.dreamId).toBe('lake-cabin')
    await tell(() => lookAlone(true))
    settle()
    expect(Math.abs(stand().turn - before.turn)).toBeLessThan(0.3) // it drifts a little to and fro when nobody holds it
    expect(stand().distance).toBeCloseTo(before.distance, 1)
  })

  it('is turned by the keyboard within the same limits, and lets go with the key', async () => {
    const before = stand()
    await key('keydown', 'ArrowRight')
    settle(0.5)
    expect(stand().turn - before.turn).toBeCloseTo(0.45, 1)
    await key('keyup', 'ArrowRight')
    const { turn } = stand()
    settle(1)
    expect(stand().turn).toBeCloseTo(turn)
    await key('keydown', '+')
    settle(6)
    await key('keyup', '+')
    expect(stand().distance).toBeCloseTo(before.distance * 0.38, 1)
  })
})

it('comes close enough to look into the house, and is kept out of its walls as it is turned to the side', async () => {
  await open(1440, 900)
  await go('house')
  settle()
  const usual = stand().distance
  await down()
  for (let i = 1; i <= 30; i++) await drag(500 - i * 3, 400) // to the front
  await up()
  for (let i = 0; i < 60; i++) await wheel(-200)
  const near = stand()
  expect(near.distance).toBeLessThan(usual * 0.38)
  await down()
  for (let i = 1; i <= 60; i++) {
    await drag(500 - i * 8, 400)
    frame()
    const eye = camera.position.clone().sub(controls.target)
    expect(eye.length()).toBeGreaterThanOrEqual(houseReach(eye) - 0.05)
  }
  expect(stand().distance).toBeGreaterThan(near.distance)
  await up()
  expect(frame().distance).toBeCloseTo(stand().distance)
})

it.each([[150, 'the dining room'], [90, 'the great wall']])('does not end up inside the house when a phone is turned with the camera close to it, %d degrees round: %s', async (degrees) => {
  await open(390, 844)
  await go('house')
  settle()
  await down()
  for (let i = 0; i < 400 && Math.abs(stand().turn - (degrees * Math.PI) / 180) > 0.03; i++) {
    await drag(500 - i * 4, 400)
    frame()
  }
  await up()
  for (let i = 0; i < 80; i++) await wheel(-200)
  frame()
  const outside = () => {
    const eye = camera.position.clone().sub(controls.target)
    expect(eye.length()).toBeGreaterThanOrEqual(houseReach(eye) - 0.05)
  }
  expect(stand().turn).toBeCloseTo((degrees * Math.PI) / 180, 1)
  outside()
  const { turn } = stand()
  await resize(844, 390)
  for (let i = 0; i < 120; i++) {
    frame()
    outside()
  }
  expect(stand().turn).toBeCloseTo(turn)
})

describe.each(WINDOWS)('a hand that takes hold just after the house was pressed, in a window of %d by %d', (width, height) => {
  it.each([0, 0.1, 0.4, 1])('finds the camera where it is after %d seconds, and never in a wall later', async (seconds) => {
    await open(width, height)
    await go('dream')
    settle()
    await down() // from close to a dream and to one side, where the walls of the house would be further out than the camera
    for (let i = 1; i <= 60 && stand().turn < 2; i++) { await drag(500 - i * 12, 400); frame() }
    await up()
    for (let i = 0; i < 40; i++) await wheel(-200)
    await go('house')
    settle(seconds)
    const before = stand()
    await down()
    expect(stand().distance).toBeCloseTo(before.distance)
    await drag(501, 400)
    expect(Math.abs(frame().distance - before.distance)).toBeLessThan(0.01)
    await up()
    for (let i = 0; i < 80; i++) await wheel(-200)
    settle()
    const eye = camera.position.clone().sub(controls.target)
    expect(eye.length()).toBeGreaterThanOrEqual(houseReach(eye) - 0.05)
  })
})
