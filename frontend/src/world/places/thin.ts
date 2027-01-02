import type { PlaceDetail } from './detail'
import type { Part } from './kit/parts'

/** How a part is drawn just now. */
export interface Drawn {
  /** Its simpler shape will do from here. */
  plain: boolean
  /** How much of its crowd, from 0 for nothing. */
  share: number
}

/**
 * What may be left out from so many metres away. `calm` is 0 in the middle of a move and 1 at rest. Windows, lamps, the ground and the
 * trees by the building are never on the list, and neither is the halo.
 */
export function thinned({ afar, spare }: Pick<Part, 'afar' | 'spare'>, metres: number, calm: number, { movingTrees, detailWithin }: Pick<PlaceDetail, 'movingTrees' | 'detailWithin'>): Drawn {
  return {
    plain: afar !== undefined && metres > afar.beyond,
    share: spare === 'wood' ? movingTrees + (1 - movingTrees) * calm : spare === 'detail' && metres > detailWithin ? 0 : 1,
  }
}
