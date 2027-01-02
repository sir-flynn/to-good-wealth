import type { Site } from '../../maps/site'
import { readSurvey } from '../kit/land/survey'
import { base64, levelled, type Relief } from './level'
import { sortBuildings } from './read'
import { AFLOAT, type OursKind, TOLD } from './told'
import { apart, type Look } from './view'

/** Buildings of ours that need level ground, and how far round the spot, for each metre of what is seen. */
const PADS: Partial<Record<OursKind, number>> = { villa: 0.42, estate: 0.55, cabin: 0.6, barn: 0.6, jet: 0.62, chalet: 0.24, institute: 0.6, park: 0.6 }
/** How far from its walls the ground is let down to the place's own door, and over how many metres it then climbs again. */
const [APRON, CLIMB] = [9, 20]
/** The lagoon under rooms that stand in the water. */
const LAGOON = { reach: 48, deep: 1.6 }

const eased = (value: number) => {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

/** Levels a place, and beds its own building in: nothing buries its door, and ours has flat ground to stand on. */
export function readyGround(id: string, given: Site, relief?: Relief, { width = 60 }: Look = {}): Site {
  const site = levelled(given, relief)
  const told = TOLD[id]
  const { ours } = told
  if (ours && AFLOAT.includes(ours)) return site
  const { own } = sortBuildings(site, told, width)
  const survey = readSurvey(site)
  const { cx, cz, heights } = survey
  const per = survey.per ?? 20
  const pad = (ours && PADS[ours] ? PADS[ours] : 0) * width
  cz.forEach((z, j) => cx.forEach((x, i) => {
    const far = Math.hypot(x, z)
    if (far > 400) return
    const at = j * cx.length + i
    let y = heights[at] / per
    if (own) {
      const base = own.base - 0.15
      if (y > base) y = base + (y - base) * eased((apart([x, z], own.outline) - APRON) / CLIMB)
    } else if (pad) y = y * eased((far - pad) / pad) - 0.15 * (1 - eased((far - pad) / pad))
    else if (ours === 'pavilions' && site.sea !== undefined && far < LAGOON.reach) y = Math.min(y, site.sea - LAGOON.deep)
    heights[at] = Math.round(y * per)
  }))
  return { ...site, h: base64(heights) }
}
