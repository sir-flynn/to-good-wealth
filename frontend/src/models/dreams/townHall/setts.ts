import { finish, PATTERN } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placer } from '../../kit/placing/placer'

const stone = { pattern: PATTERN.stone }
const SETTS: Finish[] = [finish('#8d7a90', 0.9, stone), finish('#a18da0', 0.9, stone), finish('#7f6c86', 0.9, stone)]

/** Rows of worn stone setts over the market place, laid with staggered joints and left out where something stands. */
export function setts(s: Sculptor, high: boolean, isFree: (x: number, z: number) => boolean): void {
  const put = placer(s, 0)
  const random = seeded(17)
  const row = high ? 0.075 : 0.17
  const length = row * 1.7
  const joint = 0.009
  for (let r = 0; r * row < 2.8; r++) {
    const z = -1.4 + r * row
    for (let c = 0; c * length < 2.3; c++) {
      const x = -1.4 + c * length + (r % 2 ? length / 2 : 0)
      const finishAt = SETTS[Math.floor(random() * SETTS.length)]
      const lift = random() * 0.003
      if (x + length > 0.92 || z + row > 1.42 || !isFree(x + length / 2, z + row / 2)) continue
      put([x, x + length - joint], [0.09, 0.101 + lift], [z, z + row - joint], finishAt)
    }
  }
}
