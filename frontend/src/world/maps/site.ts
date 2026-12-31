/** What OpenStreetMap gives of a place, in metres: x east and z south of its middle, each outline as x, z, x, z. */
export interface OsmLayer {
  buildings: number[][]
  /** The outer edge of each stretch of water, then its islands. */
  water: number[][][]
  areas: Record<string, number[][]>
  /** Width in metres, 1 for the lanes of a car park, then the line. */
  lines: number[][]
  hedges: number[][]
}

/** What the survey gives of it. */
export interface SurveyLayer {
  /** Metres above the sea that its heights are counted from. */
  datum: number
  /** Where the lines of its grid of heights run, closer together near the middle. */
  cx: number[]
  cz: number[]
  /** Heights and tree crowns as whole numbers, in base64. */
  h: string
  trees: string
  /** For each building outline: lowest and middle ground, ridge, eaves, and 1 where the height is a guess. */
  buildings: number[][]
  /** The height of each stretch of water. */
  water: number[]
}

export interface Site extends Omit<SurveyLayer, 'buildings' | 'water'>, Pick<OsmLayer, 'areas' | 'lines' | 'hedges'> {
  /** Lowest and middle ground, ridge, eaves, 1 for a guess, then the outline. */
  buildings: number[][]
  water: { y: number; rings: number[][] }[]
}

/** Sets the layers together again. Each is a set of data with a licence of its own, so this is only ever done in the browser. */
export function joinLayers({ osm, survey }: { osm: OsmLayer; survey: SurveyLayer }): Site {
  if (osm.buildings.length !== survey.buildings.length || osm.water.length !== survey.water.length) throw new Error('The layers of a place do not belong together')
  const { datum, cx, cz, h, trees } = survey
  const { areas, lines, hedges } = osm
  return {
    datum, cx, cz, h, trees, areas, lines, hedges,
    buildings: osm.buildings.map((outline, i) => [...survey.buildings[i], ...outline]),
    water: osm.water.map((rings, i) => ({ y: survey.water[i], rings })),
  }
}
