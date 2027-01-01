import { act, advance, createRoot, type ReconcilerRoot } from '@react-three/fiber'
import { PerspectiveCamera, Vector3, type WebGLRenderer } from 'three'
import type { OrbitControls } from 'three-stdlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { useSettings } from '../../settings/store'
import { DREAM_PLOTS } from '../layout'
import { callOff, departed, hasCome, lookAt, lookBack, lookClosely, lookWide, recentre, showable, thrownInstantly, useBoard } from '../store'
import type { Grounds } from '../town/beacon/grounds'
import { CameraCoach } from '../town/Coach'
import { CameraRig } from './CameraRig'
import { director } from './director'
import { FOV } from './framing'
import type { Screen } from './insets'
import { loan } from './loan'

// One press is one movement. These follow the camera in every picture from a press to where it comes to rest.

const upright = vi.hoisted(() => {
  const upright = { matches: false, roomy: true }
  const never = { addEventListener() {}, removeEventListener() {} }
  globalThis.matchMedia = ((query: string) => ({ ...never, get matches() { return query.includes('portrait') ? upright.matches : query.includes('height') ? upright.roomy && !upright.matches : query.includes('min') && !upright.matches } })) as unknown as typeof matchMedia
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  return upright
})

class Page extends EventTarget {
  style = {}
  clientHeight = 900
  ownerDocument = new EventTarget()
  setPointerCapture() {}
  releasePointerCapture() {}
}

const FRAME = 1 / 60
let page: Page
let root: ReconcilerRoot<HTMLCanvasElement>
let camera: PerspectiveCamera
let controls: OrbitControls
let coach: CameraCoach | null
let time = 0

const tell = (what: () => void) => act(async () => what())
const pointer = (type: string, on: EventTarget, at: object) => act(async () => { on.dispatchEvent(Object.assign(new Event(type), { pointerType: 'mouse', pointerId: 1, button: 0, clientX: 500, clientY: 400, ...at })) })
/** A press on the picture itself, as when a dream or the house is pressed where it stands. */
const onPicture = async () => {
  await pointer('pointerdown', page, {})
  await pointer('pointerup', page.ownerDocument, {})
}
const wheel = () => pointer('wheel', page, { deltaY: -100 })

const resize = (width: number, height: number) => act(async () => {
  const gl = { render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, xr: { addEventListener() {}, removeEventListener() {} }, shadowMap: {}, domElement: page } as unknown as WebGLRenderer
  await root.configure({ gl, camera, frameloop: 'never', dpr: 1, size: { width, height, top: 0, left: 0 } })
})

async function open(width: number, height: number, screen: Screen = 'game', canvas = height) {
  Object.assign(upright, { matches: height > width, roomy: height >= 560 })
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  page = new Page()
  camera = new PerspectiveCamera(FOV, width / canvas, 0.5, 3000)
  camera.position.set(-8, 10, 18)
  root = createRoot(page as unknown as HTMLCanvasElement)
  await resize(width, canvas)
  let scene!: ReturnType<typeof root.render>
  await tell(() => { scene = root.render(<CameraRig screen={screen} />) })
  controls = scene.getState().controls as unknown as OrbitControls
  rest()
}

interface Seen { at: Vector3; aim: Vector3; subject: string }
const subject = () => { const { viewing, house, wide } = useBoard.getState(); return viewing ? `${viewing.dreamId} on ${viewing.plot}` : house ? 'house' : wide ? 'bay' : 'board' }
function picture(): Seen {
  time += FRAME
  advance(time)
  coach?.step(FRAME, false)
  return { at: camera.position.clone(), aim: controls.target.clone(), subject: subject() }
}
const watch = (seconds: number) => Array.from({ length: Math.round(seconds / FRAME) }, picture)
const rest = () => watch(12)

/**
 * From the first picture on, and with no stop on the way: in each picture the camera and what it looks at come nearer to where they end, and after
 * any half second they have left behind a good share of what was still to go.
 */
function goesOnce(before: Seen, seen: Seen[], drift = 0.05) {
  const last = seen.at(-1)!
  for (const what of ['at', 'aim'] as const) {
    const left = [before, ...seen].map((each) => each[what].distanceTo(last[what]))
    const whole = left[0]
    if (whole < 1) continue
    left.slice(1).forEach((now, i) => { if (left[i] > whole * 0.05) expect(now, `${what}, picture ${i}`).toBeLessThanOrEqual(left[i] + drift * FRAME) })
    const every = Math.round(0.5 / FRAME)
    for (let i = 0; i + every < left.length && left[i] > whole * 0.05; i += 6) expect(left[i + every], `${what}, ${(i * FRAME).toFixed(1)} s`).toBeLessThan(left[i] * 0.8)
  }
}
/** What the camera was sent to look at, each once for as long as it stayed. */
const goals = (seen: Seen[]) => seen.map(({ subject }) => subject).filter((each, i, all) => each !== all[i - 1])

beforeEach(() => {
  time = 0
  coach = null
  useSettings.setState({ reducedMotion: false })
  useBoard.setState({ picture: 'drawn' })
  vi.spyOn(performance, 'now').mockImplementation(() => time * 1000)
})
afterEach(async () => {
  loan.lent = false
  showable.current = null
  await tell(() => {
    callOff()
    director.leave('board', 'dream', 'house', 'town', 'place')
    useBoard.setState({ viewing: null, cover: null, moving: [], alone: false, picture: 'loading' })
    useGame.setState({ state: null })
  })
  await tell(() => root.unmount())
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const WINDOWS = [[1368, 912], [1366, 768], [1920, 1080], [390, 844], [320, 568], [844, 390]] as const
const ASKS: Record<string, { from?: () => void; press: () => void; to: string }> = {
  'a dream from the board': { press: () => lookAt('lake-cabin'), to: 'lake-cabin on 1' },
  'a dream from another': { from: () => lookAt('starbonne'), press: () => lookAt('lake-cabin'), to: 'lake-cabin on 1' },
  'a dream from the whole bay': { from: () => lookWide(true), press: () => lookAt('lake-cabin'), to: 'lake-cabin on 1' },
  'the house': { press: () => lookAt('house'), to: 'house' },
  'the whole bay': { press: () => lookWide(true), to: 'bay' },
  'the whole bay from a dream': { from: () => lookAt('lake-cabin'), press: () => lookWide(true), to: 'bay' },
  'back to the board from a dream': { from: () => lookAt('lake-cabin'), press: () => { lookBack(); lookWide(false) }, to: 'board' },
  'back to the board from the bay': { from: () => lookWide(true), press: () => lookWide(false), to: 'board' },
  'the globe, for a flight, from a dream': { from: () => lookAt('lake-cabin'), press: () => { director.ask({ kind: 'place', placeId: 'barn' }, 'asked'); recentre() }, to: 'board' },
  'the board again': { from: () => lookAt('house'), press: recentre, to: 'board' },
}

describe.each(WINDOWS)('in a window of %d by %d', (width, height) => {
  it.each(Object.entries(ASKS).flatMap(([name, ask]) => (['a button', 'the picture itself', 'a button just after the wheel'] as const).map((how) => [name, how, ask] as const)))('goes once to %s, pressed on %s', async (_, how, { from, press, to }) => {
    await open(width, height)
    if (from) {
      await tell(from)
      rest()
    }
    if (how === 'the picture itself') await onPicture()
    if (how === 'a button just after the wheel') await wheel()
    const before = picture()
    await tell(press)
    const seen = rest()
    expect(goals(seen)).toEqual([to])
    goesOnce(before, seen)
  })
})

describe('a dream whose model is not there yet', () => {
  let there: boolean
  beforeEach(() => {
    there = false
    showable.current = () => there
  })
  const come = () => tell(() => { there = true; hasCome() })

  it.each([['a card', () => lookAt('lake-cabin')], ['the lobby', () => lookClosely('lake-cabin')]] as const)('is waited for without a movement, and then gone to once, from %s', async (where, press) => {
    await open(1368, 912, where === 'the lobby' ? 'lobby' : 'game')
    const before = picture()
    await tell(press)
    const waits = watch(3)
    expect(useBoard.getState()).toMatchObject({ coming: 'lake-cabin', alone: false, viewing: null })
    expect(goals(waits)).toEqual(['board'])
    expect(waits.at(-1)!.aim.distanceTo(before.aim)).toBeLessThan(0.01)
    await come()
    expect(useBoard.getState()).toMatchObject({ coming: null, alone: where === 'the lobby' })
    const seen = watch(8)
    expect(goals(seen)).toEqual(['lake-cabin on 1'])
    goesOnce(waits.at(-1)!, seen, 1) // in the lobby it drifts to and fro
  })

  it.each<[string, () => void]>([
    ['it is pressed again', () => lookAt('lake-cabin')], ['the board is asked for', recentre], ['the house is', () => lookAt('house')],
    ['the whole bay is', () => lookWide(true)], ['a town is', () => { director.ask({ kind: 'town', playerId: 'bea' }, 'asked') }], ['a place is', () => { director.ask({ kind: 'place', placeId: 'barn' }, 'asked') }],
  ])('is not gone to any more once %s', async (_, instead) => {
    await open(1368, 912)
    await tell(() => lookAt('lake-cabin'))
    await tell(instead)
    expect(useBoard.getState().coming).toBeNull()
    await come()
    expect(useBoard.getState().viewing).toBeNull()
  })

  it.each([['their own dice are thrown', () => departed('ada')], ['they are thrown at once', () => thrownInstantly('ada')]])('is not gone to any more once %s', async (_, thrown) => {
    await open(1368, 912)
    await tell(() => { useGame.setState({ myId: 'ada' }); lookAt('lake-cabin') })
    await tell(thrown)
    await come()
    expect(useBoard.getState().viewing).toBeNull()
    await tell(() => useGame.setState({ myId: null }))
  })

  it('is not gone to half a minute later, or from under something that was opened meanwhile', async () => {
    await open(1368, 912, 'lobby')
    vi.useFakeTimers()
    lookClosely('lake-cabin')
    vi.advanceTimersByTime(31_000)
    vi.useRealTimers()
    expect(useBoard.getState().coming).toBeNull()
    await tell(() => lookClosely('lake-cabin'))
    vi.stubGlobal('document', { querySelector: () => ({}) })
    await come()
    expect(useBoard.getState()).toMatchObject({ coming: null, alone: false, viewing: null })
  })

  it('is gone to once when it comes while a hand turns the board', async () => {
    await open(1368, 912)
    await tell(() => lookAt('lake-cabin'))
    await pointer('pointerdown', page, {})
    await pointer('pointermove', page.ownerDocument, { clientX: 560 })
    await come()
    const held = picture()
    await pointer('pointerup', page.ownerDocument, {})
    goesOnce(held, rest())
  })

  it('is given up for, and gone to all the same, when there will be no picture', async () => {
    await open(1368, 912)
    await tell(() => lookClosely('lake-cabin'))
    await tell(() => useBoard.setState({ picture: 'failed' }))
    expect(useBoard.getState()).toMatchObject({ coming: null, alone: true })
  })

  it('goes to the plot that the server has given it by then, and to no other before', async () => {
    const seats = (...ids: string[]) => ({ outer: Array.from({ length: 48 }, (_, i) => ({ dreamId: ids[i] })) }) as unknown as GameState
    await open(1368, 912, 'lobby')
    await tell(() => useGame.setState({ state: seats() }))
    await tell(() => lookClosely('photo-safari'))
    watch(0.5)
    const { DREAM_SPACES } = await import('../spaces')
    const ids: string[] = []
    ids[DREAM_SPACES[3]] = 'photo-safari'
    await tell(() => useGame.setState({ state: seats(...ids) }))
    await come()
    const seen = watch(8)
    expect(goals(seen)).toEqual(['photo-safari on 3'])
    expect(seen.at(-1)!.aim.distanceTo(new Vector3(...DREAM_PLOTS[3].position))).toBeLessThan(1.5)
  })
})

it.each([[390, 844, 219], [844, 390, 195]])('waits on a phone of %d by %d until the papers have made room, and then goes once', async (width, height, canvas) => {
  await open(width, height, 'lobby', canvas)
  const before = picture()
  await tell(() => lookClosely('lake-cabin'))
  const folding = watch(0.3)
  expect(folding.at(-1)!.at.distanceTo(before.at)).toBeLessThan(0.01)
  await resize(width, height)
  goesOnce(folding.at(-1)!, watch(8), 1)
})

it('does not wait for ever for room that does not come', async () => {
  await open(390, 844, 'lobby', 219)
  const before = picture()
  await tell(() => lookClosely('lake-cabin'))
  expect(watch(4).at(-1)!.aim.distanceTo(before.aim)).toBeGreaterThan(5)
})

describe('a town', () => {
  const ISLAND = { at: new Vector3(-26, 0, -11.5), turn: 1.15, reach: 5.5, high: 3 }
  const ground: Grounds = { island: () => ISLAND, block: () => null, piece: () => null }
  /** As TownLife has it: it goes, and home again once something else is asked for. */
  const go = () => {
    director.ask({ kind: 'town', playerId: 'bea' }, 'asked')
    coach!.go({ playerId: 'bea', block: null, manner: 'back', why: 'asked' }, false)
  }
  const home = () => coach!.goHome({ hurry: false, jump: false, pauses: false })

  it.each<[string, () => void, () => void, string]>([
    ['to the board, for somebody who came from the whole bay', () => lookWide(true), () => director.leave('town'), 'board'],
    ['to a dream, for somebody who came from the board', () => {}, () => lookAt('lake-cabin'), 'lake-cabin on 1'],
    ['to the whole bay, for somebody who came from a dream', () => lookAt('starbonne'), () => lookWide(true), 'bay'],
    ['to the house', () => {}, () => lookAt('house'), 'house'],
  ])('is left in one movement %s', async (_, from, press, to) => {
    await open(1368, 912)
    coach = new CameraCoach(camera, () => controls, ground)
    Object.assign(coach.room, { width: 1368, height: 912 })
    await tell(from)
    rest()
    await tell(go)
    watch(4)
    await tell(press)
    home()
    const flight = watch(1.35)
    expect(coach.isOut).toBe(false)
    const after = rest()
    expect(goals([...flight, ...after])).toEqual([to])
    expect(after.at(-1)!.at.distanceTo(flight.at(-1)!.at)).toBeLessThan(0.2) // it has come home to just where it is wanted
    expect(after[0].at.distanceTo(flight.at(-1)!.at)).toBeLessThan(0.05)
  })

  it.each(['glide', 'back'] as const)('is left without a jump, and for what is asked for on the way home too: %s', async (manner) => {
    await open(1368, 912)
    coach = new CameraCoach(camera, () => controls, ground)
    Object.assign(coach.room, { width: 1368, height: 912 })
    director.ask({ kind: 'town', playerId: 'bea' }, 'asked')
    coach.go({ playerId: 'bea', block: null, manner, why: 'asked' }, false)
    watch(3)
    await tell(() => lookAt('lake-cabin'))
    const seen = [picture()]
    home()
    seen.push(...watch(0.5))
    await tell(() => lookAt('house'))
    seen.push(...watch(1.35))
    expect(coach.isOut).toBe(false)
    const [arrived, last] = [seen.at(-1)!, rest().at(-1)!]
    expect(last.at.distanceTo(arrived.at)).toBeLessThan(0.2)
    expect(Math.max(...seen.slice(1).map((each, i) => each.at.distanceTo(seen[i].at)))).toBeLessThan(1.5)
  })
})
