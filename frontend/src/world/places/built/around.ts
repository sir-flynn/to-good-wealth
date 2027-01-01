import { Color } from 'three'
import type { PlaceDetail } from '../detail'
import { Kit } from '../kit/building/Kit'
import type { Lamp } from '../kit/lamps'
import { lampLight } from '../kit/lamps'
import { saloon } from '../kit/land/cars'
import type { Pen } from '../kit/land/plan'
import { putTrees, standOf, tinted } from '../kit/land/planting'
import type { Ground } from '../kit/land/survey'
import type { Collector } from '../kit/parts'
import { addPeople, gather } from '../kit/people/gather'
import { tuft } from '../kit/plants/clipped'
import type { Random } from '../kit/random'
import { axesOf } from './ground'
import type { Made } from './kind'

const SEE_THROUGH = ['glassroof', 'window', 'pool', 'jet', 'foam']
/** What is less than a dot across from afar. */
const SMALL = /^(garden things|people|flowers|cars)/

/** Builds what one place has made for itself, in its own axes, on the land as it lies. */
export function buildMade(to: Collector, made: Made, ground: Ground, random: Random, detail: PlaceDetail) {
  const { toMap } = axesOf(made.turn)
  const at: Ground = (u, v) => ground(...toMap(u, v))
  const k = new Kit(random)
  k.fine = detail.mouldings
  k.group = 'own'
  const lamps: Lamp[] = []
  const whole = detail.garden === 'whole'
  made.build({
    k, at, random, detail, whole, lamps, to,
    plant(kind, trees, ring = 2) {
      putTrees(to, kind, ring, trees.map(({ at: [u, v], y = at(u, v) - 0.1, tint = tinted(random), turn = random() * 6.3, ...tree }) => standOf(kind, { ...tree, tint, turn, at: [u, y, v] })), detail, 'building', 'own trees')
    },
    people(groups, floor = at) {
      if (whole) addPeople(to, gather(groups, random), floor, random, { frame: 'building', casts: true, spare: 'detail' })
    },
    cars(spots) {
      if (!spots.length) return
      const stands = spots.map(({ at: [u, v], turn = 0, colour = '#17181c' }) => ({ at: [u, at(u, v) + 0.02, v] as const, turn, colour: new Color(colour) }))
      const about = { frame: 'building', receives: true, spare: 'detail' } as const
      to.crowd(to.shape('saloon', () => saloon().body), stands, { ...about, name: 'cars', finish: 'paint', casts: true })
      to.crowd(to.shape('saloon fittings', () => saloon().rest), stands.map((each) => ({ ...each, colour: undefined })), { ...about, name: 'cars fittings', finish: 'fittings' })
    },
    flowers(spots, kind = 'flower', always = false) {
      if (whole || always) to.crowd(to.shape(`tuft ${kind}`, () => tuft(kind)), spots.map(({ at: [u, v], y = at(u, v), size = 0.7, colour }) => ({ at: [u, y, v], turn: random() * 6.3, size, colour: new Color(colour) })), { name: `flowers ${kind}`, frame: 'building', finish: 'leaves', receives: true, spare: 'detail' })
    },
  })
  for (const { group, finish, shape } of k.raise()) {
    to.add(shape, { name: `${group} ${finish}`, frame: 'building', finish, casts: !SEE_THROUGH.includes(finish), receives: finish !== 'jet', ...(SMALL.test(group) && { spare: 'detail' }) })
  }
  if (lamps.length) lampLight(to, at, lamps)
}

/** Lets a place paint in its own axes over whatever has been painted. */
export function paintMade(pen: Pen, size: number, { turn = 0, paint }: Pick<Made, 'turn' | 'paint'>) {
  if (!paint) return
  const [c, s] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)]
  pen.save()
  pen.transform(c, -s, s, c, 0, 0)
  paint(pen, { size })
  pen.restore()
}

