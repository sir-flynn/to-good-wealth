import type { Site } from '../../maps/site'
import { heightAt, readSurvey, wholeNumbers } from '../kit/land/survey'

/** How far the land stands above the sea at its lowest, and how deep the sea floor lies: deeper far out, or the two would flicker. */
const SHORE = 1.2
const DEEP = 2
const DEEPER = 1 / 250
const RISE = 1 / 1500
/** Fields in the list of trees: x, z, base, height, radius, and how rough. */
const TREE = 6

/** Within this far of the place the edge of the sea is drawn where it is, with a beach that falls so much for each metre. */
const [NEAR_SHORE, BEACH] = [420, 0.09]

/** Metres from a spot to the nearest part of a line. */
function apart(line: readonly number[], x: number, z: number): number {
  let least = Infinity
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [dx, dz] = [line[i + 2] - line[i], line[i + 3] - line[i + 1]]
    const t = Math.min(1, Math.max(0, ((x - line[i]) * dx + (z - line[i + 1]) * dz) / (dx * dx + dz * dz || 1)))
    least = Math.min(least, Math.hypot(x - line[i] - t * dx, z - line[i + 1] - t * dz))
  }
  return least
}

export const inside = (ring: readonly number[], x: number, z: number): boolean => {
  let within = false
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if ((ring[i + 1] > z) !== (ring[j + 1] > z) && x < (ring[j] - ring[i]) * (z - ring[i + 1]) / (ring[j + 1] - ring[i + 1]) + ring[i]) within = !within
  }
  return within
}

/** Calls back for every point of a grid that lies inside the first ring and outside the others, a row at a time, as a long shore takes long. */
function fill(rings: readonly (readonly number[])[], lines: readonly number[], found: (at: number) => void) {
  lines.forEach((z, j) => {
    const crossed: number[] = []
    for (const ring of rings) for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) {
      if ((ring[i + 1] > z) !== (ring[k + 1] > z)) crossed.push((ring[k] - ring[i]) * (z - ring[i + 1]) / (ring[k + 1] - ring[i + 1]) + ring[i])
    }
    if (!crossed.length) return
    crossed.sort((a, b) => a - b)
    let past = 0
    lines.forEach((x, i) => {
      while (past < crossed.length && crossed[past] <= x) past++
      if (past % 2) found(j * lines.length + i)
    })
  })
}

export const base64 = (numbers: Int16Array) => {
  const bytes = new Uint8Array(numbers.buffer, numbers.byteOffset, numbers.byteLength)
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}

export interface Relief {
  /** Metres above the sea at a spot of the place, east and south, from the nearest map that reaches there. */
  height(x: number, z: number): number
  /** How far it is right. */
  reach: number
}

const [NEARBY, STEP, WIDER] = [1000, 105, 1.035]
/** The lines of a survey, with closer ones far off, where its own are a mile apart and would round every mountain off. */
export function closerLines(lines: readonly number[], reach: number): number[] {
  const near = lines.filter((at) => at >= 0 && at <= NEARBY)
  const last = Math.min(reach, lines[lines.length - 1])
  for (let step = STEP; near[near.length - 1] + step < last; step *= WIDER) near.push(near[near.length - 1] + step)
  near.push(last)
  return [...near.slice(1).reverse().map((at) => -at), ...near]
}

/**
 * Makes the ground of a place ready to be built on. Land that the survey has under the sea, as low islands are, is lifted just clear of it;
 * the sea floor is let down; far hills take their shape from the maps; and the place's own spot is put at nought.
 */
export function levelled(site: Site, relief?: Relief): Site {
  const survey = readSurvey(site)
  const { sea, datum } = site
  const old = survey.cx
  const lines = relief && old.length === survey.cz.length ? closerLines(old, relief.reach) : [...old]
  const known = new Map(old.map((at, i) => [at, i]))
  const isles = (site.coast ?? []).filter((line) => line.length > 6 && line[0] === line[line.length - 2] && line[1] === line[line.length - 1])
  const shores = (site.coast ?? []).filter((line) => apart(line, 0, 0) < NEAR_SHORE * 1.5)
  const onIsle = new Uint8Array(lines.length ** 2)
  for (const ring of isles) fill([ring], lines, (at) => { onIsle[at] = 1 })
  /** The height of the lake or river at a spot, for its bed to be let down, or the two would flicker. */
  const pooled = new Float32Array(lines.length ** 2).fill(Infinity)
  for (const { y, rings } of site.water) fill(rings, lines, (at) => { pooled[at] = y })
  const metres = new Float32Array(lines.length * lines.length)
  lines.forEach((z, j) => lines.forEach((x, i) => {
    const [a, b] = [known.get(x), known.get(z)]
    const mapped = a !== undefined && b !== undefined ? null : relief!.height(x, z)
    let y = mapped === null ? heightAt(survey, a!, b!) : mapped - datum
    if (sea !== undefined) {
      const wet = mapped === null ? Math.abs(y - (sea - DEEP)) < 1.5 / (survey.per ?? 20) : mapped < 0.3
      if (wet && !onIsle[j * lines.length + i]) y = sea - DEEP - Math.hypot(x, z) * DEEPER
      else y = Math.max(y, sea + SHORE + Math.hypot(x, z) * RISE)
    }
    if (sea !== undefined && Math.hypot(x, z) < NEAR_SHORE) {
      const shore = Math.min(...shores.map((line) => apart(line, x, z)))
      // the beach runs down through the water's edge just where the map has it, and not in steps from point to point of the grid
      if (y > sea && y <= sea + SHORE * 1.5) y = Math.min(y, sea + shore * BEACH)
      else if (y < sea) y = Math.max(y, sea - shore * BEACH)
    }
    y = Math.min(y, pooled[j * lines.length + i] - 1.5 - Math.hypot(x, z) * DEEPER)
    metres[j * lines.length + i] = y
  }))
  const middle = lines.indexOf(0)
  const here = middle < 0 ? 0 : metres[middle * lines.length + middle]
  // on the water, nought is the water itself
  const nought = sea === undefined ? here : here < sea ? sea : here
  const most = metres.reduce((top, y) => Math.max(top, Math.abs(y - nought)), 1)
  const fine = Math.min(20, Math.floor(32_000 / most))
  const trees = wholeNumbers(site.trees)
  for (let i = 2; i < trees.length; i += TREE) trees[i] = Math.round(trees[i] - nought * 20)
  const lift = (y: number) => (sea === undefined ? y : Math.max(y, sea + SHORE)) - nought
  return {
    ...site, datum: datum + nought, cx: lines, cz: lines, per: fine, h: base64(Int16Array.from(metres, (y) => Math.round((y - nought) * fine))), trees: base64(trees),
    ...(sea !== undefined && { sea: sea - nought }),
    buildings: site.buildings.map(([low, base, ...rest]) => [lift(low), lift(base), ...rest]),
    water: site.water.map(({ y, rings }) => ({ y: y - nought, rings })),
  }
}
