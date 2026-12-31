import { beforeAll, describe, expect, it } from 'vitest'
import { CHARACTERS, describeTown, type Block, type Town } from '../describe'
import { randomTown } from '../fixtures'
import type { PublicHolding } from '../publicTown'
import type { Plan } from '../plans/plan'
import { planNamed } from '../plans'
import { styleOf } from '../styles'
import { TALLEST } from '../weights'
import { Bag } from '../kit/bag'
import { drawBlock } from './block'
import { FAR, NEAR, type Level } from './detail'
import { inside } from '../kit/sums'
import { streetEnds } from './civic'
import { bagsOf, drawTown } from './town'
import { bytesOf } from './weld'

const holding = (plot: number, name: string, more: Partial<PublicHolding> = {}): PublicHolding => ({ plot, name, kind: 'property', class: 'flat', stage: 0, level: 0, runDown: false, works: null, garden: [], ...more })
const MIX = ['Corner laundrette', 'Studio flat', 'Forty flats in an old mill', 'Pair of terraces', 'Harbour cottage', 'Thirty rooms on the sea front', 'Two-up two-down', 'Station cafe', 'Block of six flats', 'Hats for large heads', 'Soup van', 'Seaside guest house']
const metropolis = (character: Town['character']) => describeTown(9, character, { goodLife: true, children: 2, stakes: ['a', 'b', 'c'], holdings: MIX.map((name, i) => holding(i, name, { level: 2, stage: (i % 3) as 0 | 1 | 2 })) })
const names = CHARACTERS.flatMap((character) => [1, 2].map((plan) => [character, `${character}-${plan}`] as const))
const plans = new Map<string, Plan>()
beforeAll(async () => { for (const [, name] of names) plans.set(name, await planNamed(name)) })
const colours = (bag: Bag) => new Set(Array.from({ length: bag.kinds.length }, (_, i) => bag.colours.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(4)).join()))

describe('what a town costs to draw', () => {
  // study 4, section 9: at most this many thousand triangles for a metropolis
  const MOST: Record<Level, [far: number, near: number]> = { low: [6, 18], medium: [11, 35], high: [16, 60], ultra: [20, 85] }
  it.each(Object.keys(MOST) as Level[])('stays within what %s allows, in every metropolis', (level) => {
    for (const [character, name] of names) {
      const count = (detail: typeof FAR.low) => bagsOf(metropolis(character), plans.get(name)!, '#C0503F', detail).reduce((sum, bag) => sum + bag.triangles, 0) / 1000
      expect(count(FAR[level]), `${name} from the seat`).toBeLessThan(MOST[level][0])
      expect(count(NEAR[level]), `${name} close to`).toBeLessThan(MOST[level][1])
    }
  }, 30_000)
  it('keeps all six and a visit within the memory there is', () => {
    const LIMIT: Record<Level, number> = { low: 12, medium: 22, high: 40, ultra: 55 }
    for (const level of Object.keys(LIMIT) as Level[]) {
      const size = (detail: typeof FAR.low) => { const { mesh, heights, paints } = drawTown(metropolis('harbour'), plans.get('harbour-1')!, '#C0503F', detail); return (bytesOf(mesh) + (heights.data.length + paints.data.length) * 1.34) / 1e6 }
      expect(6 * size(FAR[level]) + size(NEAR[level]), level).toBeLessThan(LIMIT[level])
    }
  }, 20_000)
})

it('draws any town whatever that the game can describe, with nothing missing or out of reach', () => {
  for (let seed = 0; seed < 60; seed++) {
    const { character, before } = randomTown(seed)
    const town = describeTown(seed, character, before)
    const bags = bagsOf(town, plans.get(`${character}-${(town.plan % 2) + 1}`)!, '#5E8FB0', { least: 0.8, step: 4 })
    expect(bags).toHaveLength(14)
    let [top, far] = [0, 0]
    for (const { positions } of bags) for (let i = 0; i < positions.length; i++) {
      far = Math.max(far, Math.abs(positions[i]))
      if (i % 3 === 1) top = Math.max(top, positions[i])
    }
    expect(far).toBeLessThan(120)
    expect(top).toBeLessThan(TALLEST.metropolis + 16)
  }
}, 20_000)

it('draws the same town the same way every time, and two players’ towns differently', () => {
  const sum = (seed: number, colour = '#C0503F') => bagsOf(describeTown(seed, 'market', randomTown(3).before), plans.get('market-1')!, colour, { least: 0.8, step: 4 }).map(({ positions, colours: hues }) => positions.length + positions.reduce((a, b, i) => a + b * ((i % 7) + 1), 0) + hues.reduce((a, b) => a + b, 0))
  expect(sum(1)).toEqual(sum(1))
  expect(sum(1)).not.toEqual(sum(2))
})

it('changes one block and nothing else when somebody buys something', () => {
  const before = randomTown(8).before.holdings.filter(({ plot }) => plot !== 4 && plot < 12)
  const draw = (holdings: PublicHolding[]) => {
    const town = describeTown(8, 'canal', { goodLife: false, children: 0, stakes: [], holdings })
    return { town, bags: bagsOf({ ...town, rank: 'city', works: [] }, plans.get('canal-1')!, '#C0503F', { least: 0.8, step: 4 }) }
  }
  const [was, is] = [draw(before), draw([...before, holding(4, 'Studio flat')])]
  is.bags.forEach((bag, i) => { if (i !== 6) expect(bag.positions, String(i)).toEqual(was.bags[i].positions) })
  expect(is.bags[6].positions).not.toEqual(was.bags[6].positions)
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
  const place = { lot, style: styleOf('market', 4), colour: '#13579b', rank: 'city' as const }
  const block = (weight: number, building: Partial<PublicHolding> | null, ground: Block['ground'] = 'orchard'): Block => {
    const { blocks } = describeTown(3, 'market', { goodLife: false, children: 0, stakes: [], holdings: building ? [holding(0, 'Studio flat', building)] : [] })
    return { ...blocks[0], weight, ground }
  }
  const drawn = (each: Block, least = 0.5) => { const bag = new Bag(least); drawBlock(bag, each, place); return bag }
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
  it('keeps a tall house low while the place is small', () => {
    const tall = describeTown(3, 'market', { goodLife: false, children: 0, stakes: [], holdings: [holding(0, 'Top-floor flat')] }).blocks[0].buildings
    const top = (rank: 'hamlet' | 'metropolis') => {
      const bag = new Bag(0.5)
      drawBlock(bag, { ...block(1, {}), buildings: tall }, { ...place, rank })
      return Math.max(...bag.positions.filter((_, i) => i % 3 === 1))
    }
    expect(top('hamlet')).toBeLessThan(TALLEST.hamlet + 2)
    expect(top('metropolis')).toBeGreaterThan(top('hamlet') + 5)
  })
  it('lays boats up by the water and not on the hill', () => {
    const at = (high: number) => { const bag = new Bag(0.5); drawBlock(bag, block(0, null, 'boatyard'), { ...place, rank: 'hamlet', lot: { ...lot, high } }); return bag.triangles }
    const other = (ground: Block['ground']) => { const bag = new Bag(0.5); drawBlock(bag, block(0, null, ground), { ...place, rank: 'hamlet', lot: { ...lot, high: 6 } }); return bag.triangles }
    expect([other('allotment'), other('meadow')]).toContain(at(6))
    expect(at(1)).not.toBe(at(6))
  })
  it('fills with neighbours as it grows, never emptying', () => {
    const steps = [1, 2, 3, 4, 5].map((weight) => walls(drawn(block(weight, {}))))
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
