import { beforeAll, describe, expect, it } from 'vitest'
import { pieceInfo } from '../../../pieces'
import { shapeOf } from '../../../pieces/shape'
import type { PieceId } from '../../../net/protocol'
import { CHARACTERS, describeTown } from '../describe'
import { fullTown } from '../fixtures'
import type { PublicHolding } from '../publicTown'
import type { Plan } from '../plans/plan'
import { fetchAll } from '../fetched'
import { planNamed } from '../plans'
import { FAR, NEAR, type Level } from './detail'
import { redraw } from './redraw'
import { bagsOf, drawTown } from './town'
import { bytesOf, join, weld } from './weld'

const LEVELS = Object.keys(FAR) as Level[]
const COLOUR = '#C9704F'
const [LAND, SHARED, OWNED, NEIGHBOURS] = [0, 1, 2, 14]
const names = CHARACTERS.flatMap((character) => [1, 2].map((plan) => [character, `${character}-${plan}`] as const))
const plans = new Map<string, Plan>()
beforeAll(async () => {
  await fetchAll()
  for (const [, name] of names) plans.set(name, await planNamed(name))
})

const holding = (plot: number, name = 'Studio flat'): PublicHolding => ({ plot, name, kind: 'property', class: 'flat', stage: 0, level: 0, runDown: false, works: null, garden: [] })
const town = (holdings: PublicHolding[], children = 0) => describeTown(5, 'canal', { goodLife: false, children, stakes: [], holdings })
const twelveOf = (first: number) => Array.from({ length: 12 }, (_, i) => first + i)

describe('when a town changes', () => {
  const plan = () => plans.get('canal-1')!
  const had = [holding(0), holding(1), holding(2)]
  const before = () => redraw(undefined, town(had), plan(), COLOUR, FAR.low)
  const freshAfter = (now: ReturnType<typeof town>) => redraw(before().pieces, now, plan(), COLOUR, FAR.low).fresh

  it('draws all of it the first time, and nothing when nothing has changed', () => {
    expect(before().fresh).toHaveLength(26)
    expect(freshAfter(town(had))).toEqual([])
  })
  it('draws only the block where something was bought or sold', () => {
    expect(freshAfter(town([...had, holding(7)]))).toEqual([OWNED + 7, NEIGHBOURS + 7])
    expect(freshAfter(town(had.slice(0, 2)))).toEqual([OWNED + 2, NEIGHBOURS + 2])
  })
  it('draws what is shared and the neighbours again when the rank changes, and no other block', () => {
    const now = town([...had, holding(7, 'Pair of terraces'), holding(8, 'Pair of terraces')])
    expect(now.rank).not.toBe(town(had).rank)
    const changed = freshAfter(now)
    expect(changed).toEqual([SHARED, OWNED + 7, OWNED + 8, ...twelveOf(NEIGHBOURS)])
    expect(changed).not.toContain(LAND)
  })
  it('draws only what is shared when a child is born', () => { expect(freshAfter(town(had, 1))).toEqual([SHARED]) })
  it('comes to the same as drawing it all afresh', () => {
    const now = town([...had, holding(7)])
    expect(redraw(before().pieces, now, plan(), COLOUR, FAR.low).drawn).toEqual(drawTown(now, plan(), COLOUR, FAR.low))
  })
  it.each([['far', FAR.high], ['near', NEAR.low]] as const)('comes to the same through a whole street of changes, drawn %s', (_, detail) => {
    const mended = { ...holding(1), level: 2 as const, garden: ['gnome'] }
    const steps = [
      had, [...had, holding(7)], [holding(0), mended, holding(2), holding(7)], [mended, holding(2), holding(7)], [mended, holding(7), holding(13)], [...twelveOf(0).map((plot) => holding(plot, 'Pair of terraces')), holding(14)],
      twelveOf(0).map((plot) => holding(plot, 'Pair of terraces')), [],
    ].map((holdings) => town(holdings))
    expect(new Set(steps.map(({ rank }) => rank)).size).toBeGreaterThan(1)
    let last: ReturnType<typeof redraw> | undefined
    for (const step of steps) {
      last = redraw(last?.pieces, step, plan(), COLOUR, detail)
      structuredClone(last.drawn.heights.data.buffer, { transfer: [last.drawn.heights.data.buffer] }) // the page has it now
      const { heights, paints, mesh } = drawTown(step, plan(), COLOUR, detail)
      expect(last.pieces.heights).toEqual(heights)
      expect(last.pieces.paints).toEqual(paints)
      expect(last.drawn.paints).toEqual(paints)
      expect(last.drawn.mesh).toEqual(mesh)
    }
  }, 20_000)
})

it('joins what was welded apart into just what it would have been together', () => {
  const bags = bagsOf(describeTown(2, 'hill', fullTown(2)), plans.get('hill-1')!, COLOUR, FAR.medium)
  expect(join(bags.map((bag) => weld([bag])))).toEqual(weld(bags))
})

/** design/mock-up/towns.md, section 9. Thousands of triangles, and megabytes for six far off and one near. */
const MOST: Record<Level, { far: number; six: number; near: number; mb: number }> = {
  low: { far: 6, six: 36, near: 18, mb: 12 }, medium: { far: 11, six: 66, near: 35, mb: 22 }, high: { far: 16, six: 96, near: 60, mb: 40 }, ultra: { far: 20, six: 120, near: 85, mb: 55 },
}
const PIECES = Object.keys(pieceInfo) as PieceId[]
/** The three hardest to cut. */
const stoutest = (level: Level) => PIECES.map((piece) => shapeOf(piece, level === 'low' ? 'low' : 'high')).sort((a, b) => b.faces.length - a.faces.length).slice(0, 3)

describe.each(LEVELS)('six metropolises at %s, each with its owner’s piece in stone', (level) => {
  it.each([1, 2])('keep to their triangles and their memory, on plans numbered %i', (number) => {
    const statues = stoutest(level)
    const size = (character: (typeof CHARACTERS)[number], detail: typeof FAR.low, i: number) => {
      const { triangles, mesh, heights, paints } = redraw(undefined, describeTown(number, character, fullTown(number)), plans.get(`${character}-${number}`)!, COLOUR, detail, statues[i % 3]).drawn
      return { k: triangles / 1000, mb: (bytesOf(mesh) + (heights.data.length + paints.data.length) * 4 / 3) / 1e6 }
    }
    const far = CHARACTERS.map((character, i) => size(character, FAR[level], i))
    const near = CHARACTERS.map((character, i) => size(character, NEAR[level], i))
    const { far: one, six, near: visited, mb } = MOST[level]
    expect(Math.max(...far.map(({ k }) => k))).toBeLessThan(one)
    expect(far.reduce((sum, { k }) => sum + k, 0)).toBeLessThan(six)
    expect(Math.max(...near.map(({ k }) => k))).toBeLessThan(visited)
    expect(far.reduce((sum, each) => sum + each.mb, 0) + Math.max(...near.map((each) => each.mb))).toBeLessThan(mb)
  }, 60_000)
})
