import type { Finish } from '../../sculpt/finish'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import type { TubeSkin } from '../../kit/shapes/tube'

interface Markings {
  rows: number
  columns: number
  /** Share of each cell the marking covers. */
  cover: number
  corners: number
}

/** Patches laid on an animal's skin in staggered rows, each a slightly uneven polygon that follows the curve beneath it. */
export function markings(s: Sculptor, skin: TubeSkin, { rows, columns, cover, corners }: Markings, finish: Finish, random: Random): void {
  const LIFT = 0.0012
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const along = (row + 0.5) / rows
      const around = (column + (row % 2) * 0.5 + 0.25) / columns
      const point = (da: number, dr: number, lift: number) => skin.at(along + da / rows, around + dr / columns, lift)
      const centre = point(0, 0, LIFT * 1.6)
      const normal = point(0, 0, 0.01).sub(point(0, 0, 0)).normalize()
      const middle = s.vertex(centre, normal, finish)
      const turn = random() * 0.8
      const ring = Array.from({ length: corners }, (_, i) => {
        const a = turn + (i / corners) * Math.PI * 2
        const reach = (cover * (0.85 + 0.3 * random())) / 2
        return s.vertex(point(Math.sin(a) * reach * 1.15, Math.cos(a) * reach, LIFT), normal, finish)
      })
      ring.forEach((id, i) => s.triangle(middle, id, ring[(i + 1) % corners]))
    }
  }
}
