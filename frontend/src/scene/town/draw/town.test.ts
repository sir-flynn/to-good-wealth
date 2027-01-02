import { beforeAll, describe, expect, it } from 'vitest'
import { CHARACTERS, describeTown, type Block, type Town } from '../describe'
import { fullTown, randomTown } from '../fixtures'
import type { PublicHolding } from '../publicTown'
import type { Plan } from '../plans/plan'
import { fetchAll } from '../fetched'
import { planNamed } from '../plans'
import { styleOf } from '../styles'
import { TALLEST, type Rank } from '../weights'
import { Bag } from '../kit/bag'
import { K } from '../kit/inks'
import { drawBlock } from './block'
import { drawNeighbours } from './neighbours'
import { FAR, NEAR, type Level } from './detail'
import { inside } from '../kit/sums'
import { streetEnds } from './civic'
import { sharesOf } from './shares'
import { bagsOf, drawTown } from './town'
import { bytesOf } from './weld'

const holding = (plot: number, name: string, more: Partial<PublicHolding> = {}): PublicHolding => ({ plot, name, kind: 'property', class: 'flat', stage: 0, level: 0, runDown: false, works: null, garden: [], ...more })
/** A metropolis with as much in it as there can be. */
const metropolis = (character: Town['character'], seed: number) => describeTown(seed, character, fullTown(seed))
const names = CHARACTERS.flatMap((character) => [1, 2].map((plan) => [character, `${character}-${plan}`] as const))
const plans = new Map<string, Plan>()
beforeAll(async () => {
  await fetchAll()
  for (const [, name] of names) plans.set(name, await planNamed(name))
})
const colours = (bag: Bag) => new Set(Array.from({ length: bag.kinds.length }, (_, i) => bag.colours.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(4)).join()))

describe('what a town costs to draw', () => {
  // study 4, section 9: at most this many thousand triangles for a metropolis
  const MOST: Record<Level, [far: number, near: number]> = { low: [6, 18], medium: [11, 35], high: [16, 60], ultra: [20, 85] }
  it.each(Object.keys(MOST) as Level[])('stays within what %s allows, in every metropolis', (level) => {
    for (const [character, name] of names) {
      const count = (detail: typeof FAR.low, seed: number) => bagsOf(metropolis(character, seed), plans.get(name)!, '#C0503F', detail).reduce((sum, bag) => sum + bag.triangles, 0) / 1000
      for (let seed = 1; seed <= 4; seed++) expect(count(FAR[level], seed), `${name} from the seat, ${seed}`).toBeLessThan(MOST[level][0])
      for (let seed = 1; seed <= 2; seed++) expect(count(NEAR[level], seed), `${name} close to, ${seed}`).toBeLessThan(MOST[level][1])
    }
  }, 120_000)
  it('keeps all six and a visit within the memory there is', () => {
    const LIMIT: Record<Level, number> = { low: 12, medium: 22, high: 40, ultra: 55 }
    for (const level of Object.keys(LIMIT) as Level[]) for (const [character, name] of names) {
      const size = (detail: typeof FAR.low) => { const { mesh, heights, paints } = drawTown(metropolis(character, 1), plans.get(name)!, '#C0503F', detail); return (bytesOf(mesh) + (heights.data.length + paints.data.length) * 1.34) / 1e6 }
      expect(6 * size(FAR[level]) + size(NEAR[level]), `${name}, ${level}`).toBeLessThan(LIMIT[level])
    }
  }, 120_000)
})

it('draws any town whatever that the game can describe, with nothing missing or out of reach', () => {
  for (let seed = 0; seed < 90; seed++) {
    const { character, before } = randomTown(seed)
    const town = describeTown(seed, character, before)
    const bags = bagsOf(town, plans.get(`${character}-${(town.plan % 2) + 1}`)!, '#5E8FB0', { least: 0.8, step: 4 })
    expect(bags).toHaveLength(26)
    let [top, far] = [0, 0]
    for (const { positions } of bags) for (let i = 0; i < positions.length; i++) {
      far = Math.max(far, Math.abs(positions[i]))
      if (i % 3 === 1) top = Math.max(top, positions[i])
    }
    expect(far).toBeLessThan(120)
    expect(top, `${seed}, ${town.rank}`).toBeLessThan(TALLEST[town.rank])
  }
}, 40_000)

it('draws the same town the same way every time, and two players’ towns differently', () => {
  const sum = (seed: number, colour = '#C0503F') => bagsOf(describeTown(seed, 'market', randomTown(3).before), plans.get('market-1')!, colour, { least: 0.8, step: 4 }).map(({ positions, colours: hues }) => positions.length + positions.reduce((a, b, i) => a + b * ((i % 7) + 1), 0) + hues.reduce((a, b) => a + b, 0))
  expect(sum(1)).toEqual(sum(1))
  expect(sum(1)).not.toEqual(sum(2))
})

describe('when somebody buys or sells something', () => {
  const FINE_ENOUGH = { least: 0.8, step: 6 }
  const draw = (name: string, character: Town['character'], holdings: PublicHolding[]) => {
    const town = describeTown(8, character, { goodLife: false, children: 0, stakes: [], holdings })
    const [land, shared, ...blocks] = bagsOf(town, plans.get(name)!, '#C0503F', FINE_ENOUGH)
    return { rank: town.rank, land, shared, owned: blocks.slice(0, 12), neighbours: blocks.slice(12) }
  }
  const things = (count: number, more: Partial<PublicHolding> = {}) => ['Studio flat', 'Two-up two-down', 'Corner laundrette', 'Seaside guest house', 'Soup van', 'Block of six flats', 'Station cafe', 'Nine cottages on a bay'].slice(0, count).map((what, i) => holding(i, what, more))
  /** Where each corner of a wall meets the ground. */
  const feet = ({ indices, positions }: Bag) => new Set([...new Set(indices.walls)].map((i) => [positions[i * 3], positions[i * 3 + 2]].map((v) => v.toFixed(2)).join()))
  const added = holding(11, 'Pair of terraces')

  /** Each is one purchase that makes the town something more, or one sale that makes it something less when it is read backwards. */
  const STEPS: [from: Rank, to: Rank, had: PublicHolding[]][] = [
    ['hamlet', 'town', things(3)],
    ['town', 'city', [...things(1, { level: 1 }), ...things(7).slice(1)]],
    ['city', 'metropolis', [...things(7, { level: 2 }), ...things(8).slice(7)]],
  ]
  it.each(STEPS)('moves nothing anybody owns when a %s becomes a %s, nor when it goes back', (from, to, had) => {
    for (const [character, name] of names) {
      const [was, is] = [draw(name, character, had), draw(name, character, [...had, added])]
      expect([was.rank, is.rank]).toEqual([from, to])
      expect(is.land.positions).toEqual(was.land.positions)
      is.owned.forEach((bag, i) => {
        if (i === added.plot) return expect(bag.positions).not.toEqual(was.owned[i].positions)
        for (const part of ['positions', 'colours', 'infos', 'glows'] as const) expect(bag[part], `${name}, block ${i}, ${part}`).toEqual(was.owned[i][part])
      })
    }
  }, 60_000)

  it('only adds to the houses of neighbours when the town grows: those that were there stand where they stood', () => {
    for (const [, , had] of STEPS) for (const [character, name] of names) {
      const [was, is] = [draw(name, character, had), draw(name, character, [...had, added])]
      had.forEach(({ plot }) => {
        const [before, after] = [feet(was.neighbours[plot]), feet(is.neighbours[plot])]
        expect([...before].filter((foot) => !after.has(foot)), `${name}, block ${plot}`).toEqual([])
      })
    }
  }, 60_000)

  /** One card of each deal, at the front of a block or in the second dozen. */
  const CARDS = { small: 'Studio flat', big: 'Seaside guest house', good: 'Forty flats in an old mill' }
  const DEALS = Object.keys(CARDS) as (keyof typeof CARDS)[]
  it('keeps two things on a block where each would be without the other, but for a good one, which makes room', () => {
    for (const [character, name] of names) for (const [at, lot] of plans.get(name)!.blocks.entries()) for (const one of DEALS) for (const two of DEALS) {
      const [front, far] = [holding(at, CARDS[one]), holding(at + 12, CARDS[two])]
      const shares = (...holdings: PublicHolding[]) => sharesOf(describeTown(8, character, { goodLife: false, children: 0, stakes: [], holdings }).blocks[at], lot)
      const [a] = shares(front).owned
      const [b] = shares(far).owned
      const { owned: [p, q], kept } = shares(far, front)
      const what = `${name}, block ${at}, ${one} and ${two}`
      if (one !== 'good') expect(p, what).toEqual(a)
      if (two !== 'good') expect(q, what).toEqual(b)
      for (const each of [p, q]) {
        expect(each.x1 - each.x0, what).toBeGreaterThanOrEqual(5 - 1e-9)
        expect(Math.max(-each.x0, each.x1), what).toBeLessThanOrEqual(lot.wide / 2 + 1e-9)
      }
      expect(Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), 'neither stands on the other').toBeLessThan(1e-9)
      const filled = [p, q, ...(kept ? [kept] : [])].reduce((sum, { x0, x1 }) => sum + x1 - x0, 0)
      expect(filled, 'no ground is forgotten').toBeCloseTo(lot.wide, 6)
    }
  })

  it('leaves the walls of the one where they stood when the other is bought or sold', () => {
    for (const [character, name] of names) for (const [one, two] of [['small', 'small'], ['small', 'big'], ['big', 'small'], ['big', 'big'], ['small', 'good'], ['good', 'small']] as const) {
      const [front, far] = [holding(4, CARDS[one]), holding(16, CARDS[two])]
      const [alone, last, both] = [[front], [far], [front, far]].map((had) => feet(draw(name, character, had).owned[4]))
      if (one !== 'good') expect([...alone].filter((foot) => !both.has(foot)), `${name}, ${one} before ${two}`).toEqual([])
      if (two !== 'good') expect([...last].filter((foot) => !both.has(foot)), `${name}, ${two} after ${one}`).toEqual([])
    }
  }, 60_000)

  it('leaves the town\'s trees as they were', () => {
    const crowns = (bag: Bag) => new Set(bag.kinds.flatMap((kind, i) => (kind === K.leaf ? [bag.positions.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(2)).join()] : [])))
    const [was, is] = [draw('canal-1', 'canal', things(3)), draw('canal-1', 'canal', [...things(3), added])].map(({ shared }) => crowns(shared))
    expect([...was].filter((leaf) => is.has(leaf)).length / was.size).toBeGreaterThan(0.9)
  })

  it('changes one block and its neighbours, and nothing else, when the rank stays the same', () => {
    for (const [character, name] of names) {
      const had = things(5)
      const [was, is] = [draw(name, character, had), draw(name, character, [...had, holding(7, 'Soup van')])]
      expect(is.rank).toBe(was.rank)
      expect(is.shared.positions).toEqual(was.shared.positions)
      for (const each of ['owned', 'neighbours'] as const) is[each].forEach((bag, i) => { if (i !== 7) expect(bag.positions, `${name}, ${each} ${i}`).toEqual(was[each][i].positions) })
      expect(is.owned[7].positions).not.toEqual(was.owned[7].positions)
    }
  }, 30_000)
})

it('ends a street on purpose, clear of every house and of the water', () => {
  for (const [name, plan] of plans) {
    for (const { at: [x, z] } of streetEnds(plan, () => true)) {
      expect(plan.shores.some(({ line }) => inside(line, x, z)), name).toBe(true)
      for (const lot of [...plan.blocks, plan.home, plan.landmark]) {
        const [u, v] = [x - lot.at[0], z - lot.at[1]]
        const [across, back] = [u * Math.cos(lot.turn) - v * Math.sin(lot.turn), -(u * Math.sin(lot.turn) + v * Math.cos(lot.turn))]
        expect(Math.abs(across) < lot.wide / 2 && back > 0 && back < lot.deep, name).toBe(false)
      }
    }
  }
})

describe('one block', () => {
  const lot = { at: [0, 0] as const, turn: 0, wide: 14.6, deep: 11.6, high: 1, foot: 0.5, bow: 0 }
  const place = { lot, style: styleOf('market', 4), colour: '#13579b', rank: 'city' as Rank }
  const block = (weight: number, building: Partial<PublicHolding> | null, ground: Block['ground'] = 'orchard'): Block => {
    const { blocks } = describeTown(3, 'market', { goodLife: false, children: 0, stakes: [], holdings: building ? [holding(0, 'Studio flat', building)] : [] })
    return { ...blocks[0], weight, ground }
  }
  const drawn = (each: Block, least = 0.5, rank: Rank = place.rank) => { const bag = new Bag(least); drawBlock(bag, each, place); drawNeighbours(bag, each, { ...place, rank }); return bag }
  /** How much wall there is. A taller house has no more triangles, as its windows are painted. */
  const walls = ({ indices, positions: p }: Bag) => {
    let sum = 0
    for (let i = 0; i < indices.walls.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => indices.walls[i + k] * 3)
      const [u, v] = [b, c].map((n) => [0, 1, 2].map((k) => p[n + k] - p[a + k]))
      sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
    }
    return sum
  }

  it('is somewhere looked after when nothing stands on it', () => {
    for (const ground of ['orchard', 'meadow', 'allotment', 'boatyard'] as const) expect(drawn(block(0, null, ground)).triangles, ground).toBeGreaterThan(150)
  })
  it('keeps a tall house low until its own block has grown', () => {
    const floors = (weight: number) => {
      const { buildings } = describeTown(3, 'market', { goodLife: false, children: 0, stakes: [], holdings: [holding(0, 'Top-floor flat')] }).blocks[0]
      const bag = new Bag(0.5)
      drawBlock(bag, { ...block(weight, {}), buildings }, place)
      return Math.max(...bag.positions.filter((_, i) => i % 3 === 1))
    }
    expect(floors(4)).toBeGreaterThan(floors(1) + 2)
    expect(floors(6)).toBeGreaterThan(floors(4) + 2)
  })
  it('lays boats up by the water and not on the hill', () => {
    const at = (high: number) => { const bag = new Bag(0.5); drawBlock(bag, block(0, null, 'boatyard'), { ...place, lot: { ...lot, high } }); return bag.triangles }
    const other = (ground: Block['ground']) => { const bag = new Bag(0.5); drawBlock(bag, block(0, null, ground), { ...place, lot: { ...lot, high: 6 } }); return bag.triangles }
    expect([other('allotment'), other('meadow')]).toContain(at(6))
    expect(at(1)).not.toBe(at(6))
  })
  it('fills with neighbours as it grows, never emptying', () => {
    const steps = [1, 2, 3, 4, 5].map((weight) => walls(drawn(block(weight, {}), 0.5, 'hamlet')))
    expect(steps[1]).toBeGreaterThan(steps[0])
    expect(steps[2]).toBeGreaterThan(steps[1])
    expect(steps[3]).toBeGreaterThan(steps[2])
    expect(steps[4]).toBeGreaterThan(steps[3])
  })
  it('has the player’s colour on what is theirs, and on nothing in an empty block', () => {
    const own = [0x13, 0x57, 0x9b].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }).map((v) => v.toFixed(4)).join()
    expect(colours(drawn(block(1, {})))).toContain(own)
    expect(colours(drawn(block(0, null)))).not.toContain(own)
  })
  it('looks the same from far away as close to: the same walls in the same colours', () => {
    const walled = (bag: Bag) => new Set(bag.indices.walls.map((i) => bag.colours.slice(i * 3, i * 3 + 3).join()))
    for (let weight = 1; weight <= 6; weight++) expect(walled(drawn(block(weight, {}), 1))).toEqual(walled(drawn(block(weight, {}), 0.2)))
  })
  it('puts two things on one block side by side, with both to be seen', () => {
    const { blocks } = describeTown(3, 'market', { goodLife: false, children: 0, stakes: [], holdings: [holding(0, 'Studio flat'), holding(12, 'Forty flats in an old mill')] })
    expect(drawn(blocks[0]).triangles).toBeGreaterThan(drawn(block(1, {})).triangles)
  })
})
