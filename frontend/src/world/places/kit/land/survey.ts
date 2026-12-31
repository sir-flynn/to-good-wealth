import type { Site } from '../../../maps/site'

/** Metres above the place's own zero, at a spot of the map. */
export type Ground = (x: number, z: number) => number

/** The surveyed heights of a place, on lines that run closer together near its middle. */
export interface Survey {
  cx: readonly number[]
  cz: readonly number[]
  /** Row by row from the north, in twentieths of a metre unless `per` says how many go to one. */
  heights: Int16Array
  per?: number
}
const STEPS = 20

export function wholeNumbers(base64: string): Int16Array {
  const text = atob(base64)
  const bytes = Uint8Array.from({ length: text.length }, (_, i) => text.charCodeAt(i))
  return new Int16Array(bytes.buffer)
}

export function readSurvey({ cx, cz, h, per }: Pick<Site, 'cx' | 'cz' | 'h' | 'per'>): Survey {
  const heights = wholeNumbers(h)
  if (cx.length < 2 || cz.length < 2 || heights.length !== cx.length * cz.length) throw new Error('The heights of the place do not fit its grid')
  return { cx, cz, heights, per }
}

export const heightAt = ({ cx, heights, per = STEPS }: Survey, i: number, j: number) => heights[j * cx.length + i] / per

/** The line of the grid at or before a place, never the last. */
function lineAt(lines: readonly number[], place: number): number {
  let [low, high] = [0, lines.length - 2]
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (lines[middle] <= place) low = middle
    else high = middle - 1
  }
  return low
}

/** Reads the ground just as it is drawn, so that nothing floats over it or sinks in. */
export function groundOf(survey: Survey): Ground {
  const { cx, cz } = survey
  const share = (lines: readonly number[], i: number, place: number) => Math.min(1, Math.max(0, (place - lines[i]) / (lines[i + 1] - lines[i])))
  return (x, z) => {
    const [i, j] = [lineAt(cx, x), lineAt(cz, z)]
    const [a, b] = [share(cx, i, x), share(cz, j, z)]
    const h = (p: number, q: number) => heightAt(survey, i + p, j + q)
    // on the same side of the same diagonal as the drawn triangles
    return a + b <= 1 ? h(0, 0) + a * (h(1, 0) - h(0, 0)) + b * (h(0, 1) - h(0, 0)) : h(1, 1) + (1 - a) * (h(0, 1) - h(1, 1)) + (1 - b) * (h(1, 0) - h(1, 1))
  }
}

/** Only one line of the grid in so many is kept beyond a distance from the middle, for the smallest screens. */
export function coarser(survey: Survey, within: number, oneIn: number): Survey {
  const keep = (lines: readonly number[]) => lines.map((at, i) => ({ at, i })).filter(({ at, i }) => Math.abs(at) < within || i % oneIn === 0 || i === lines.length - 1)
  const [across, down] = [keep(survey.cx), keep(survey.cz)]
  return {
    cx: across.map(({ at }) => at), cz: down.map(({ at }) => at), per: survey.per,
    heights: Int16Array.from(down.flatMap(({ i: j }) => across.map(({ i }) => survey.heights[j * survey.cx.length + i]))),
  }
}
