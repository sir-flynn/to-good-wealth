import { Color } from 'three'
import type { PlaceDetail } from '../../detail'
import type { Collector, Frame, Stand } from '../parts'
import { grow, type Kind, NATURE } from '../plants/kinds'
import type { Random } from '../random'
import type { Finesse } from '../plants/crowns'
import type { Ring } from './trees'

/** How many of the trees of a country are of each kind, and what sets their colour apart. */
export interface Sort { kind: Kind; share: number; /** Its leaves are multiplied by this, more than 1 for lighter: autumn is about [1.6, 0.8, 0.5]. */ tint?: readonly [red: number, green: number, blue: number]; /** Only for trees between these heights. */ high?: readonly [from: number, to: number] }

export function sortFor(mix: readonly Sort[], high: number, random: Random): Sort {
  const fitting = mix.filter((each) => !each.high || (high >= each.high[0] && high <= each.high[1]))
  const some = fitting.length ? fitting : mix
  let left = random() * some.reduce((sum, { share }) => sum + share, 0)
  return some.find(({ share }) => (left -= share) <= 0) ?? some[some.length - 1]
}

export const tinted = (random: Random, [r, g, b]: readonly [number, number, number] = [1, 1, 1]) => {
  const light = 0.82 + random() * 0.36
  return new Color(r * light, g * light * (0.94 + random() * 0.12), b * light * (0.85 + random() * 0.25))
}

/** One tree set down by hand: where, how high in metres, and if it matters how wide from its stem, how turned, and its colour. */
export interface Planted { at: readonly [x: number, y: number, z: number]; high: number; wide?: number; turn?: number; tint?: Color }
export const standOf = (kind: Kind, { at, high, wide = high * NATURE[kind].wide, turn, tint }: Planted): Stand => ({ at, turn, size: [wide, high, wide], colour: tint })

/** From farther than this a tree is a few dots, and the plainest crown is enough. */
const PLAIN_BEYOND = { close: 650, near: 300 }

const whereOf = (ring: Ring | 3): keyof PlaceDetail['crowns'] => (ring > 1 ? 'close' : ring === 1 ? 'near' : 'far')
/** How finely a level draws a tree that stands there. */
export const finesseOf = (ring: Ring | 3, crowns: PlaceDetail['crowns']): Finesse => (ring > 2 ? 2 : crowns[whereOf(ring)])

/** Draws a crowd of one kind as finely as the level allows for where it stands: 2 close to the building, 1 near it, 0 far off. Ring 3 is for the few before the lens, which have every leaf at every level. */
export function putTrees(to: Collector, kind: Kind, ring: Ring | 3, stands: Stand[], detail: PlaceDetail, frame: Frame = 'map', name = 'trees') {
  const [where, finesse] = [whereOf(ring), finesseOf(ring, detail.crowns)]
  const shape = (fine: PlaceDetail['plain']) => to.shape(`${kind} ${fine}`, () => grow(kind, fine))
  to.crowd(shape(finesse), stands, {
    name: `${name} ${kind}${ring}`, frame, finish: 'leaves', casts: where !== 'far', receives: true, wood: where !== 'close', ...(where === 'far' && { spare: 'wood' }),
    ...(where !== 'far' && finesse !== detail.plain && { afar: { shape: shape(detail.plain), beyond: PLAIN_BEYOND[where] } }),
  })
}
