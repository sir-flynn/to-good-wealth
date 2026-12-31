/** What OpenStreetMap gives of a place, in metres: x east and z south of its middle, each outline as x, z, x, z. */
export interface OsmLayer {
  buildings: number[][]
  /** The outer edge of each stretch of water, then its islands. */
  water: number[][][]
  /** The outer edges alone. */
  areas: Record<string, number[][]>
  /** What is cut out of areas, such as a clearing in a wood, by the same kinds: which outline of its kind each is in, counted from 0, and then its own. */
  holes?: Record<string, number[][]>
  /** Width in metres, 1 for the lanes of a car park, then the line. */
  lines: number[][]
  hedges: number[][]
  /** For each building, metres to its ridge and to its eaves, and 1 where that is a guess. Without these the survey has them. */
  heights?: number[][]
  /** Courtyards and the pitches of stadiums, which are open to the sky: which of the buildings each is in, counted from 0, and then its outline. */
  yards?: number[][]
  /** For each building, what sort it is and the shape of its roof, empty where nobody has said. */
  kinds?: string[]
  roofs?: string[]
  /** The edge of the sea, with the land on the left. */
  coast?: number[][]
}

/** Trees from a picture of how tall they stand, where there is no survey. */
export interface CanopyLayer { trees: string }

/** What the survey gives of it. */
export interface SurveyLayer {
  /** Metres above the sea that its heights are counted from. */
  datum: number
  /** Where the lines of its grid of heights run, closer together near the middle. */
  cx: number[]
  cz: number[]
  /** Heights and tree crowns as whole numbers, in base64. */
  h: string
  /** How many of those numbers go to a metre of height: 20 unless it says. Among high mountains there are fewer. */
  per?: number
  /** The height of the sea, where there is any. The ground under it is lower. */
  sea?: number
  trees: string
  /** For each building outline: lowest and middle ground, and unless the map has them ridge, eaves, and 1 where the height is a guess. */
  buildings: number[][]
  /** The height of each stretch of water. */
  water: number[]
}

export interface Site extends Omit<SurveyLayer, 'buildings' | 'water'>, Pick<OsmLayer, 'areas' | 'holes' | 'lines' | 'hedges' | 'yards' | 'kinds' | 'roofs' | 'coast'> {
  /** Lowest and middle ground, ridge, eaves, 1 for a guess, then the outline. */
  buildings: number[][]
  water: { y: number; rings: number[][] }[]
}

const NOTHING: OsmLayer = { buildings: [], water: [], areas: {}, lines: [], hedges: [] }

/**
 * Sets the layers together again. Each is a set of data with a licence of its own, so this is only ever done in the browser. A
 * place of which only the ground is told has no layer but the survey.
 */
export function joinLayers({ osm = NOTHING, survey, canopy }: { osm?: OsmLayer; survey: SurveyLayer; canopy?: CanopyLayer }): Site {
  const { buildings, water, heights, ...drawn } = osm
  const { buildings: grounds, water: levels, ...land } = survey
  if (buildings.length !== grounds.length || water.length !== levels.length || (heights && heights.length !== buildings.length)) throw new Error('The layers of a place do not belong together')
  return {
    ...land, ...drawn,
    trees: canopy?.trees ?? land.trees,
    buildings: buildings.map((outline, i) => [...grounds[i], ...(heights?.[i] ?? []), ...outline]),
    water: water.map((rings, i) => ({ y: levels[i], rings })),
  }
}
