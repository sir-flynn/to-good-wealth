import { expect, it } from 'vitest'
import { dotsOf, FewerDots, sidesFor } from './fewerDots'
import { Governor, HOLDS_MS } from './governor'

/** A card that takes so long for a picture with every dot, a fifth of it whatever their number, and is looked at every 700 ms. */
function run(dots: FewerDots, whole: (at: number) => number, seconds = 60) {
  const changes: { at: number; side: number }[] = []
  for (let at = 0; at < seconds * 1000; at += 700) if (dots.hear(whole(at) * (0.2 + 0.8 * dots.side ** 2) > 27, at)) changes.push({ at, side: dots.side })
  return changes
}

it('goes down to one dot for each point of the page and no further, in steps too small to see', () => {
  for (const ratio of [1.25, 1.5, 2, 3]) {
    const sides = sidesFor(ratio)
    expect(sides[0]).toBe(1)
    expect(sides.at(-1)! * ratio).toBeCloseTo(1)
    sides.slice(1).forEach((side, i) => expect((side / sides[i]) ** 2).toBeGreaterThan(0.79))
  }
  expect(sidesFor(1)).toEqual([1])
  expect(sidesFor(0.7)).toEqual([1])
})

it('leaves a card that keeps up all of its dots', () => {
  expect(run(new FewerDots(sidesFor(1.5)), () => 26, 3600)).toEqual([])
  expect(run(new FewerDots(sidesFor(1)), () => 300)).toEqual([])
})

it('lets go of no more than it has to, slowly, and then stays as it is', () => {
  const dots = new FewerDots(sidesFor(1.5))
  const changes = run(dots, () => 38, 3600)
  expect(changes).toHaveLength(3)
  expect(changes[1].at - changes[0].at).toBeGreaterThanOrEqual(2500)
  expect(dots.room).toBe(true)
  expect(run(dots, () => 5, 3600)).toEqual([]) // it never takes them back, or the picture would waver
  const hopeless = new FewerDots(sidesFor(1.5))
  expect(run(hopeless, () => 200)).toHaveLength(4)
  expect([hopeless.side * 1.5, hopeless.room]).toEqual([1, false])
})

it('gives up nothing more when a window is made larger and smaller again and again', () => {
  const dots = new FewerDots(sidesFor(1.3))
  dots.hear(true, 0)
  const along = dots.side * 1.3
  for (let i = 0; i < 200; i++) {
    const ratio = 1.3 + 0.1 * Math.sin(i)
    dots.fit(sidesFor(ratio))
    expect(Math.abs(Math.log(dots.side * ratio / along))).toBeLessThan(0.08)
  }
  dots.fit(sidesFor(1.3))
  expect(dots.side * 1.3).toBeCloseTo(along)
})

it('keeps the board and each place apart, and about the same fineness in another window', () => {
  const sides = sidesFor(1.5)
  const board = dotsOf('board high', sides)
  run(board, () => 38)
  const { side } = board
  expect(side).toBeLessThan(1)
  expect(dotsOf('a place high', sides).side).toBe(1)
  expect(dotsOf('board high', sidesFor(1.5))).toBe(board)
  expect(board.side).toBe(side)
  expect(Math.abs(Math.log(dotsOf('board high', sidesFor(2)).side * 2 / (side * 1.5)))).toBeLessThan(0.06)
  expect(dotsOf('board high', sidesFor(1)).side).toBe(1)
  expect(dotsOf('board high', sidesFor(1.5)).side).toBe(side) // and it has not forgotten after a plain screen
})

it('has Auto wait while dots are let go of, and keep a level that then holds thirty pictures a second', () => {
  const judge = (ms: number, slowMs?: number) => {
    const governor = new Governor('medium', 'high')
    for (let at = 0; at < 60_000; at += ms) {
      const next = governor.frame(ms, false, slowMs)
      if (next) return next
    }
    return 'medium'
  }
  expect(judge(60, Infinity)).toBe('medium')
  expect(judge(33, HOLDS_MS)).toBe('medium')
  expect(judge(38, HOLDS_MS)).toBe('low')
  expect(judge(33)).toBe('low') // a level with no dots to spare is judged as ever
})

it('does not go back to a level that was too slow because the one below still has dots to let go of, or comes to just thirty a second', () => {
  const governor = new Governor('high', 'high')
  const feed = (ms: number, seconds: number, slowMs = HOLDS_MS) => {
    for (let at = 0; at < seconds * 1000; at += ms) {
      const next = governor.frame(ms, false, slowMs)
      if (next) return next
    }
    return null
  }
  expect(feed(36.5, 20)).toBe('medium')
  expect(feed(45, 20, Infinity)).toBeNull()
  expect(feed(33.3, 600)).toBeNull()
})

it('climbs from a smooth level only to one that is smooth as well, and keeps one it began on that is bearable', () => {
  const governor = new Governor('medium', 'high')
  const feed = (ms: number, seconds: number, whole: boolean) => {
    for (let at = 0; at < seconds * 1000; at += ms) {
      const next = governor.frame(ms, whole, HOLDS_MS)
      if (next) return next
    }
    return null
  }
  expect(feed(30, 60, false)).toBeNull() // where it began
  expect(feed(14, 30, true)).toBe('high')
  expect(feed(28, 20, false)).toBe('medium') // after letting go of dots
  expect(feed(14, 110, true)).toBeNull()
})
