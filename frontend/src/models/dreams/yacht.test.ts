import { describe, expect, it } from 'vitest'
import { half, halfBeam, LENGTH, MAIN, PLATFORM, QUARTER, raked, RISE, sheer, waveEdge, WAVES, WINDOW } from '../../world/places/built/aqualot/lines'
import { buildModel } from '../sculpt/model'
import { Sculptor } from '../sculpt/Sculptor'
import { letFlareBe } from './flareLight'
import { loadDream } from './load/loadDream'
import { HULL } from './yachtHull'
import { sculptYacht } from './yachtSculpture'
import { withShore } from './shore/withShore'

const every = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)
const METRES = LENGTH / HULL

describe('the lines of Aqualot', () => {
  it('give her a fine bow that flares, a stem that leans forward and sides without a dent', () => {
    expect(half(60, 9)).toBeGreaterThan(7)
    for (const x of every(88, 108, 2)) expect(half(x, 10), `at ${x}`).toBeGreaterThan(half(x, 0) * 1.25)
    expect(halfBeam(104)).toBeLessThan(1.5) // no box
    expect(raked(LENGTH, 11) - raked(LENGTH, 0)).toBeGreaterThan(2)
    for (const x of every(QUARTER, LENGTH, 1)) for (const y of every(0, 10, 1)) expect(half(x, y + 1)).toBeGreaterThanOrEqual(half(x, y))
  })
  it('sweep up in one line from the platform, and down again only under the window of the bow', () => {
    for (const x of every(QUARTER, WINDOW - 1, 0.5)) expect(sheer(x + 0.5), `at ${x}`).toBeGreaterThanOrEqual(sheer(x))
    expect(sheer(LENGTH)).toBeLessThan(sheer(WINDOW) - 2.5)
  })
  it('hold every wave of the stern within her side', () => {
    for (let n = 0; n < WAVES; n++) {
      const top = PLATFORM + (n + 1) * RISE
      expect(sheer(waveEdge(n, 1)), `wave ${n}`).toBeGreaterThan(top)
      for (const s of every(0, 1, 0.05)) if (n + 1 < WAVES) expect(waveEdge(n + 1, s)).toBeGreaterThan(waveEdge(n, s) + 1)
    }
    expect(PLATFORM + WAVES * RISE).toBeCloseTo(MAIN)
  })
})

describe('Aqualot on the board', () => {
  const count = (fine: 'high' | 'low' | 'far') => {
    const parts = [new Sculptor(), new Sculptor()] as const
    sculptYacht(...parts, fine)
    return parts.map(({ soFar }) => soFar.corners.length / 3)
  }
  it('is plainer on the lowest level, and plainest from afar, where nothing of her is glass', () => {
    const [high, low, far] = [count('high'), count('low'), count('far')]
    expect(high[1]).toBeGreaterThan(300)
    expect([low[1], far[1]]).toEqual([0, 0])
    expect(low[0]).toBeLessThan(high[0] / 2)
    expect(far[0]).toBeLessThan(3000)
  })
  it('has nothing that sticks out through her side, but her tender beside her', () => {
    const solid = new Sculptor()
    sculptYacht(solid, new Sculptor(), 'high')
    const { points } = solid.soFar
    for (let i = 0; i < points.length; i += 3) {
      const [x, y, z] = [points[i], points[i + 1], Math.abs(points[i + 2])]
      if (y < 0.5 || y > 9) continue // her long roofs reach out over her side
      const station = every(Math.max(0, x - 0.1), LENGTH, 0.25).find((at) => raked(at, y) >= x) ?? LENGTH
      expect(z, `${x.toFixed(1)}, ${y.toFixed(1)}`).toBeLessThan(half(station, y) + 0.35)
    }
  })
  it('is the same afar on every level, where she lies, and without an island', async () => {
    const build = await loadDream('aqualot-afar')
    expect(withShore('aqualot-afar', build)).toBe(build)
    const [low, high] = (['low', 'high'] as const).map((detail) => buildModel(build, detail).solid)
    expect(low.index!.count).toBe(high.index!.count)
    low.computeBoundingBox()
    expect(low.boundingBox!.min.y).toBeLessThan(-0.05)
    expect(low.boundingBox!.max.x - low.boundingBox!.min.x).toBeCloseTo(HULL, 0)
  })
  it('is not darkened by the flare of her own bow, and still shades her decks', async () => {
    const model = buildModel(await loadDream('aqualot-at-sea'), 'low')
    const { crowns, columns, rows, span: [x0, z0, width, depth] } = model.solid.userData.shelter
    const high = (x: number, z: number) => crowns[Math.floor((z / METRES - z0) / depth * rows) * columns + Math.floor(((x - LENGTH / 2) / METRES - x0) / width * columns)]
    const beyond = halfBeam(98) + 1.2
    expect(beyond).toBeLessThan(half(98, 10))
    expect(high(98, beyond)).toBeGreaterThan(0)
    letFlareBe(model)
    expect(high(98, beyond)).toBe(0)
    expect(high(60, 0)).toBeGreaterThan(200)
  })
})
