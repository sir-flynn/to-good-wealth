import { Quaternion, Vector3, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetDots } from '../../settings/fewerDots'
import { emptyGlobe, emptyOuting, seatedCamera } from './fixtures'
import { type BoardSide, Journey } from './journey'
import { atOnce } from './pieces'
import { boardAt, JOIN, type Outing, type Showings } from './outing'
import type { Stage } from './schedule'

/** What the blend lays over each picture, and how strongly: the graphics card itself is tried in tools/flight.mjs. */
const laid = vi.hoisted(() => [] as number[])
vi.mock('./still', () => ({ keepStill: () => ({ dispose() {} }) }))
vi.mock('../../scene/stage/Showing', () => ({ Showing: class { lay(_: unknown, __: unknown, share: number) { laid.push(share) } dispose() {} } }))

const STEP = 1 / 60
const CENTRE = new Vector3(0, 0.806, 1.12)
const gl = { domElement: { width: 1440, height: 900 } } as unknown as WebGLRenderer
let board: BoardSide & { evening: ReturnType<typeof vi.fn>; pins: ReturnType<typeof vi.fn>; refresh: ReturnType<typeof vi.fn> }
let shown: Showings[]
let outing: Outing
let stages: Stage[]
let journey: Journey
let boardPictures: number
let still: boolean

beforeEach(() => {
  board = {
    camera: seatedCamera(), centre: CENTRE, radius: 0.65, globe: { ...emptyGlobe(), fit: vi.fn() },
    look: () => ({ exposure: 1.8, finish: { contrast: 0.55, cinema: false }, keyFrom: new Vector3(0, 1, 0) }), evening: vi.fn(), pins: vi.fn(), refresh: vi.fn(), still: () => still,
  } as unknown as typeof board
  shown = []
  stages = []
  boardPictures = 0
  still = false
  laid.length = 0
  outing = emptyOuting(shown)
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

describe('for somebody who wants less movement', () => {
  const pictures = (seconds: number) => {
    const before = shown.length
    for (let t = 0; t < seconds; t += STEP) {
      journey.step(STEP)
      journey.draw(gl, STEP, () => { boardPictures++ })
    }
    return shown.slice(before)
  }

  it('holds the water, the horses and the crowd still, and draws the place again only for something else', () => {
    still = true
    journey.welcome(outing)
    run(() => journey.stage === 'there')
    expect(new Set(shown.map(({ clock }) => clock))).toEqual(new Set([0]))
    expect(shown.at(-1)!.seconds).toBeGreaterThan(5) // trees still come and go with the camera
    pictures(2)
    boardPictures = 0
    const quiet = pictures(9).length
    expect(quiet).toBe(boardPictures) // only where the board was drawn under it, so that the card forgets neither
    expect(quiet).toBeLessThan(8)

    outing.place.viewOf = () => ({ eye: new Vector3(10, 3, 90), at: new Vector3(0, 10, 0), fov: 60 }) // the phone is turned
    journey.resize()
    expect(pictures(0.5).length).toBeGreaterThan(25)
    pictures(2)
    still = false
    const again = pictures(1)
    expect(again.length).toBeGreaterThan(55)
    expect(again.at(-1)!.clock).toBeGreaterThan(0.9)
    still = true
    pictures(3)
    expect(shown.at(-1)!.clock).toBeCloseTo(again.at(-1)!.clock)
    journey.goHome()
    expect(pictures(1).length).toBeGreaterThan(55)
  })

  it('draws a picture that rests anew once every dot has come back', () => {
    still = true
    journey.welcome(outing)
    run(() => journey.stage === 'there')
    pictures(3)
    forgetDots()
    expect(pictures(0.5).length).toBeGreaterThan(25)
    expect(pictures(4).length).toBeLessThan(120)
    journey.end()
  })

  it('draws every picture for everybody else, with a clock that runs', () => {
    journey.welcome(outing)
    run(() => journey.stage === 'there')
    const seen = pictures(5)
    expect(seen.length).toBeGreaterThan(295)
    expect(seen.at(-1)!.clock - seen[0].clock).toBeCloseTo(5, 1)
  })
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

it('is there at once when somebody skips the way, and the picture fades across in 0.4 s', () => {
  journey.welcome(outing)
  run(() => journey.share > 0.3)
  journey.arrive()
  run(() => journey.stage === 'there', 0.05)
  expect(journey.share).toBe(1)
  run(() => !journey.moving, 1)
  expect(laid.length * STEP).toBeCloseTo(0.4, 1)
  expect(laid[0]).toBeGreaterThan(0.9)
  expect(laid.at(-1)).toBeLessThan(0.1)
  expect(laid).toEqual(laid.toSorted((a, b) => b - a))
})

it('is home at once in the same way, and over once the picture has faded', () => {
  const before = pose()
  journey.welcome(outing)
  run(() => journey.stage === 'there')
  journey.goHome()
  run(() => journey.share < 0.8)
  journey.arrive()
  expect(run(() => journey.done, 1)).toBeCloseTo(0.4, 1)
  journey.end()
  expect(pose()).toEqual(before)
})

it('cannot be skipped while it stands at the board or at the place', () => {
  journey.arrive()
  expect(() => run(() => journey.stage !== 'turning', 1)).toThrow()
  journey.welcome(outing)
  run(() => journey.stage === 'there')
  journey.arrive()
  expect(() => run(() => journey.stage !== 'there', 1)).toThrow()
  expect(laid).toEqual([])
})

it('is home soon when it is called again on the way, without a jump', () => {
  journey.welcome(outing)
  run(() => journey.stage === 'there')
  journey.goHome()
  run(() => journey.share < 0.9)
  const left = shown.at(-1)!.look.left
  journey.goHome(1.5)
  journey.step(STEP)
  journey.draw(gl, STEP, () => {})
  expect(Math.abs(Math.log(shown.at(-1)!.look.left / left))).toBeLessThan(0.5)
  expect(run(() => journey.done, 2)).toBeLessThan(1.6)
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

describe('with a cliff behind somebody who has turned round', () => {
  const cliff = (_: number, z: number) => (z < -24 ? 400 : 0)
  beforeEach(() => {
    outing = emptyOuting(shown)
    Object.assign(outing.place, { viewOf: () => ({ eye: new Vector3(0, 2, 22), at: new Vector3(0, 8, 0), fov: 48 }), groundAt: cliff })
    Object.assign(outing.place.hand, { away: [10, 60], over: { roofAt: () => null, beyond: 1e3 } })
    journey.welcome(outing)
    run(() => journey.stage === 'there')
    journey['looker']!.turn(179, 0)
    run(() => !journey.moving)
  })
  /** How far the camera goes in each picture, from where it stood before, beside how far it is from what it looks at. */
  const jumps = () => shown.map(({ look }, i) => (i ? look.eye.clone().add(look.at).distanceTo(shown[i - 1].look.eye.clone().add(shown[i - 1].look.at)) / look.left : 0))

  it('turns clear of it before the way home begins, and goes through nothing', () => {
    shown.length = 0
    journey.goHome()
    expect(journey['turning']).not.toBeNull()
    expect([journey.stage, journey.moving]).toEqual(['home', true])
    const took = run(() => journey.done)
    expect(took).toBeCloseTo(8, 0)
    expect(stages).toEqual(['turning', 'out', 'there', 'home', 'over'])
    for (const { look } of shown.filter(({ look }) => look.left < 9000)) {
      const { x, y, z } = look.eye.clone().add(look.at)
      expect(y, `${z}`).toBeGreaterThan(cliff(x, z))
    }
    expect(Math.max(...jumps())).toBeLessThan(0.2)
  })

  describe('on a slow processor', () => {
    let clock: number
    beforeEach(() => {
      clock = 0
      vi.spyOn(performance, 'now').mockImplementation(() => clock)
      const ground = (x: number, z: number) => { clock += 0.01; return cliff(x, z) } // as long in all as beside a wall at the heaviest place, at a quarter of the speed
      Object.assign(journey['looker']!, { ground })
      run(() => !journey.moving)
    })
    afterEach(() => { vi.restoreAllMocks() })
    const picture = () => {
      const before = clock
      journey.step(STEP)
      const took = clock - before
      journey.draw(gl, STEP, () => {})
      return took
    }

    it('works out the way home a little in each picture, and comes to the same way', () => {
      const before = clock
      const { back, path } = atOnce(journey['wayHome']())
      expect(back).toBeGreaterThan(0)
      expect(clock - before).toBeGreaterThan(40)
      const stood = shown.at(-1)!.look
      journey.goHome()
      const took: number[] = []
      while (journey['turning']) {
        took.push(picture())
        if (journey['turning'] && !journey['turning']['turning']) expect(shown.at(-1)!.look.eye.distanceTo(stood.eye)).toBeLessThan(0.1) // nobody sees anything of it
        expect([journey.stage, journey.moving]).toEqual(['home', true])
      }
      expect(Math.max(...took)).toBeLessThan(4)
      expect(journey['path']!.span).toBe(path.span)
      for (const share of [0, 0.3, 0.8, 0.95, 1]) expect(journey['path']!.at(share)).toEqual(path.at(share))
      expect(took.length * STEP + run(() => journey.done)).toBeCloseTo(8, 0)
    })

    it.each(['as it is worked out', 'as they turn round'])('finds the way anew when the phone is turned %s, and goes through nothing', when => {
      journey.goHome()
      picture()
      if (when === 'as they turn round') while (!journey['turning']!['turning']) picture()
      for (let i = 0; i < 20; i++) picture()
      expect(journey['turning']).not.toBeNull()
      shown.length = 0
      Object.assign(gl.domElement, { width: 900, height: 1440 })
      journey.resize()
      run(() => journey.done)
      for (const { look } of shown) expect(look.lens.aspect).toBe(0.625)
      Object.assign(gl.domElement, { width: 1440, height: 900 })
      for (const { look } of shown.filter(({ look }) => look.left < 9000)) {
        const { x, y, z } = look.eye.clone().add(look.at)
        expect(y, `${z}`).toBeGreaterThan(cliff(x, z))
      }
      expect(Math.max(...jumps())).toBeLessThan(0.2)
    })

    it('is home soon for somebody who is called, or skips the way, while it is worked out', () => {
      journey.goHome()
      picture()
      journey.goHome(1.5)
      expect(run(() => journey.done)).toBeLessThan(2.4)
    })

    it('needs no way at all for somebody who skips it', () => {
      journey.goHome()
      picture()
      const before = clock
      journey.arrive()
      expect(run(() => journey.done, 1)).toBeLessThan(0.6)
      expect(clock - before).toBeLessThan(4)
    })

    it('leaves the board as it was when it ends in the middle of the work', () => {
      journey.goHome()
      picture()
      journey.dropped()
      journey.end()
      expect(journey.done).toBe(true)
      expect(board.camera.position.toArray()).toEqual([-8, 8, 20])
    })
  })

  it('is home in time when it is called, and may skip the turn with the way', () => {
    journey.goHome(1.5)
    expect(journey['turning']).not.toBeNull()
    expect(run(() => journey.done)).toBeLessThan(1.7)
  })

  it('may skip the turn with the way', () => {
    journey.goHome()
    run(() => true)
    shown.length = 0
    journey.arrive()
    expect(run(() => journey.done, 1)).toBeLessThan(0.6)
  })
})
