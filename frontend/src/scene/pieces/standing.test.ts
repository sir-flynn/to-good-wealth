import { expect, it } from 'vitest'
import { player } from '../../audio/director/fixtures'
import { RINGS, tileOf } from '../layout'
import { slotOf, standingAt } from './standing'

const all = [player('a', { pos: 3 }), player('b', { pos: 3 }), player('c', { ring: 'outer', pos: 3 })]

it('shares a space between the pieces on it, and nobody else', () => {
  expect(slotOf(all[0], all)).not.toEqual(slotOf(all[1], all))
  expect(slotOf(all[2], all)).toEqual(slotOf(all[2], [all[2]]))
})

it('stands every piece on its own space', () => {
  for (const ring of ['inner', 'outer'] as const) {
    for (let pos = 0; pos < 24; pos++) {
      const [x, y, z] = standingAt({ id: 'a', ring, pos }, [{ id: 'a', ring, pos }])
      const [tx, ty, tz] = tileOf(ring, pos).position
      expect(y).toBe(ty)
      expect(Math.max(Math.abs(x - tx), Math.abs(z - tz))).toBeLessThan(RINGS[ring].pitch / 2)
    }
  }
})
