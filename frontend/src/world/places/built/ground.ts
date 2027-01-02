import type { Site } from '../../maps/site'
import { turnedBy } from '../kit/land/axes'
import { groundOf, readSurvey, type Survey, wholeNumbers } from '../kit/land/survey'
import { base64, inside } from '../plain/level'
import type { Clear, Made } from './kind'

const RAD = Math.PI / 180
const TREE = 6
export const axesOf = (turn = 0) => turnedBy(turn * RAD)

/** The same land on a closer grid round the middle. */
function finer(survey: Survey, step: number, reach: number): Survey {
  const more = (lines: readonly number[]) => lines.flatMap((at, i) => {
    const next = lines[i + 1]
    if (next === undefined || at < -reach || next > reach) return [at]
    const pieces = Math.max(1, Math.round((next - at) / step))
    return Array.from({ length: pieces }, (_, n) => at + (next - at) * n / pieces)
  })
  const [cx, cz] = [more(survey.cx), more(survey.cz)]
  const ground = groundOf(survey)
  const per = survey.per ?? 20
  return { cx, cz, per, heights: Int16Array.from(cz.flatMap((z) => cx.map((x) => Math.round(ground(x, z) * per)))) }
}

type What = NonNullable<Clear['of']>[number]

/** Shapes the land as the place wants it, and leaves out whatever of the map stands where it builds. */
export function madeReady(site: Site, { turn, clears, ground, finer: fine }: Pick<Made, 'turn' | 'clears' | 'ground' | 'finer'>): Site {
  const { toBuilding, toMap } = axesOf(turn)
  const covered = (what: What, x: number, z: number) => {
    const [u, v] = toBuilding(x, z)
    return clears.some((clear) => (!clear.of || clear.of.includes(what)) && ('ring' in clear ? inside(clear.ring, u, v) : Math.hypot(u - clear.at[0], v - clear.at[1]) < clear.within))
  }
  const read = readSurvey(site)
  const survey = fine ? finer(read, fine.step, fine.reach) : read
  const per = survey.per ?? 20
  const lay = groundOf({ ...survey, heights: survey.heights.slice() })
  const was = (u: number, v: number) => lay(...toMap(u, v))
  if (ground) survey.cz.forEach((z, j) => survey.cx.forEach((x, i) => {
    const at = j * survey.cx.length + i
    survey.heights[at] = Math.round(ground(...toBuilding(x, z), survey.heights[at] / per, was) * per)
  }))

  const kept = site.buildings.map(([, , , , , ...ring], i) => {
    const corners = Array.from({ length: ring.length >> 1 }, (_, n) => [ring[n * 2], ring[n * 2 + 1]])
    const middle = [0, 1].map((axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length)
    return covered('houses', middle[0], middle[1]) || corners.some(([x, z]) => covered('houses', x, z)) ? -1 : i
  }).filter((i) => i >= 0)
  const found = wholeNumbers(site.trees)
  const trees: number[] = []
  for (let i = 0; i < found.length; i += TREE) if (!covered('trees', found[i] / 10, found[i + 1] / 10)) trees.push(...found.subarray(i, i + TREE))
  return {
    ...site, cx: [...survey.cx], cz: [...survey.cz], per, h: base64(survey.heights), trees: base64(Int16Array.from(trees)),
    buildings: kept.map((i) => site.buildings[i]), ...(site.kinds && { kinds: kept.map((i) => site.kinds![i]) }), ...(site.roofs && { roofs: kept.map((i) => site.roofs![i]) }),
    ...(site.yards && { yards: site.yards.flatMap(([of, ...ring]) => (kept.includes(of) ? [[kept.indexOf(of), ...ring]] : [])) }),
    lines: site.lines.flatMap(([wide, kind, ...line]) => broken(line, (x, z) => covered('streets', x, z)).map((rest) => [wide, kind, ...rest])),
    hedges: site.hedges.flatMap((line) => broken(line, (x, z) => covered('hedges', x, z))),
    water: site.water.filter(({ rings: [shore] }) => !covered('water', ...middleOf(shore))),
  }
}

const middleOf = (ring: readonly number[]): [number, number] => {
  const count = ring.length / 2
  return [ring.reduce((sum, value, i) => sum + (i % 2 ? 0 : value), 0) / count, ring.reduce((sum, value, i) => sum + (i % 2 ? value : 0), 0) / count]
}

/** The parts of a line that nothing covers, cut to the metre. */
function broken(line: readonly number[], covered: (x: number, z: number) => boolean): number[][] {
  const parts: number[][] = []
  let now: number[] = []
  const end = () => {
    if (now.length > 3) parts.push(now)
    now = []
  }
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax, az, bx, bz] = line.slice(i, i + 4)
    const steps = Math.min(400, Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az))))
    const at = (n: number) => [ax + (bx - ax) * n / steps, az + (bz - az) * n / steps] as const
    let open = !covered(ax, az)
    if (open && !now.length) now.push(ax, az)
    for (let n = 1; n <= steps; n++) {
      const free = !covered(...at(n))
      if (free && !open) now = [...at(n)]
      if (!free && open) {
        now.push(...at(n - 1))
        end()
      }
      open = free
    }
    if (open) now.push(bx, bz)
  }
  end()
  return parts
}
