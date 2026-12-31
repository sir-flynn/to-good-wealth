import { type InstancedBufferGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { audio } from '../../../audio'
import { game } from '../../../audio/director/fixtures'
import { useGame } from '../../../net/store'
import { LEVELS } from '../../../settings/levels'
import { budgetFor } from '../budget'
import type { Celebration } from '../celebration'
import { perform } from '../shows/perform'
import { still } from '../shows/still'
import { Pace } from './Pace'
import { Stage } from './Stage'

const spot = { ring: 'inner', pos: 3 } as const
const EVERY: Celebration[] = [
  { kind: 'payday', spot, mine: true }, { kind: 'stamp', spot, mine: true }, { kind: 'deal', spot, colour: '#9DB8AE', marked: true, mine: true },
  { kind: 'setback', spot, mine: true }, { kind: 'bell', spot, mine: true }, { kind: 'escape', from: spot, colour: '#9DB8AE', mine: true },
  { kind: 'flashes', spot, mine: true }, { kind: 'legacy', mine: true }, { kind: 'speech', spot, colour: '#9DB8AE', phrases: 6, mine: true },
  { kind: 'dream', dreamId: 'lake-cabin', mine: true }, { kind: 'win', mine: true },
]
const STEP = 1 / 30

function setUp(level: (typeof LEVELS)[number] = 'high') {
  const camera = new PerspectiveCamera(44, 1.6, 0.5, 3000)
  camera.position.set(-8, 10, 18)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const stage = new Stage(camera, budgetFor(level), { bloom: true, reflection: false }, { lamps: { value: 1 }, stars: { value: 0 } })
  Object.assign(stage.outlook, { width: 1440, height: 900 })
  return stage
}

/** Plays until everything is out, and says how long that took. */
function finish(stage: Stage, each = () => {}) {
  let seconds = 0
  for (; stage.group.visible && seconds < 60; seconds += STEP) {
    stage.advance(STEP)
    each()
  }
  return seconds
}

beforeEach(() => { vi.spyOn(audio, 'play').mockImplementation(() => {}) })
afterEach(() => { vi.restoreAllMocks() })

describe('the stage', () => {
  it('draws nothing until there is something to celebrate, and nothing after', () => {
    const stage = setUp()
    expect(stage.group.visible).toBe(false)
    perform(stage, EVERY[1])
    expect(stage.group.visible).toBe(true)
    finish(stage)
    expect(stage.group.visible).toBe(false)
    stage.group.traverse(part => {
      if (part instanceof Mesh && 'instanceCount' in part.geometry) expect((part.geometry as InstancedBufferGeometry).instanceCount).toBe(0)
    })
  })

  it('keeps the frequent moments short and the great ones long', () => {
    const lasts = Object.fromEntries(EVERY.map(celebration => {
      const stage = setUp()
      perform(stage, celebration)
      return [celebration.kind, finish(stage)]
    }))
    for (const kind of ['payday', 'stamp', 'setback']) expect(lasts[kind]).toBeLessThan(2.6)
    for (const kind of ['deal', 'bell']) expect(lasts[kind]).toBeLessThan(3.5)
    expect(lasts.escape).toBeGreaterThan(5)
    expect(lasts.win).toBeGreaterThan(12)
    expect(lasts.win).toBeLessThan(16)
  })

  it.each(LEVELS)('never needs more sparks than there is room for on %s', level => {
    const stage = setUp(level)
    let alive: number[] = []
    let most = 0
    const spark = stage.spark.bind(stage)
    stage.spark = one => { alive.push(stage.now + (one.wait ?? 0) + one.life); spark(one) }
    perform(stage, { kind: 'win', mine: true })
    finish(stage, () => {
      alive = alive.filter(end => end > stage.now)
      most = Math.max(most, alive.length)
    })
    expect(most).toBeLessThanOrEqual(budgetFor(level).room)
  })

  it('opens at most three fireworks or flashbulbs in any second, with everything going on at once', () => {
    const stage = setUp()
    const opened: number[] = []
    const spark = stage.spark.bind(stage)
    stage.spark = one => { if (one.shape === 'glow') opened.push(stage.now + (one.wait ?? 0)); spark(one) }
    for (const celebration of EVERY) perform(stage, celebration)
    finish(stage)
    const moments = [...new Set(opened)] // a flashbulb is two lights in one
    expect(moments.length).toBeGreaterThan(15)
    for (const from of moments) expect(moments.filter(at => at >= from && at < from + 1).length).toBeLessThanOrEqual(3)
  })

  it.each([true, false])('sets off at most two flashbulbs in any second, however many bursts there are (mine: %s)', mine => {
    const stage = setUp()
    const opened: number[] = []
    const spark = stage.spark.bind(stage)
    stage.spark = one => { opened.push(stage.now + (one.wait ?? 0)); spark(one) }
    for (let i = 0; i < 3; i++) perform(stage, { kind: 'flashes', spot, mine })
    finish(stage)
    const moments = [...new Set(opened)]
    expect(moments.length).toBeGreaterThan(3)
    for (const from of moments) expect(moments.filter(at => at >= from && at < from + 1).length).toBeLessThanOrEqual(2)
  })

  it('lights the landmark and every space that costs half, and has fireworks once the bells are done', () => {
    const stage = setUp()
    const patches = vi.spyOn(stage, 'patch')
    const sparks = vi.spyOn(stage, 'spark')
    perform(stage, { kind: 'legacy', mine: false })
    const kinds = patches.mock.calls.map(([{ kind }]) => kind)
    expect(kinds.filter(kind => kind === 'ripple')).toHaveLength(3)
    expect(kinds.filter(kind => kind === 'tile')).toHaveLength(5)
    expect(sparks.mock.calls.some(([{ shape }]) => shape === 'glow')).toBe(false)
    expect(finish(stage)).toBeGreaterThan(7)
    expect(sparks.mock.calls.filter(([{ shape }]) => shape === 'glow').length).toBeGreaterThan(4)
  })

  const gift = (phrases: number, pos = 14, mine = false): Celebration => ({ kind: 'speech', spot: { ring: 'outer', pos }, colour: '#9DB8AE', phrases, mine })
  const heard = () => vi.mocked(audio.play).mock.calls.map(([id]) => id)

  it('brings up a stage for a speech, longer for a larger gift, and takes it down again', () => {
    const lasts = [2, 6].map(phrases => {
      const stage = setUp()
      vi.mocked(audio.play).mockClear()
      perform(stage, gift(phrases))
      let highest = -1
      const seconds = finish(stage, () => { if (stage.rostrum.group.visible) highest = Math.max(highest, stage.rostrum.group.position.y) })
      expect(highest).toBeCloseTo(0)
      expect(stage.rostrum.group.visible).toBe(false)
      expect(heard()).toEqual([...Array.from({ length: phrases - 1 }, () => 'speech'), 'speech-close', 'win-applause'])
      return seconds
    })
    expect(lasts[0]).toBeLessThan(6)
    expect(lasts[1]).toBeGreaterThan(lasts[0] + 3)
    expect(lasts[1]).toBeLessThan(9.5)
  })

  it('stops a speech for something greater, and goes on with it through anything less', () => {
    for (const [kind, words] of [['win', 0], ['payday', 6]] as const) {
      const stage = setUp()
      const lit = vi.spyOn(stage, 'spark')
      vi.mocked(audio.play).mockClear()
      perform(stage, gift(6))
      expect(lit).not.toHaveBeenCalled() // or its light would hang in the air without it
      perform(stage, EVERY.find(one => one.kind === kind)!)
      finish(stage)
      expect(heard().filter(id => id.startsWith('speech'))).toHaveLength(words)
    }
  })

  it('has one speech at a time, the latest, where it was given', () => {
    const stage = setUp()
    perform(stage, gift(6))
    stage.advance(1)
    const before = stage.rostrum.group.position.clone()
    vi.mocked(audio.play).mockClear()
    perform(stage, gift(2, 30))
    finish(stage, () => { if (stage.rostrum.group.visible) expect(stage.rostrum.group.position.z).not.toBeCloseTo(before.z) })
    expect(heard()).toEqual(['speech', 'speech-close', 'win-applause'])
  })

  it('does not speak over the end of the game', () => {
    const stage = setUp()
    perform(stage, gift(6))
    stage.advance(1)
    vi.mocked(audio.play).mockClear()
    useGame.setState({ state: game({ phase: 'over' }) })
    finish(stage)
    useGame.setState({ state: null })
    expect(audio.play).not.toHaveBeenCalled()
  })

  it('stands the stage outside the ring, clear of every piece', () => {
    for (const pos of [14, 30]) {
      const stage = setUp()
      perform(stage, gift(2, pos))
      expect(Math.abs(stage.rostrum.group.position.z)).toBeGreaterThan(4.8 + 0.318 * stage.rostrum.group.scale.x - 0.01)
    }
  })

  it('has the stage of a speech stand still with less motion', () => {
    const stage = setUp()
    stage.still = true
    still(stage, gift(4))
    const at = stage.rostrum.group.position.clone()
    expect(at.y).toBe(0)
    finish(stage, () => expect(stage.rostrum.group.position).toEqual(at))
    expect(stage.rostrum.group.visible).toBe(false)
  })

  it('keeps still for players who have asked for less motion', () => {
    for (const celebration of EVERY) {
      const stage = setUp()
      const lit = vi.spyOn(stage, 'spark')
      still(stage, celebration)
      expect(stage.group.visible).toBe(true)
      for (const [{ velocity, shape }] of lit.mock.calls) {
        expect(shape).toBe('glow')
        expect(velocity).toEqual(new Vector3())
      }
      expect(finish(stage)).toBeGreaterThan(3)
      expect(audio.play).not.toHaveBeenCalled()
    }
  })

  it('leaves the winner\'s fireworks to be heard once', () => {
    const heard = (mine: boolean) => {
      const stage = setUp()
      perform(stage, { kind: 'win', mine })
      finish(stage)
      return vi.mocked(audio.play).mock.calls.length
    }
    expect(heard(true)).toBe(0)
    expect(heard(false)).toBe(1)
  })
})

it('turns a firework away rather than let it open long after its moment', () => {
  const pace = new Pace()
  const booked = Array.from({ length: 6 }, () => pace.book(1))
  expect(booked.filter(at => at !== null).length).toBe(4)
  expect(booked.at(-1)).toBeNull()
})
