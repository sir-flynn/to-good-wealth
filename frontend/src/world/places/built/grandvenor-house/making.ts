import { Kit } from '../../kit/building/Kit'
import type { Made, Work } from '../kind'
import { air } from './air'
import { furniture, gardenSide } from './back'
import { estate } from './estate'
import { gate } from './gate'
import { grounds } from './grounds'
import { house } from './house'
import { shine } from './lamps'
import { CAR, CAR_TURN, LANE, LAWN } from './measures'
import { neighbours } from './neighbours'
import { paint } from './paint'
import { couple, gardener } from './people'
import { porch } from './porch'
import { reader } from './reader'
import { wood } from './wood'
import { smooth } from '../../kit/noise'

/** These let light through, or make it. */
const NO_SHADE = ['window', 'glow', 'railing', 'farWood']
type Blooms = Parameters<Work['flowers']>[0][number]

/** The couple, the car they came in, and somebody at work in the beds. */
function life(work: Work) {
  const { to, at, whole, detail } = work
  couple(work, 0.35, 10.6, Math.PI + 0.04)
  if (!whole) return
  if (detail.corners) gardener(work, -16.6, 12.2, 0.9)
  const [u, v] = CAR
  to.crowd(to.shape('estate car', estate), [{ at: [u, at(u, v) + 0.02, v], turn: CAR_TURN }], { name: 'cars estate', frame: 'building', finish: 'coach', casts: true, receives: true, spare: 'detail' })
}

/** Grandvenor House at the end of its drive, with its garden behind it and its pines on every side. */
export const made: Made = {
  turn: 45,
  clears: [{ at: [0, 0], within: 460 }],
  finer: { step: 4.5, reach: 45 },
  /** Level under the house, the court and the lawn behind; the lane as even as it can be; and the land as it is beyond. */
  ground(u, v, y, was) {
    const apart = Math.hypot(Math.max(0, Math.abs(u) - 20), Math.max(0, v - 19, LAWN.to - 3 - v))
    const lane = was(u, LANE)
    const land = y + (lane - y) * smooth(7, 3, Math.abs(v - LANE)) * smooth(70, 50, Math.abs(u))
    return land * smooth(0, 30, apart)
  },
  look: { land: { base: ['#3d4b2f', 0.86], tufts: ['84,70,44', '70,80,38', '104,92,56'] } },
  near: { x: -90, z: -84, span: 180 },
  /**
   * Whatever shares a finish is joined and drawn in one go: everything that is built, all the flowers, and every lamp's light. Finishes are drawn
   * in the order in which they are first named here, so what is built goes before the trees, or the card would work out every leaf behind the house.
   */
  build(work) {
    const { random, detail, whole, to } = work
    const kit = () => Object.assign(new Kit(random), { fine: detail.mouldings })
    const raise = (k: Kit) => { for (const { finish, shape } of k.raise()) to.add(shape, { name: `own ${finish}`, frame: 'building', finish, casts: !NO_SHADE.includes(finish), receives: true }) }
    const blooms: Record<'flower' | 'hedge', Blooms[]> = { flower: [], hedge: [] }
    const trees: Parameters<Work['plant']>[] = []
    const all: Work = { ...work, k: kit(), plant: (...some) => { trees.push(some) }, flowers(spots, kind = 'flower', always = false) { if (whole || always) blooms[kind].push(...spots) } }
    house(all.k)
    porch(all.k)
    gardenSide(all.k)
    grounds(all)
    furniture(all)
    const lights = [...gate(all), reader(all), ...neighbours(all)]
    life(all)
    raise(all.k)
    const far = kit()
    wood({ ...all, k: far })
    for (const some of trees) work.plant(...some)
    for (const kind of ['flower', 'hedge'] as const) work.flowers(blooms[kind], kind, true)
    raise(far)
    air(work)
    shine(work, lights)
  },
  paint,
}
