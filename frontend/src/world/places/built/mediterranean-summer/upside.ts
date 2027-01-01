import type { Bag, Solid } from '../../kit/building/Solid'
import type { Collector, Stand } from '../../kit/parts'
import { shapeOf, values } from '../../kit/shape'

/** What the water shows of a boat: the same upside down, for the finish that lays it flat on the water. It is set down as often as the boat is. */
export function raiseUpside(boat: Solid, to: Collector, name: string, stands: Stand[], skip: readonly string[]) {
  const whole: Pick<Bag, 'position' | 'normal' | 'color' | 'index'> = { position: [], normal: [], color: [], index: [] }
  for (const [finish, { position, normal, color, index }] of boat.bags) {
    if (skip.includes(finish)) continue
    const first = whole.position.length / 3
    for (let i = 0; i < position.length; i += 3) whole.position.push(position[i], -position[i + 1], position[i + 2])
    for (const each of normal) whole.normal.push(each)
    for (const each of color) whole.color.push(each)
    for (let i = 0; i < index.length; i += 3) whole.index.push(first + index[i], first + index[i + 2], first + index[i + 1])
  }
  const shape = shapeOf({ position: values(whole.position, 3), normal: values(whole.normal, 3), color: values(whole.color, 3) }, whole.index)
  to.crowd(to.shape(`${name} upside`, () => shape), stands, { name: `water under ${name}`, frame: 'building', finish: 'upside' })
}
