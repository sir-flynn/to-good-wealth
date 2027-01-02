import type { Pen } from '../../kit/land/plan'
import { BANK, EDGE } from './measures'

/** The road in the west, its cycle lanes, and the two tracks of the trams in grass, from the old town's side to the square. */
export function paintWest(pen: Pen) {
  const strip = (u0: number, u1: number, colour: string) => {
    pen.fillStyle = colour
    for (const [v0, v1] of [[-140, EDGE.south], [BANK.north, 120]]) pen.fillRect(u0, v0, u1 - u0, v1 - v0)
  }
  strip(-128, -96, '#b3afa4')
  strip(-126, -109, '#56575a')
  strip(-129.5, -126.6, '#7f4a44') // for bicycles
  strip(-105.9, -98.2, '#7c9152')
  for (const track of [-103.8, -100.2]) for (const rail of [-0.72, 0.72]) strip(track + rail - 0.07, track + rail + 0.07, '#4a4b4d')
  pen.fillStyle = '#d8d6ce'
  for (let v = -138; v < 120; v += 7) if (v < EDGE.south - 3 || v > BANK.north) pen.fillRect(-117.6, v, 0.16, 3)
  for (const at of [-34, 34]) for (let u = -125.5; u < -109; u += 1.1) pen.fillRect(u, at, 0.55, 3.4)
}
