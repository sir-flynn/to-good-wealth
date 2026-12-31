import { Group, Mesh, PerspectiveCamera, Quaternion, Vector3, type WebGLRenderer } from 'three'
import { beforeEach, expect, it, vi } from 'vitest'
import { type BoardSide, Journey } from './journey'
import { boardAt, JOIN, type Outing, type Showings } from './outing'
import type { Stage } from './schedule'

const STEP = 1 / 60
const CENTRE = new Vector3(0, 0.806, 1.12)
const gl = { domElement: { width: 1440, height: 900 } } as unknown as WebGLRenderer
let board: BoardSide & { evening: ReturnType<typeof vi.fn>; pins: ReturnType<typeof vi.fn>; refresh: ReturnType<typeof vi.fn> }
let shown: Showings[]
let outing: Outing
let stages: Stage[]
let journey: Journey
let boardPictures: number

beforeEach(() => {
  const camera = new PerspectiveCamera(35, 1.6, 0.5, 3000)
  camera.position.set(-8, 8, 20)
  camera.lookAt(0, 0, -1.5)
  camera.setViewOffset(1440, 900, -72, -27, 1440, 900)
  board = {
    camera, centre: CENTRE, radius: 0.65, globe: { turning: new Group(), ball: new Mesh(), stand: new Group(), covers: [], fit: vi.fn() },
    look: () => ({ exposure: 1.8, finish: { contrast: 0.55, cinema: false }, keyFrom: new Vector3(0, 1, 0) }), evening: vi.fn(), pins: vi.fn(), refresh: vi.fn(),
  } as unknown as typeof board
  shown = []
  stages = []
  boardPictures = 0
  outing = {
    place: { door: { eye: new Vector3(24, 3.4, 131), at: new Vector3(-6, 14, 55), fov: 48 }, hand: { round: [-180, 180], up: [1, 60], away: [20, 400], within: [[-90, 0, -90], [90, 30, 90]], above: 2 }, groundAt: () => 0 },
    setSize: vi.fn(), draw: (now: Showings) => { shown.push(now); if (boardAt(now.look.left).shown) now.drawBoard(boardAt(now.look.left).ball) },
  } as unknown as Outing
  const canvas = Object.assign(new EventTarget(), { clientHeight: 900 }) as unknown as HTMLCanvasElement
  vi.stubGlobal('addEventListener', vi.fn())
  journey = new Journey(gl, { board, spot: { lat: 56.28, lng: -3.75, turn: 1.4 }, canvas, onStage: stage => stages.push(stage) })
})

function run(until: () => boolean, most = 40) {
  for (let t = 0; t < most; t += STEP) {
    journey.step(STEP)
    journey.draw(gl, STEP, () => { boardPictures++ })
    if (until()) return t
  }
  throw new Error('It never happened')
}
const pose = () => {
  const { position, quaternion, fov, near, far, view } = board.camera
  return { position: position.toArray(), quaternion: quaternion.toArray(), fov, near, far, view: view && [view.offsetX / view.fullWidth, view.offsetY / view.fullHeight].map(value => +value.toFixed(9)) }
}

it('goes from the board to the place and home, and leaves the board as it found it', () => {
  const before = pose()
  journey.welcome(outing)
  run(() => journey.stage === 'there')
  expect(journey.moving).toBe(false)
  journey.goHome()
  run(() => journey.done)
  journey.end()
  expect(stages).toEqual(['turning', 'out', 'there', 'home', 'over'])
  expect(pose()).toEqual(before)
  expect(board.globe.ball.visible).toBe(true)
  expect(board.evening).toHaveBeenLastCalledWith(0)
  expect(board.pins).toHaveBeenLastCalledWith(1)
  expect(board.refresh).toHaveBeenLastCalledWith(true, true)
})

it('waits at the board, at rest, until the place is ready', () => {
  expect(() => run(() => journey.stage !== 'turning', 10)).toThrow()
  expect(journey.moving).toBe(false)
  expect(boardPictures).toBeGreaterThan(500)
  journey.welcome(outing)
  journey.step(STEP)
  expect(journey.stage).toBe('out')
})

it('draws the board while it can be seen, without its ball once the planet covers that, and never in between', () => {
  journey.welcome(outing)
  run(() => journey.stage === 'there')
  for (const { look } of shown) expect(boardAt(look.left)).toEqual({ shown: look.left > JOIN.boardEnds, ball: look.left >= JOIN.planet[1] })
  const seen = shown.map(({ look }) => look.left)
  expect(seen.some(left => left < JOIN.planet[0] && left > JOIN.planet[1])).toBe(true)
  expect(seen.some(left => left < JOIN.place[0] && left > JOIN.place[1])).toBe(true)
})

it('takes the first reflection afresh each time the board comes back into view', () => {
  journey.welcome(outing)
  run(() => journey.stage === 'there')
  journey.goHome()
  const reflected: boolean[] = [] // for each picture with the board in it
  while (!journey.done) {
    journey.step(STEP)
    const { lastCall } = board.refresh.mock
    journey.draw(gl, STEP, () => { reflected.push(lastCall![0]) })
  }
  expect(reflected[0]).toBe(true)
  expect(reflected.filter(Boolean).length).toBeLessThan(reflected.length)
})

it('has the board drawn now and then behind a place, so that the way home does not begin with a wait', () => {
  journey.welcome(outing)
  run(() => journey.stage === 'there')
  boardPictures = 0
  for (let t = 0; t < 10; t += STEP) {
    journey.step(STEP)
    journey.draw(gl, STEP, () => { boardPictures++ })
  }
  expect(boardPictures).toBeGreaterThanOrEqual(5)
  expect(boardPictures).toBeLessThan(10)
})

it('goes home from wherever it is when it is called, without a jump', () => {
  journey.welcome(outing)
  run(() => journey.share > 0.4)
  const left = shown.at(-1)!.look.left
  journey.goHome(1.5)
  journey.step(STEP)
  journey.draw(gl, STEP, () => {})
  expect(Math.abs(Math.log(shown.at(-1)!.look.left / left))).toBeLessThan(0.2)
  expect(run(() => journey.done)).toBeLessThan(1.6)
})

it('is over at once when it cannot be drawn', () => {
  journey.welcome(outing)
  run(() => journey.share > 0.4)
  journey.dropped()
  expect(journey.done).toBe(true)
  journey.end()
  expect(board.camera.position.toArray()).toEqual([-8, 8, 20])
})

it('turns the globe until the place faces the camera', () => {
  const start = new Quaternion().copy(board.globe.turning.quaternion)
  run(() => journey.stage === 'turning' && !journey.moving)
  expect(board.globe.turning.quaternion.angleTo(start)).toBeGreaterThan(0.1)
  expect(board.globe.fit).not.toHaveBeenCalled()
})
