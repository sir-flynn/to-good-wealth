import { expect, it } from 'vitest'
import { Sculptor } from '../sculpt/Sculptor'
import { finish } from '../sculpt/finish'
import { curvedPanel } from './curved'

it('winds every face of a bent panel the way its normals point', () => {
  const s = new Sculptor()
  curvedPanel(s, { depth: [1, 1.1], y: [0, 0.5], arc: [-0.6, 0.4], steps: 4, finish: finish('#fff', 1) })
  const { attributes: { position, normal }, index } = s.build()
  const at = (attribute: typeof position, i: number) => [attribute.getX(i), attribute.getY(i), attribute.getZ(i)]
  for (let i = 0; i < index!.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => at(position, index!.getX(i + k)))
    const [u, v] = [b.map((n, k) => n - a[k]), c.map((n, k) => n - a[k])]
    const facing = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const n = at(normal, index!.getX(i))
    expect(facing.reduce((sum, value, k) => sum + value * n[k], 0)).toBeGreaterThan(0)
  }
})
