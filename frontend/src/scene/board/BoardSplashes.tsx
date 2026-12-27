import { Drips, type Eaves } from '../../environment/rainwater/Drips'
import { Splashes } from '../../environment/rainwater/Splashes'
import type { Ring } from '../../net/protocol'
import { RINGS, tileOf } from '../layout'
import { ringCount } from '../spaces'
import { RING_NAMES } from './geometry'
import { seeded } from './noise'

const PER_TILE = 7
const DRIPS = 130
/** How far outside the paving the outer face of its kerb is. */
const CLEAR = 0.075

/** Several places on every space, as (x, y, z, seed), in an order that spreads any share of them over the whole board. */
function boardSpots(): Float32Array {
  const random = seeded(71)
  const tiles = RING_NAMES.flatMap(ring => Array.from({ length: ringCount(ring) }, (_, i) => ({ at: tileOf(ring, i).position, pitch: RINGS[ring].pitch })))
  return Float32Array.from(Array.from({ length: PER_TILE }).flatMap(() => tiles.flatMap(({ at: [x, y, z], pitch }) => [
    x + (random() - 0.5) * pitch * 0.5, y, z + (random() - 0.5) * pitch * 0.5, random(),
  ])))
}

/** Places along the outer edge of each terrace, just clear of its kerb. */
function edgesOf(ring: Ring): Eaves {
  const random = seeded(37)
  const { across, deep, pitch, top } = RINGS[ring]
  const [x, z] = [(across * pitch) / 2 + CLEAR, (deep * pitch) / 2 + CLEAR]
  const spots = Float32Array.from(Array.from({ length: DRIPS }, () => {
    const [along, side] = [random() * 2 - 1, random() < 0.5 ? -1 : 1]
    return random() < x / (x + z) ? [along * x, top - 0.05, side * z, random()] : [side * x, top - 0.05, along * z, random()]
  }).flat())
  return { spots, falls: new Float32Array(DRIPS).fill(ring === 'outer' ? 0.1 : top - 0.05) }
}

const SPOTS = boardSpots()
const EDGES = RING_NAMES.map(ring => ({ ring, eaves: edgesOf(ring) }))

/** Rain leaping off the paving and running over its edges. */
export const BoardSplashes = () => (
  <>
    <Splashes spots={SPOTS} size={0.085} wander={0.45} />
    {EDGES.map(({ ring, eaves }) => <Drips key={ring} eaves={eaves} />)}
  </>
)
