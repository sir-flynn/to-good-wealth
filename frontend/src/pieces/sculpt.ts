import type { BufferGeometry } from 'three'
import type { PieceId } from '../net/protocol'
import type { Detail } from './kit/finishes'
import { Sculpture } from './kit/Sculpture'
import { austereMerton } from './models/austereMerton'
import { balloon } from './models/balloon'
import { camper } from './models/camper'
import { ferocci } from './models/ferocci'
import { flamingo } from './models/flamingo'
import { golfBuggy } from './models/golfBuggy'
import { greyhound } from './models/greyhound'
import { helicopter } from './models/helicopter'
import { horse } from './models/horse'
import { jet } from './models/jet'
import { paperPlane } from './models/paperPlane'
import { piano } from './models/piano'
import { roadster } from './models/roadster'
import { sailingBoat } from './models/sailingBoat'
import { scooter } from './models/scooter'
import { seaplane } from './models/seaplane'
import { speedboat } from './models/speedboat'
import { suitcase } from './models/suitcase'
import { swanPedalo } from './models/swanPedalo'
import { topHat } from './models/topHat'
import { vintageRacer } from './models/vintageRacer'
import { voltaire } from './models/voltaire'
import { windhover } from './models/windhover'
import { yacht } from './models/yacht'

const SCULPTORS: Record<PieceId, (s: Sculpture) => void> = {
  roadster, camper, scooter, 'vintage-racer': vintageRacer, 'golf-buggy': golfBuggy, 'austere-merton': austereMerton, ferocci, voltaire,
  yacht, 'sailing-boat': sailingBoat, speedboat, seaplane, 'swan-pedalo': swanPedalo, windhover,
  jet, helicopter, balloon, 'paper-plane': paperPlane,
  greyhound, horse, flamingo, suitcase, 'top-hat': topHat, piano,
}

/** One merged geometry with a group per finish, in the order of FINISHES. */
export function sculpt(piece: PieceId, detail: Detail): BufferGeometry {
  const sculpture = new Sculpture(detail)
  SCULPTORS[piece](sculpture)
  return sculpture.build()
}
