import { describe, expect, it } from 'vitest'
import { entryOf, GATE_OUT } from '../models/dreams/entries'
import { DREAM_IDS, type Ring } from '../net/protocol'
import { DREAM_PLOTS, PLOT_SCALE, RINGS, slot, standingOn, STEP_WIDTH, tileAt, tileOf } from './layout'
import { DREAM_SPACES, ringCount } from './spaces'

describe.each<Ring>(['inner', 'outer'])('%s ring', ring => {
  const n = ringCount(ring)
  const tiles = Array.from({ length: n }, (_, i) => tileOf(ring, i))

  it('has one tile for every space, a pitch apart and closed', () => {
    tiles.forEach((t, i) => {
      const next = tiles[(i + 1) % n].position
      expect(Math.hypot(next[0] - t.position[0], next[2] - t.position[2])).toBeCloseTo(RINGS[ring].pitch)
    })
    expect(new Set(tiles.map(t => t.position.map(v => v.toFixed(3)).join())).size).toBe(n)
  })

  it('faces every tile towards the next', () => {
    tiles.forEach((t, i) => {
      const next = tiles[(i + 1) % n].position
      expect(next[0] - t.position[0]).toBeCloseTo(Math.sin(t.rotation) * RINGS[ring].pitch)
      expect(next[2] - t.position[2]).toBeCloseTo(Math.cos(t.rotation) * RINGS[ring].pitch)
    })
  })

  it('finds each space from a point on it', () => {
    tiles.forEach((t, i) => {
      expect(tileAt(ring, t.position[0] + 0.4, t.position[2] - 0.4)).toBe(i)
    })
  })

  it('finds nothing over the court or the open water', () => {
    expect(tileAt(ring, 0, 0)).toBeNull()
    expect(tileAt(ring, 20, 0)).toBeNull()
  })
})

it('gives up to six pieces on one space their own spot', () => {
  for (let count = 1; count <= 6; count++) {
    const spots = Array.from({ length: count }, (_, i) => slot(i, count))
    expect(new Set(spots.map(s => `${s.along},${s.across}`)).size).toBe(count)
  }
})

describe.each(DREAM_PLOTS.map((plot, i) => ({ i, plot })))('the way to plot $i', ({ i, plot }) => {
  const { path } = plot

  it('leaves the board at the middle of its own space', () => {
    const { position: [x, , z], out } = tileOf('outer', DREAM_SPACES[i])
    const step = RINGS.outer.pitch / 2 + STEP_WIDTH
    expect(path[0][0]).toBeCloseTo(x + out[0] * step)
    expect(path[0][1]).toBeCloseTo(z + out[1] * step)
  })

  it('comes to the way in of every dream', () => {
    const [x, z] = path[path.length - 1]
    for (const sculpture of [...DREAM_IDS, 'aqualot-berth'] as const) {
      const { side, slide } = entryOf(sculpture)
      const { position, rotation } = standingOn(plot, sculpture)
      const way = (side * Math.PI) / 180
      const gate = [Math.sin(way) * GATE_OUT + Math.cos(way) * slide, Math.cos(way) * GATE_OUT - Math.sin(way) * slide].map(v => v * PLOT_SCALE)
      expect(position[0] + gate[0] * Math.cos(rotation) + gate[1] * Math.sin(rotation), sculpture).toBeCloseTo(x)
      expect(position[2] + gate[1] * Math.cos(rotation) - gate[0] * Math.sin(rotation), sculpture).toBeCloseTo(z)
    }
  })

  it('keeps clear of the other ways', () => {
    for (const other of DREAM_PLOTS) {
      if (other === plot) continue
      const nearest = Math.min(...path.flatMap(([x, z]) => other.path.map(([ox, oz]) => Math.hypot(x - ox, z - oz))))
      expect(nearest).toBeGreaterThan(2)
    }
  })
})
