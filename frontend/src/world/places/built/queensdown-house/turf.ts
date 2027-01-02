import { Color } from 'three'
import { chance } from '../../kit/random'
import { shapeOf, type Shape, values } from '../../kit/shape'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { posy } from './borders'
import { gallopAt, RAILS } from './path'

interface Grass { high: number; wide: number; lean: number; thick: number; foot: string; tip: string; /** The colour of its seed heads or flowers, which a third of the blades carry. */ head?: string }

/** A clump of blades a unit high that bend outwards: grass, or lavender. */
export function clump(many: number, { high, wide, lean, thick, foot, tip, head }: Grass): Shape {
  const random = chance(many * 31)
  const [position, normal, color]: number[][] = [[], [], []]
  const [low, top, bloom] = [new Color(foot), new Color(tip), new Color(head ?? tip)]
  for (let i = 0; i < many; i++) {
    const [turn, far, face] = [i * 2.4 + random() * 0.6, Math.sqrt(random()) * wide, random() * 6.3]
    const [tall, out] = [high * (0.6 + random() * 0.4), lean * (0.35 + random() * 0.65) * (0.4 + far / wide)]
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const at = (t: number, side: number, fat: number) => [c * (far + out * t * t) + Math.cos(face) * side * fat, tall * t, s * (far + out * t * t) + Math.sin(face) * side * fat]
    const add = (spots: number[][], tones: Color[]) => spots.forEach((spot, n) => {
      position.push(...spot)
      normal.push(c * 0.6, 0.8, s * 0.6)
      color.push(tones[n].r, tones[n].g, tones[n].b)
    })
    const half = low.clone().lerp(top, 0.6)
    const flowers = head !== undefined && i % 3 !== 1
    add([at(0, -1, thick / 2), at(0, 1, thick / 2), at(0.55, 1, thick * 0.4), at(0, -1, thick / 2), at(0.55, 1, thick * 0.4), at(0.55, -1, thick * 0.4)], [low, low, half, low, half, half])
    if (flowers) add([at(0.6, -1, thick * 0.9), at(0.6, 1, thick * 0.9), at(1, 0, 0), at(0.6, -0.1, thick), at(0.82, 1.1, thick), at(0.82, -1.1, thick)], [bloom, bloom, bloom, bloom, bloom, bloom])
    else add([at(0.55, -1, thick * 0.4), at(0.55, 1, thick * 0.4), at(1, 0, 0)], [half, half, top])
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** Where somebody stands to look, and no blade may hang before the lens. */
const LENSES = [[21.5, 47.2], [17, 47], [-7.2, 49.2], [-14, 64.5]] as const
/** How thick the grass stands at a spot: it grows in drifts, with cropped turf between. */
const drift = (u: number, v: number) => 0.5 + 0.28 * Math.sin(u * 0.41 + Math.sin(v * 0.6) * 1.3) + 0.3 * Math.sin(v * 0.83 + u * 0.17 + 2)
const BUTTERCUPS = { stems: 5, high: 0.95, wide: 0.4, leaves: 5, leaf: 0.5, green: '#7b9a48', bloom: 'cup', size: 0.075, colours: ['#f2cf1c', '#f7dc3a'] } as const
const COWSLIPS = { stems: 4, high: 0.9, wide: 0.24, leaves: 7, leaf: 0.3, green: '#7f9c54', bloom: 'ball', size: 0.059, colours: ['#f0dc62', '#eccf48'] } as const
/** Long grass along the rails and in the foreground, where the mower never comes: blades, seed heads, buttercups and cowslips. */
export function rough({ to, at, detail, whole }: Work) {
  const random = chance(1871)
  const many = detail.corners ? 7500 : whole ? 3300 : detail.shadows ? 1150 : 190
  const tones = ['#a9bb62', '#93ae55', '#c2bd74', '#a8b560', '#86a352']
  const [grass, heads, gold, cowslips]: Stand[][] = [[], [], [], []]
  for (let i = 0; i < many; i++) {
    const kind = random()
    // most of it lies before the lens of whoever arrives, and some along both rails
    const front = kind < 0.6
    const u = front ? -36 + random() * 74 : kind < 0.86 ? -60 + random() * 130 : -85 + random() * 185
    const side = kind < 0.73 ? 1 : -1
    const aside = front ? RAILS + 0.25 + random() * 7.6 : kind < 0.86 ? side * (RAILS + 0.1 + random() ** 2 * 1.4) : RAILS + 7 + random() * 16
    const v = gallopAt(u) + aside
    if (v < 34.4 && Math.abs(u) < 17) continue
    const thick = drift(u, v)
    if (front && random() > thick * 1.5 - 0.1) continue
    if (LENSES.some(([a, b]) => Math.hypot(a - u, b - v) < 1)) continue
    const size = (0.13 + thick * 0.14 + random() * 0.12) * (whole ? 1 : detail.shadows ? 1.3 : 1.8)
    const stand = { at: [u, at(u, v) - 0.02, v] as const, turn: random() * 6.3, size: [size * 1.35, size, size * 1.35] as const, colour: new Color(tones[i % tones.length]) }
    if (aside > 3 && i % 9 === 4 && thick > 0.5) heads.push({ ...stand, size: [size * 1.2, size * 1.9, size * 1.2] })
    else if (aside > 3.4 && i % 17 === 0) gold.push({ ...stand, size: [0.4, 0.3 + random() * 0.14, 0.4], colour: new Color('#ffffff') })
    else if (aside > 3.4 && i % 23 === 1) cowslips.push({ ...stand, size: [0.42, 0.2 + random() * 0.09, 0.42], colour: new Color('#ffffff') })
    else grass.push(stand)
  }
  // thicker still at the feet of somebody who holds a phone upright, for there it fills the foot of the picture
  for (let i = 0; i < (detail.shadows ? 330 : 40); i++) {
    const [u, v] = [-15 + random() * 15, 45.5 + random() * 8]
    const size = 0.16 + random() * 0.17
    const stand = { at: [u, at(u, v) - 0.02, v] as const, turn: random() * 6.3, size: [size * 1.3, size, size * 1.3] as const, colour: new Color(tones[i % tones.length]) }
    if (i % 13 === 0) gold.push({ ...stand, size: [0.36, 0.34, 0.36], colour: new Color('#ffffff') })
    else if (i % 11 === 0) heads.push({ ...stand, size: [size * 1.2, size * 1.8, size * 1.2] })
    else grass.push(stand)
  }
  // and before whoever comes by the drive
  for (let i = 0; i < (detail.corners ? 900 : whole ? 560 : detail.shadows ? 130 : 30); i++) {
    const [u, v] = [3 + random() * 21, -28 + random() * 9]
    if (Math.hypot((u + 0.5) / 12.6, (v + 11.6) / 7.4) < 1 || random() > 0.35 + drift(u * 1.4, v * 1.4) * 0.8) continue
    const size = 0.1 + random() * 0.13
    const stand = { at: [u, at(u, v) - 0.01, v] as const, turn: random() * 6.3, size: [size * 1.5, size, size * 1.5] as const, colour: new Color(tones[i % tones.length]) }
    if (i % 21) grass.push(stand)
    else cowslips.push({ ...stand, size: [0.42, 0.22, 0.42], colour: new Color('#ffffff') })
  }
  const about = { frame: 'building', finish: 'blades', receives: true, spare: 'detail' } as const
  to.crowd(to.shape('rough grass', () => clump(7, { high: 1, wide: 0.5, lean: 0.9, thick: whole ? 0.064 : 0.09, foot: '#62752f', tip: '#efeab4' })), grass, { ...about, name: 'grass rough' })
  to.crowd(to.shape('seed heads', () => clump(6, { high: 1, wide: 0.34, lean: 0.34, thick: 0.05, foot: '#7f8a44', tip: '#d8cf96', head: '#e9d9a8' })), heads, { ...about, name: 'grass heads' })
  to.crowd(to.shape('buttercups', () => posy(BUTTERCUPS)), gold, { ...about, name: 'flowers buttercups' })
  to.crowd(to.shape('cowslips', () => posy(COWSLIPS)), cowslips, { ...about, name: 'flowers cowslips' })
}
