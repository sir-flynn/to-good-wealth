import type { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import * as Kit from '../../kit/finishes'
import { grassTuft, rosette } from '../../kit/plants/garden'
import { conifer, cypress } from '../../kit/plants/sprays'
import { tuft } from '../../kit/plants/tuft'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import * as Alpine from '../alpineWinter/finishes'
import * as Links from '../fairwayTour/finishes'
import * as Finca from '../fincaCortesin/finishes'
import type { SculptureId } from '../load/loadDream'
import * as Park from '../namesakePark/finishes'
import * as Downs from '../queensdownHouse/finishes'

type Plant = (s: Sculptor, at: Vector3, high: boolean, random: Random) => void

/** What the land is made of from the top down, how many rocks lie along it and how large, and what grows there. */
export interface ShoreKind { top: Finish; bank: Finish; rock: Finish; rocks: number; size: number; plant?: Plant; plants: number }

const grass = (tall: number): Plant => (s, at, high, random) => grassTuft(s, at, tall, high ? 9 : 4, random)
const clump = (finish: Finish): Plant => (s, at, high, random) => tuft(s, at, 0.08, high ? 7 : 4, 0.5, 0.014, finish, random)
const agave: Plant = (s, at, high) => rosette(s, at, 0.085, high ? 11 : 6)
const spruce = (snow?: Finish): Plant => (s, at, high, random) => conifer(s, at, 0.3 + random() * 0.16, 0.1, { high, finish: Alpine.spruce, snow }, random)

const DOWNS: ShoreKind = { top: Downs.downland, bank: Downs.chalk, rock: Downs.chalk, rocks: 20, size: 0.09, plant: grass(0.07), plants: 26 }
const LINKS: ShoreKind = { top: Links.rough, bank: Links.sand, rock: P.granite, rocks: 14, size: 0.08, plant: grass(0.1), plants: 34 }
const DESERT: ShoreKind = { top: P.desertSand, bank: P.granite, rock: P.granite, rocks: 32, size: 0.15, plant: agave, plants: 10 }
const SNOW: ShoreKind = { top: Alpine.snow, bank: Alpine.rock, rock: Alpine.rockDark, rocks: 28, size: 0.13, plant: spruce(Alpine.snow), plants: 9 }
const SOUTH: ShoreKind = {
  top: Finca.lawn, bank: P.sandstone, rock: P.sandstone, rocks: 24, size: 0.12, plants: 7,
  plant: (s, at, high, random) => cypress(s, at, 0.3 + random() * 0.2, high, Finca.cypressLeaf, random),
}
const PARK: ShoreKind = { top: Park.lawn, bank: P.bladeStone, rock: P.bladeStone, rocks: 24, size: 0.11, plant: clump(Park.lime), plants: 24 }
const FOREST: ShoreKind = { top: Kit.grassDeep, bank: P.granite, rock: P.granite, rocks: 26, size: 0.12, plant: spruce(), plants: 8 }
const EARTH: ShoreKind = { top: Kit.earth, bank: P.sandstone, rock: P.sandstone, rocks: 24, size: 0.12, plant: grass(0.08), plants: 20 }
const BEACH: ShoreKind = { top: P.desertSand, bank: Links.sand, rock: P.granite, rocks: 14, size: 0.09, plant: grass(0.09), plants: 12 }
/** For a dream that is itself on the water: a ring of low rocks round a stretch of sea. */
const SKERRY: ShoreKind = { top: P.granite, bank: P.bladeStone, rock: P.granite, rocks: 30, size: 0.16, plants: 0 }

const KINDS: Partial<Record<SculptureId, ShoreKind>> = {
  'alpine-winter': SNOW, 'ancient-cities': EARTH, 'ancient-forest': FOREST, 'city-farm': PARK, 'equestrian-estate': DOWNS, 'fairway-tour': LINKS,
  'film-festival': BEACH, 'finca-cortesin': SOUTH, 'founders-abroad': EARTH, 'invisible-house': DESERT, 'island-escape': BEACH, 'lake-cabin': FOREST,
  'mediterranean-summer': SOUTH, 'ocean-watch': SKERRY, 'photo-safari': { ...EARTH, top: Links.sand }, 'queensdown-house': DOWNS, 'race-crew': SKERRY,
  'raise-the-roof': EARTH, 'seven-wonders': DESERT, starbonne: SOUTH, 'vegas-modest': DESERT, 'year-of-jets': LINKS,
}

export const kindOf = (id: SculptureId): ShoreKind => KINDS[id] ?? PARK

/** Dreams whose own ground runs uphill to an edge. Along the rest, what stands high there is a roof. */
const HILLY: SculptureId[] = ['alpine-winter', 'founders-abroad', 'lake-cabin', 'mediterranean-summer', 'queensdown-house', 'raise-the-roof', 'starbonne']

/** The highest the shore of a dream begins, in the model's own units. */
export const highestOf = (id: SculptureId) => (HILLY.includes(id) ? 0.42 : 0.23)
