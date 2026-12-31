import { Vector3 } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changesIn, type TownNews } from '../changes'
import { flat, table, told } from '../stories'
import { Beacon, BEACON_SECONDS, STILL_SECONDS } from './Beacon'
import { type Grounds, grounds, type Piece } from './grounds'
import { riseAt } from './rise'
import { Shows } from './Shows'

const FRAME = 0.05
const always = () => true

describe('a building going up', () => {
  const shares = Array.from({ length: 101 }, (_, i) => i / 100)

  it('goes from nothing to all there is, in order, and never back', () => {
    expect(riseAt('rises', 0)).toMatchObject({ walls: 0, roof: 0, lights: 0 })
    expect(riseAt('rises', 1)).toEqual({ walls: 1, roof: 1, fittings: 1, things: 1, lights: 1, tall: 1, edge: 0 })
    const steps = shares.map((share) => riseAt('rises', share))
    for (const part of ['walls', 'roof', 'fittings', 'things', 'lights'] as const) for (let i = 1; i < steps.length; i++) expect(steps[i][part]).toBeGreaterThanOrEqual(steps[i - 1][part])
    for (const { walls, roof, lights } of steps) {
      if (roof > 0) expect(walls).toBeGreaterThan(0.85)
      if (lights > 0) expect(roof).toBe(1)
    }
  })

  it('leaves with its lights out first and nothing shining', () => {
    for (const { lights, walls, edge } of shares.map((share) => riseAt('leaves', share))) {
      expect(edge).toBe(0)
      if (walls < 1) expect(lights).toBe(0)
    }
    expect(riseAt('leaves', 1).walls).toBe(0)
  })

  it('has what grows begin near what it was', () => {
    expect(riseAt('stretches', 0).tall).toBeGreaterThan(0.6)
    expect(riseAt('stretches', 1).tall).toBe(1)
    expect(shares.every((share) => riseAt('stretches', share).walls === 1)).toBe(true)
  })
})

describe('the light', () => {
  it('lands, opens, and is gone after its time', () => {
    const beacon = new Beacon(true)
    expect(beacon.group.visible).toBe(false)
    beacon.show(0.1)
    expect([beacon.group.visible, beacon.light]).toEqual([true, 0])
    beacon.show(1)
    expect(beacon.light).toBeGreaterThan(0.9)
    beacon.show(BEACON_SECONDS)
    expect([beacon.group.visible, beacon.light]).toEqual([false, 0])
  })

  it('only comes and goes where it stands for somebody who wants no motion', () => {
    const beacon = new Beacon(true)
    const { fall, open, ring, time } = (beacon as unknown as { uniforms: Record<string, { value: number }> }).uniforms
    const looks = new Set<string>()
    for (let at = 0.01; at < STILL_SECONDS; at += 0.1) {
      beacon.show(at, true)
      looks.add([fall.value, open.value, ring.value, time.value].join())
    }
    expect(looks.size).toBe(1)
  })
})

describe('the shows', () => {
  let log: string[]
  let drawn: boolean
  const piece = (name: string): Piece => ({ ready: () => drawn, show: vi.fn(), release: () => { log.push(`${name} let go`) } })
  const news = (...list: [string, number][]): TownNews[] => {
    const owned = Object.fromEntries(list.map(([id]) => [id, []]))
    const now = Object.fromEntries(list.map(([id]) => [id, list.filter(([other]) => other === id).map(([, plot]) => flat(`${id}${plot}`, plot))]))
    return changesIn(table(owned), table(now), list.map(([id, plot]) => told('deal-bought', id, { id: `${id}${plot}`, plot })))
  }
  const lit = (shows: Shows) => shows.group.children.filter(({ visible }) => visible).length
  const run = (shows: Shows, seconds: number, may: (id: string) => boolean = always) => { for (let i = 0; i < Math.round(seconds / FRAME); i++) shows.advance(FRAME, may) }

  beforeEach(() => {
    log = []
    drawn = true
    grounds.current = {
      island: () => null, piece: (id, block) => { log.push(`${id} ${block} asked for`); return piece(`${id} ${block}`) },
      block: (_, block) => ({ at: new Vector3(block, 0, 0), turn: 0, wide: 1, deep: 1, high: 1 }),
    } satisfies Grounds
  })
  afterEach(() => { grounds.current = null })

  it('asks for the block at once, lights it, and lets go at the end', () => {
    const shows = new Shows(true)
    shows.add(news(['me', 3])[0], false)
    expect(log).toEqual(['me 3 asked for'])
    run(shows, 1)
    expect(lit(shows)).toBe(1)
    run(shows, 4.5)
    expect(log).toEqual(['me 3 asked for', 'me 3 let go'])
    expect([shows.playing, lit(shows)]).toEqual([false, 0])
  })

  it('has two lights for two towns at once, and both blocks go up', () => {
    const shows = new Shows(true)
    for (const each of news(['me', 0], ['bea', 5])) shows.add(each, false)
    run(shows, 1)
    expect(lit(shows)).toBe(2)
    run(shows, 5)
    expect(log.filter((line) => line.endsWith('let go')).sort()).toEqual(['bea 5 let go', 'me 0 let go'])
    expect(shows.playing).toBe(false)
  })

  it('lets everything go when the buyer leaves in the middle', () => {
    const shows = new Shows(true)
    for (const each of news(['me', 0], ['bea', 5])) shows.add(each, false)
    run(shows, 1)
    shows.keep(['me'])
    expect(log).toContain('bea 5 let go')
    expect(log).not.toContain('me 0 let go')
    expect(lit(shows)).toBe(1)
  })

  it('waits for the camera and the drawing, but for neither for ever', () => {
    const shows = new Shows(true)
    shows.add(news(['me', 0])[0], false)
    run(shows, 2, () => false)
    expect(lit(shows)).toBe(0)
    drawn = false
    run(shows, 2)
    expect([lit(shows), shows.playing]).toEqual([0, true])
    run(shows, 2)
    expect(shows.playing).toBe(false)
    expect(log).toContain('me 0 let go')
    drawn = true
    shows.add(news(['me', 0])[0], false)
    run(shows, 10.5, () => false)
    expect(lit(shows)).toBe(1)
  })

  it('finishes what was going on in a town when there is more news from it', () => {
    const shows = new Shows(true)
    shows.add(news(['me', 0])[0], false)
    run(shows, 1)
    shows.add(news(['me', 1])[0], false)
    expect(log).toEqual(['me 0 asked for', 'me 0 let go', 'me 1 asked for'])
  })

  it('has what goes go first, lets go, and only then waits for the drawing with what comes', () => {
    const shows = new Shows(true)
    const [a, b] = [flat('a', 0), flat('b', 5)]
    let held = false
    drawn = false
    grounds.current!.piece = (_, block, how) => {
      log.push(`${block} ${how}`)
      held ||= how === 'leaves'
      return { ready: () => how === 'leaves' || drawn, show: vi.fn(), release: () => { log.push(`${block} let go`); if (how === 'leaves') { held = false; drawn = true } } }
    }
    shows.add(changesIn(table({ me: [a] }), table({ me: [b] }), [told('sold', 'me', a), told('deal-bought', 'me', b)])[0], false)
    expect([log, held]).toEqual([['0 leaves'], true])
    run(shows, 1.7)
    expect([lit(shows), held]).toEqual([0, true])
    run(shows, 1.2)
    expect(log).toEqual(['0 leaves', '5 rises', '0 let go']) // in this order, so that what comes is not seen before its time
    expect(lit(shows)).toBe(1)
    run(shows, 5)
    expect(log.at(-1)).toBe('5 let go')
    expect(shows.playing).toBe(false)
  })

  it('leaves everything where it is with reduced motion, under a still light', () => {
    const shows = new Shows(true)
    shows.add(news(['me', 0])[0], true)
    run(shows, 1)
    expect(log).toEqual([])
    expect(lit(shows)).toBe(1)
    run(shows, 5)
    expect(shows.playing).toBe(false)
  })

  it('has no light for a sale', () => {
    const shows = new Shows(true)
    shows.add(changesIn(table({ me: [flat('a', 0)] }), table({ me: [] }), [told('sold', 'me', flat('a', 0))])[0], false)
    for (let i = 0; i < 30; i++) { run(shows, FRAME); expect(lit(shows)).toBe(0) }
    run(shows, 1)
    expect(log).toEqual(['me 0 asked for', 'me 0 let go'])
  })
})
