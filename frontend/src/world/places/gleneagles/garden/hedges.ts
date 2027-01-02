import type { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import type { Plan } from '../plan'
import { FOUNTAIN } from './fountain'

/** A tuft on a clipped hedge. */
export interface Tuft { u: number; v: number; y: number; r: number }
export interface Flower { u: number; v: number; r: number }

/** Low box edging round beds along the avenue, a maze, and flowers. The tufts keep the edging from looking like a row of boxes. */
export function hedges(k: Kit, at: Plan): { tufts: Tuft[]; flowers: Flower[] } {
  const tufts: Tuft[] = []
  const flowers: Flower[] = []
  const rough = chance(8)
  const sown = chance(3)

  const hedge = (u0: number, v0: number, u1: number, v1: number, h: number) => {
    const y = at((u0 + u1) / 2, (v0 + v1) / 2)
    k.box('hedge', [u0, y - 0.2, v0], [u1, y + h, v1], '#5d6a27')
  }
  const edging = (u0: number, v0: number, u1: number, v1: number) => {
    const h = 0.5
    const long = u1 - u0 > v1 - v0
    for (let i = 0, n = Math.ceil((long ? u1 - u0 : v1 - v0) * 9); i < n; i++) {
      const along = rough()
      const edge = rough() < 0.5 ? 0.04 : 0.96
      const across = rough() < 0.4 ? rough() : edge
      const u = u0 + (u1 - u0) * (long ? along : across)
      const v = v0 + (v1 - v0) * (long ? across : along)
      tufts.push({ u, v, y: at(u, v) + h - 0.03 - rough() * rough() * 0.35, r: rough() })
    }
    hedge(u0, v0, u1, v1, h)
  }
  const bloom = (u0: number, v0: number, u1: number, v1: number, n: number) => {
    for (let i = 0; i < n * 2.6; i++) flowers.push({ u: u0 + (u1 - u0) * sown(), v: v0 + (v1 - v0) * sown(), r: sown() })
  }

  for (let i = 0; i < 9; i++) for (const v of [58.6, 75.6]) {
    const u = -112 + i * 9.4
    edging(u, v, u + 7.4, v + 0.45)
    edging(u, v + 2.7, u + 7.4, v + 3.15)
    edging(u, v + 0.45, u + 0.45, v + 2.7)
    edging(u + 6.95, v + 0.45, u + 7.4, v + 2.7)
    bloom(u + 0.7, v + 0.7, u + 6.7, v + 2.5, 34)
  }
  for (let ring = 0; ring < 5; ring++) { // the maze
    const [a, b, c, d] = [104.5 + ring * 2.6, 129 - ring * 2.6, 52 + ring * 2.6, 76 - ring * 2.6]
    const [thick, h] = [1, 1.7]
    const gap = a + (b - a) * (ring % 2 ? 0.35 : 0.62)
    hedge(a, c, b, c + thick, h)
    hedge(a, d - thick, gap, d, h)
    hedge(gap + 1.4, d - thick, b, d, h)
    hedge(a, c + thick, a + thick, d - thick, h)
    hedge(b - thick, c + thick, b, d - thick, h)
  }
  const [fu, fv] = FOUNTAIN
  for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { // on either side of the fountain's walk
    const t = 0.24 + i * 0.082
    const [u, v] = [fu + m * Math.sin(t) * 19.9, fv - Math.cos(t) * 19.9]
    bloom(u - 0.95, v - 1.4, u + 0.95, v + 1.4, 36)
  }
  // and along the terrace and by the porch
  for (const [a, b, c, d, n] of [[9.4, 74.8, 16.3, 75.9, 60], [15.2, 91, 22.8, 92.2, 60], [62, 91.2, 68.8, 92.3, 50], [-5, 45.3, 6, 46.2, 60], [5, 47, 8.4, 59.4, 90], [-33, 17, -9, 18, 90]]) bloom(a, b, c, d, n)
  return { tufts, flowers }
}
