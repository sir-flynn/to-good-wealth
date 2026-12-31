import { Color } from 'three'
import type { Collector, Placing, Stand } from '../parts'
import type { Random } from '../random'
import { figure, type Pose } from './figure'

/** So many people about a spot. One alone faces, and walkers head, the way of `turn`. Others face each other. */
export interface Group { u: number; v: number; n: number; pose?: Pose; turn?: number }
interface Person { u: number; v: number; turn: number; pose: Pose }

const COLOURS = {
  coats: ['#26324a', '#7a2430', '#ded6c6', '#3e5a49', '#1c1c20', '#5d83a6', '#8a7a62', '#b06a4a', '#47405e'],
  legs: ['#23252b', '#4a4238', '#2d3a55', '#7a7262'],
  heads: ['#d8a888', '#b98563', '#8a5a3e', '#e3bda0'],
}
const PARTS = ['coats', 'legs', 'heads'] as const
const POSES: Pose[] = ['stand', 'walk', 'glass']

export function gather(groups: Group[], random: Random): Person[] {
  return groups.flatMap(({ u, v, n, pose = 'stand', turn = 0 }) => Array.from({ length: n }, (_, i): Person => {
    if (pose === 'walk') {
      const PACE = 0.72
      return { u: u + Math.cos(turn) * i * PACE, v: v - Math.sin(turn) * i * PACE + random() * 0.2, turn: turn + (random() - 0.5) * 0.15, pose }
    }
    const a = i / n * 6.283 + turn + random() * 0.5
    const r = n === 1 ? 0 : 0.42 + n * 0.11 + random() * 0.12
    const [x, z] = [u + Math.sin(a) * r, v + Math.cos(a) * r]
    return { u: x, v: z, turn: n === 1 ? turn : Math.atan2(u - x, v - z) + (random() - 0.5) * 0.5, pose: pose === 'glass' && (i + n) % 3 !== 0 ? 'glass' : 'stand' }
  }))
}

/** Sets them down, each of their own height and in clothes of their own. Nobody in particular. */
export function addPeople(to: Collector, people: Person[], ground: (u: number, v: number) => number, random: Random, about: Omit<Placing, 'name' | 'finish'>) {
  for (const pose of POSES) {
    const those = people.filter((each) => each.pose === pose)
    if (!those.length) continue
    const stands = { coats: [] as Stand[], legs: [] as Stand[], heads: [] as Stand[] }
    for (const { u, v, turn } of those) {
      const tall = 0.92 + random() * 0.12
      const wide = 0.94 + random() * 0.14
      for (const part of PARTS) {
        stands[part].push({ at: [u, ground(u, v), v], turn, size: [tall * wide, tall, tall * wide], colour: new Color(COLOURS[part][Math.floor(random() * COLOURS[part].length)]) })
      }
    }
    const shapes = figure(pose)
    for (const part of PARTS) to.crowd(to.shape(`${pose} ${part}`, () => shapes[part]), stands[part], { ...about, name: part, finish: part === 'heads' ? 'skin' : 'cloth' })
  }
}
