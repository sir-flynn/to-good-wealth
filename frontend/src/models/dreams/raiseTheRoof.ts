import { Vector3 } from 'three'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { olive } from '../kit/plants/garden'
import { seeded } from '../sculpt/random'
import { placer } from '../kit/placing/placer'
import { church } from './raiseTheRoof/church'
import { rockRim } from './raiseTheRoof/rockRim'
import { newRoof } from './raiseTheRoof/newRoof'
import { siteGoods } from './raiseTheRoof/siteGoods'
import { trodden } from './raiseTheRoof/tuff'

/**
 * Bete Giyorgis at Lalibela: a cross-shaped church cut downwards out of the living rock, standing in its own pit.
 * The new roof is timber on slim masts that never touch the church, half boarded so the carved crosses still show beneath.
 */
export const buildRaiseTheRoof: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const put = placer(solid, high ? 0.006 : 0)
  put([-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  put([-1.42, 1.42], [0.05, 0.1], [-1.42, 1.42], trodden, { bevel: 0 })

  rockRim(solid, high)
  church(solid, high)
  newRoof(solid, high)
  siteGoods(solid, high)

  const random = seeded(61)
  const leaves = high ? 420 : 140
  olive(solid, new Vector3(-1.2, 1.02, -1.18), 0.5, leaves, random)
  olive(solid, new Vector3(1.22, 0.98, -1.2), 0.42, leaves * 0.8, random)
  olive(solid, new Vector3(-1.27, 0.52, -0.2), 0.3, leaves * 0.5, random)
}
