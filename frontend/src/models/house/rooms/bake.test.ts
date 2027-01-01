import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { Sculptor } from '../../sculpt/Sculptor'
import { atOnce, bake, type Room } from './bake'
import { paper } from './finishes'
import { Setting } from './setting'

const ROOM: Room = { bounds: null, glazed: [], zone: () => 0, bounce: [0, 0, 0] }

/** The lamplight on a sheet on the floor, a metre below a lamp, with whatever is put between them. */
function under(between: (r: Setting) => void): number {
  const setting = new Setting('soft', 'rooms')
  setting.lamp([0, 1, 0], [1, 1, 1])
  between(setting)
  const sheet = new Sculptor()
  sheet.quad(...([[-0.1, 0.1], [0.1, 0.1], [0.1, -0.1], [-0.1, -0.1]] as const).map(([x, z]) => sheet.vertex(new Vector3(x, 0, z), new Vector3(0, 1, 0), paper)) as [number, number, number, number])
  return Math.max(...atOnce(bake(sheet.build(), setting, ROOM, 'soft', () => 0)).light.filter((_, i) => i % 4 === 0))
}

it('puts what stands below a tray in its shade, and not what stands beside it', () => {
  const open = under(() => {})
  expect(open).toBeGreaterThan(50)
  expect(under((r) => r.shade([-0.3, 0.3], [0.5, 0.52], [-0.3, 0.3]))).toBe(0)
  expect(under((r) => r.shade([0.6, 1.2], [0.5, 0.52], [-0.3, 0.3]))).toBe(open)
})
