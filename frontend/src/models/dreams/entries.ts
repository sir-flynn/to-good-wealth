import type { SculptureId } from './load/loadDream'

/**
 * Where a dream is entered. `side` is the side of its plinth that has the way in, in degrees: 0 for +z, its front, and 90 for +x. `slide` is
 * how far that is from the middle of the side, towards the right of whoever arrives.
 */
export interface Entry {
  side: number
  slide: number
  /** How far the paving runs on over the dream's own water, to where its land or its dock begins. */
  over?: number
}

/** From the middle of a sculpture to where its shore meets the causeway, in its own units. */
export const GATE_OUT = 2.05 / 1.15

const FRONT: Entry = { side: 0, slide: 0 }

/** Every dream not named here is entered at the middle of its front. */
const ENTRIES: Partial<Record<SculptureId, Entry>> = {
  'alpine-winter': { side: 0, slide: 0.1 }, // between the castle and the ski tracks
  'ancient-forest': { side: 0, slide: -0.62 }, // the foot of the boardwalk
  'aqualot-berth': { side: 180, slide: -0.3 }, // the quay, with the jetty beyond it
  'childrens-library': { side: 0, slide: -0.5 }, // the foot of the steps
  'city-farm': { side: 0, slide: 0.58 }, // the garden path
  'equestrian-estate': { side: 0, slide: -0.55 }, // the drive, beside the horsebox
  'fairway-tour': { side: 0, slide: -0.55 }, // the green, with the bridge beside it
  'film-festival': { side: 0, slide: 0.33 }, // the red carpet
  'finca-cortesin': { side: 0, slide: -0.55 }, // the lawn before the arches
  'grandvenor-house': { side: 0, slide: 0.62 }, // the gate piers of the drive
  'island-escape': { side: 0, slide: 0.9 }, // the beach, where the boardwalk begins
  'lake-cabin': { side: 0, slide: -0.12, over: 0.22 }, // the end of the dock
  'mediterranean-summer': { side: 0, slide: 0.95, over: 0.34 }, // the end of the quay
  'queensdown-house': { side: 90, slide: 0.2 }, // the chalk drive
  'seven-wonders': { side: 0, slide: 0.42 }, // between the felucca and the Taj Mahal
  starbonne: { side: 0, slide: -0.95 }, // the garden steps
  'top-table': { side: 0, slide: 0.5 }, // the lawn, beside the fountain
  'town-hall': { side: 0, slide: -0.2 }, // the square
}

export const entryOf = (sculpture: SculptureId | null): Entry => (sculpture && ENTRIES[sculpture]) || FRONT
