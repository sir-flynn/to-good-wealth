import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { DREAM_IDS } from '../../../net/protocol'
import { buildModel } from '../../sculpt/model'
import { entryOf, GATE_OUT } from '../entries'
import { loadDream, type SculptureId } from '../load/loadDream'
import { SHORE_FROM } from './shoreline'
import { withShore } from './withShore'

const LIMIT = { low: 2700, high: 9000 }
const DOWN = new Vector3(0, -1, 0)
/** The most anybody climbs from one flag to the next, the height of a causeway and the highest paving, in the model's own units. */
const STEP = 0.075
const CAUSEWAY = 0.174
const HIGHEST = 0.25
/** Leaves may hang over the way, but no lower than this. */
const HEADROOM = 0.45
const HALF_WAY = 0.28

const triangles = ({ solid }: ReturnType<typeof buildModel>) => solid.index!.count / 3

it.each<SculptureId>([...DREAM_IDS, 'aqualot-berth'])('%s has an island of its own, with open paving from the causeway to its ground', async (id) => {
  const build = await loadDream(id)
  const { side, slide, over = 0 } = entryOf(id)
  const way = (side * Math.PI) / 180
  for (const detail of ['low', 'high'] as const) {
    const model = buildModel(withShore(id, build), detail)
    expect(triangles(model) - triangles(buildModel(build, detail))).toBeLessThan(LIMIT[detail])
    expect(Array.from(model.solid.attributes.position.array).every(Number.isFinite)).toBe(true)

    const island = new Mesh(model.solid)
    const { min, max } = new Box3().setFromObject(island)
    expect(Math.max(-min.x, max.x, -min.z, max.z)).toBeLessThan(2.5)
    expect(max.y).toBeLessThanOrEqual(2.2)
    const heightAt = (out: number, across: number) => {
      const from = new Vector3(Math.sin(way) * out + Math.cos(way) * across, HEADROOM, Math.cos(way) * out - Math.sin(way) * across)
      return new Raycaster(from, DOWN).intersectObject(island)[0]?.point.y ?? -1
    }
    for (const aside of [-HALF_WAY, -0.1, 0.1, HALF_WAY]) {
      let last = CAUSEWAY
      for (let out = GATE_OUT; out > SHORE_FROM - over; out -= 0.04) {
        const here = heightAt(out, slide + aside)
        expect(here, `${detail}, ${out.toFixed(2)} out`).toBeGreaterThan(0.06)
        expect(here).toBeLessThan(HIGHEST)
        expect(Math.abs(here - last)).toBeLessThan(STEP)
        last = here
      }
    }
  }
})

it('leaves Aqualot at sea', async () => {
  const build = await loadDream('aqualot-at-sea')
  expect(withShore('aqualot-at-sea', build)).toBe(build)
})
