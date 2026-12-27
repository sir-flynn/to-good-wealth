import { Vector3 } from 'three'
import { box } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import { boulder } from '../sculpt/organic'
import { seeded } from '../sculpt/random'
import type { Sculptor } from '../sculpt/Sculptor'
import type { FireLine } from './fireLines'

const iron = finish('#1b1420', 0.5, { metalness: 0.5 })
/** The bed glows a little, so that the fire looks lit from below even where its flames are thin. */
const embers = finish('#7a4a3c', 0.9, { glow: 0.3 })
const stones = [finish('#4a3a44', 0.7, { glow: 0.12 }), finish('#5e4a50', 0.75, { glow: 0.3 }), finish('#33272f', 0.6)]

const FEET = 0.014
const RIM = 0.005
const STONES = 84

/** The black iron trough of a fire line, raised on feet, with its bed of stones. */
export function trough(s: Sculptor, { at: [x, y, z], length, depth }: FireLine, floor: number, high: boolean): void {
  const [left, right] = [x - length / 2 - RIM, x + length / 2 + RIM]
  const [back, front] = [z - depth / 2 + RIM, z + depth / 2 - RIM]
  const lip = y + 0.005
  const bevel = high ? 0.0015 : 0
  box(s, [left, right], [floor + FEET, y - 0.004], [back, front], iron, { bevel })
  box(s, [left + RIM, right - RIM], [y - 0.004, y - 0.002], [back + RIM, front - RIM], embers)
  for (const side of [[back, back + RIM], [front - RIM, front]] as const) box(s, [left, right], [y - 0.004, lip], side, iron, { bevel })
  for (const end of [[left, left + RIM], [right - RIM, right]] as const) box(s, end, [y - 0.004, lip], [back, front], iron)
  for (let i = 0; i < 7; i++) {
    const foot = left + 0.012 + ((right - left - 0.036) * i) / 6
    box(s, [foot, foot + 0.012], [floor, floor + FEET], [back + 0.004, front - 0.004], iron)
  }
  if (!high) return
  const random = seeded(71)
  for (let i = 0; i < STONES; i++) {
    const size = 0.0045 + 0.004 * random()
    const place = new Vector3(left + 0.012 + ((right - left - 0.024) * (i + random())) / STONES, y - 0.001, z + (random() - 0.5) * (depth - 0.03))
    boulder(s, place, new Vector3(size * 1.3, size, size), 0, stones[i % stones.length], random)
  }
}
