import { describe, expect, it } from 'vitest'
import { DREAM_IDS } from '../net/protocol'
import { AQUALOT, CAUSEWAY, DREAM_PLOTS, HOUSE_POSITION, HOUSE_SCALE, PLOT_SCALE, RINGS, standingOn, STEP_WIDTH, TOWN_PLACES, TOWN_REACH, TOWN_SCALE } from './layout'
import { planNamed, plansOf } from './town/plans'

/** Open water to leave round every town. */
const WATER = 2
/** From the middle of a dream to the furthest its shore runs out. */
const ISLAND = 2.35 * PLOT_SCALE
const YACHT = 6.2 * AQUALOT.scale
const HOUSE = 6.5 * HOUSE_SCALE

const { across, deep, pitch } = RINGS.outer
const [HALF_WIDE, HALF_DEEP] = [(across * pitch) / 2 + STEP_WIDTH, (deep * pitch) / 2 + STEP_WIDTH]

describe.each(TOWN_PLACES.map(({ position: [x, , z], rotation }, i) => ({ i, x, z, rotation })))('the town in place $i', ({ i, x, z, rotation }) => {
  const away = (toX: number, toZ: number) => Math.hypot(toX - x, toZ - z) - TOWN_REACH

  it('clears the board and the house', () => {
    expect(away(Math.max(-HALF_WIDE, Math.min(HALF_WIDE, x)), Math.max(-HALF_DEEP, Math.min(HALF_DEEP, z)))).toBeGreaterThan(WATER)
    expect(away(HOUSE_POSITION[0], HOUSE_POSITION[2]) - HOUSE).toBeGreaterThan(WATER)
  })

  it('clears every dream and the way to it', () => {
    for (const plot of DREAM_PLOTS) {
      for (const id of DREAM_IDS) {
        const { position } = standingOn(plot, id)
        expect(away(position[0], position[2]) - ISLAND, id).toBeGreaterThan(WATER)
      }
      for (const [px, pz] of plot.path) expect(away(px, pz) - CAUSEWAY.width / 2).toBeGreaterThan(WATER)
    }
  })

  it('clears Aqualot', () => { expect(away(AQUALOT.position[0], AQUALOT.position[2]) - YACHT).toBeGreaterThan(WATER) })

  it('clears every other town', () => {
    for (const { position } of TOWN_PLACES.filter((_, other) => other !== i)) expect(away(position[0], position[2]) - TOWN_REACH).toBeGreaterThan(WATER)
  })

  it('looks towards the board', () => {
    const far = Math.hypot(x, z)
    expect((-x * Math.sin(rotation) - z * Math.cos(rotation)) / far).toBeCloseTo(1)
  })
})

it.each(['harbour', 'hill', 'canal', 'garden', 'fishing', 'market'] as const)('holds every plan for a %s town', async (character) => {
  const names = plansOf(character)
  expect(names.length).toBeGreaterThan(0)
  for (const { shores, piers, boats } of await Promise.all(names.map(planNamed))) {
    const edge = [...shores.flatMap(({ line }) => line), ...piers.flatMap(({ a, b }) => [a, b]), ...boats.map(({ at }) => at)]
    expect(Math.max(...edge.map(([x, z]) => Math.hypot(x, z))) * TOWN_SCALE).toBeLessThan(TOWN_REACH)
  }
})
