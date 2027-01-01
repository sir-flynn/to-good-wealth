import { chance } from '../../kit/random'
import { flat } from '../curves'
import type { Country } from '../kind'
import { towards, TURN } from './measures'

const [C, S] = [Math.cos(TURN * Math.PI / 180), Math.sin(TURN * Math.PI / 180)]
/** East and south of a spot of the place's own axes. */
const onMap = (u: number, v: number): [number, number] => [u * C + v * S, -u * S + v * C]
const hill = (x: number, z: number, bearing: number, far: number, high: number, wide: number) => {
  const [u, v] = towards(bearing, far)
  const [hx, hz] = onMap(u, v)
  return high * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (2 * wide * wide))
}
const random = chance(228)
const box = (u0: number, v0: number, u1: number, v1: number) => flat([onMap(u0, v0), onMap(u1, v0), onMap(u1, v1), onMap(u0, v1)])

/** High open country: falling gently to a valley in the west, and behind the yard a dip and a long rounded hill. */
export const country: Country = {
  height: (x, z) => -Math.min(34, Math.max(0, -x / 30)) * (x < -900 ? Math.max(0.35, 1 + (x + 900) / 2600) : 1) - 5 * Math.exp(-((x - 210) ** 2) / 11000) + hill(x, z, 105, 960, 42, 360) + hill(x, z, 122, 1050, 48, 420) + hill(x, z, 75, 1300, 34, 480)
    + 62 * (1 - Math.exp(-(((Math.max(0, -x - 900)) / 1500) ** 2))) * (0.75 + 0.25 * Math.sin(z / 1100 + x / 1700)) + 14 * Math.sin(x / 1900 + 0.6) * Math.sin(z / 1500 + 1) * Math.min(1, Math.hypot(x, z) / 2500) + Math.sin(z / 120) * 0.5 * Math.min(1, Math.hypot(x, z) / 200),
  // a few stone houses along a lane in the valley, where the church stands
  houses: Array.from({ length: 13 }, (_, i) => {
    const [u, v] = towards(246, 800)
    const [x, z] = onMap(u + (i - 6) * 27 + (i > 5 ? 34 : -22), v + (i % 2 ? 34 : -28) + random() * 14)
    return [x, z, 7 + random() * 2, 11 + random() * 7, 8] as const
  }),
  // the wood lies 95 m to the left of the yard
  trees: Array.from({ length: 130 }, () => {
    const [x, z] = onMap(-178 - random() * 130, -120 + random() * 250)
    return [x, z, 13 + random() * 4, 3.6 + random() * 1.6] as const
  }),
  areas: {
    wood: [box(-300, -140, -95, 140)],
    field: [box(-230, 330, 40, 560), box(-400, 560, 40, 820), box(-90, -205, 90, -110), box(-240, -520, -20, -350), box(160, -700, 420, -520)],
    heath: [box(130, 340, 330, 560), box(100, -520, 300, -345)], rough: [box(-90, 170, 130, 330), box(-20, -345, 96, -205), box(-400, -700, -60, -520)],
  },
  colour: '#76843f',
}
