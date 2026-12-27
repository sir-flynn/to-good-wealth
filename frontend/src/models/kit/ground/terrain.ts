import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facet } from '../shapes/facet'

export type Ground = (x: number, z: number) => number

interface TerrainOptions {
  half: number
  cells: number
  /** The cut face shown at the edges of the plinth, down to this height. */
  foot: number
  side: Finish
  finish: (x: number, z: number, y: number) => Finish
}

/** Rolling ground over a square plinth. */
export function terrain(s: Sculptor, ground: Ground, { half, cells, foot, side, finish }: TerrainOptions): void {
  const at = (i: number) => -half + (2 * half * i) / cells
  const step = 0.01
  const ids: number[][] = []
  for (let i = 0; i <= cells; i++) {
    ids.push([])
    for (let j = 0; j <= cells; j++) {
      const [x, z] = [at(i), at(j)]
      const y = ground(x, z)
      const normal = new Vector3(ground(x - step, z) - ground(x + step, z), step * 2, ground(x, z - step) - ground(x, z + step)).normalize()
      ids[i].push(s.vertex(new Vector3(x, y, z), normal, finish(x, z, y)))
    }
  }
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) s.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j])
    for (const edge of [-half, half]) {
      // both must face outwards, or they fall into their own shadow
      const skirt = (out: boolean, p: (along: number, y?: number) => Vector3) => {
        const [from, to] = out ? [at(i), at(i + 1)] : [at(i + 1), at(i)]
        facet(s, [p(from, foot), p(to, foot), p(to), p(from)], side)
      }
      skirt(edge > 0, (x, y = ground(x, edge)) => new Vector3(x, y, edge))
      skirt(edge < 0, (z, y = ground(edge, z)) => new Vector3(edge, y, z))
    }
  }
}
