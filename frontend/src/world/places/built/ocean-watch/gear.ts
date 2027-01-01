import type { Work } from '../kind'
import { along, DARK, GREY, OCHRE, WHITE, WORK } from './measures'
import { side } from './hull'
import type { At, Solid } from '../../kit/building/Solid'

// What the work is done with, all of it on the open deck.

const TAU = Math.PI * 2

/** The frame at her stern, tipped out over the water, that lowers instruments behind her. */
function sternFrame(s: Solid, fine: boolean, lamps: Work['lamps']) {
  const [foot, head] = [along(1.7), along(-0.6)]
  const box = (a: At, b: At, r: number) => s.pipe('paintwork', [a, b], r, OCHRE, fine ? 8 : 6)
  for (const way of [1, -1]) {
    box([foot, WORK, way * 3.35], [head, 9.6, way * 2.75], 0.3)
    s.box('paintwork', [foot - 0.55, WORK, way * 3.35 - 0.5], [foot + 0.55, WORK + 0.35, way * 3.35 + 0.5], GREY)
    s.pipe('paintwork', [[foot + 3.3, WORK + 0.1, way * 3.5], [along(1), 6, way * 3.2]], 0.15, WHITE, fine ? 8 : 5) // the ram that tips it
    s.pipe('paintwork', [[foot + 1.6, WORK + 1.6 + 0.45, way * 3.36], [along(1), 6, way * 3.2]], 0.09, '#b9bcbc', fine ? 8 : 5)
    s.pipe('paintwork', [[along(0.35), 7.1, way * 2.95], [head, 9.5, way * 1.4]], 0.11, OCHRE, 5)
    s.box('glow', [head - 0.2, 9.95, way * 2.2 - 0.18], [head + 0.2, 10.2, way * 2.2 + 0.18], '#fff1da')
    lamps.push({ u: head, v: way * 2.2, y: 10.06, round: false })
  }
  box([head, 9.6, -3.05], [head, 9.6, 3.05], 0.32)
  // the block, and the wire from it to the winch
  s.box('paintwork', [head - 0.1, 8.75, -0.16], [head + 0.1, 9.35, 0.16], DARK)
  s.pipe('paintwork', [[head, 8.5, -0.12], [head, 8.5, 0.12]], 0.36, '#4a4f52', fine ? 14 : 8)
  s.pipe('paintwork', [[head + 0.1, 8.84, 0], [along(7.2), WORK + 1.55, 0]], 0.025, DARK, 4)
  s.pipe('paintwork', [[head - 0.34, 8.5, 0], [head - 0.34, -0.6, 0]], 0.025, DARK, 4)
  if (!fine) return
  for (const way of [1, -1]) for (let i = 1; i < 12; i++) { // steps up its legs
    const t = i / 13
    const at = (d: number): At => [foot + (head - foot) * t + 0.3, WORK + 7.1 * t, way * (3.35 - 0.6 * t) + d]
    s.pipe('paintwork', [at(-0.17), at(0.17)], 0.02, WHITE, 3)
  }
}

/** A crane that bends in the middle, swung out over her side, with the ring of bottles that samples the water hanging from it. */
function crane(s: Solid, fine: boolean) {
  const [x, z] = [along(15.4), 3.1]
  const sides = fine ? 14 : 7
  const [elbow, tip]: At[] = [[along(12.2), 13.2, 4.7], [along(9.2), 11.4, 8.4]]
  s.lathe('paintwork', [x, z], [[0.85, WORK], [0.85, WORK + 0.2], [0.6, WORK + 0.25], [0.52, 6.9], [0.75, 7], [0.75, 7.25], [0, 7.25]], WHITE, sides)
  s.box('paintwork', [x - 0.65, 7.25, z - 0.6], [x + 0.95, 8.3, z + 0.6], OCHRE)
  s.box('paintwork', [x + 0.1, 7.3, z + 0.6], [x + 1, 8.8, z + 1.4], WHITE) // the driver's seat
  s.box('gloss', [x + 0.05, 7.9, z + 0.68], [x + 0.1, 8.7, z + 1.32], '#28333c')
  const knee: At = [x - 0.2, 8, z]
  const beam = (a: At, b: At, ra: number, rb: number) => s.pipe('paintwork', [a, b], [ra, rb], OCHRE, fine ? 8 : 5)
  beam(knee, elbow, 0.4, 0.28)
  beam(elbow, tip, 0.25, 0.13)
  const between = (a: At, b: At, t: number, up: number): At => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t]
  s.pipe('paintwork', [[x - 0.6, 7.5, z + 0.15], between(knee, elbow, 0.55, -0.45)], 0.13, '#b9bcbc', fine ? 8 : 5)
  s.pipe('paintwork', [between(knee, elbow, 0.62, 0.45), between(elbow, tip, 0.28, 0.4)], 0.1, '#b9bcbc', fine ? 8 : 5)
  s.ball('paintwork', elbow, [0.36, 0.36, 0.36], DARK, fine ? 10 : 6)
  const [u, , v] = tip
  s.pipe('paintwork', [[u, 11.4, v], [u, 10.85, v]], 0.2, DARK, 8)
  s.pipe('paintwork', [[u, 10.9, v], [u, 5, v]], 0.03, DARK, 4)
  for (let i = 0; i < 4; i++) s.pipe('paintwork', [[u, 5, v], [u + Math.cos(i * TAU / 4) * 0.74, 4.2, v + Math.sin(i * TAU / 4) * 0.74]], 0.025, DARK, 4)
  // two rings and uprights, and eight grey bottles with their white lids in them
  const round = (y: number, r: number): At[] => Array.from({ length: (fine ? 16 : 8) + 1 }, (_, i, all = fine ? 16 : 8): At => [u + Math.cos(i / all * TAU) * r, y, v + Math.sin(i / all * TAU) * r])
  for (const y of [2.15, 3.1, 4.2]) s.pipe('paintwork', round(y, 0.8), 0.05, '#c9ccca', fine ? 6 : 4)
  for (let i = 0; i < 4; i++) s.pipe('paintwork', [[u + Math.cos(i * TAU / 4) * 0.8, 2.15, v + Math.sin(i * TAU / 4) * 0.8], [u + Math.cos(i * TAU / 4) * 0.8, 4.2, v + Math.sin(i * TAU / 4) * 0.8]], 0.035, '#c9ccca', 4)
  for (let i = 0; i < 8; i++) {
    const spot = [u + Math.cos((i + 0.5) * TAU / 8) * 0.55, v + Math.sin((i + 0.5) * TAU / 8) * 0.55] as const
    s.lathe('paintwork', spot, [[0.09, 2.45], [0.15, 2.55], [0.15, 3.85], [0.09, 3.95]], '#8b9193', fine ? 8 : 5)
    s.lathe('paintwork', spot, [[0.17, 3.9], [0.17, 4], [0, 4.02]], WHITE, fine ? 8 : 5)
  }
  s.lathe('paintwork', [u, v], [[0.16, 2.1], [0.16, 3.9], [0, 3.92]], DARK, 6)
  s.pipe('paintwork', [[u + 0.5, 2.7, v - 0.6], [along(10.6), 3.4, 5]], 0.02, '#d8d2b8', 3) // the line that steadies it
}

/** The rubber boat on its cradle, bow towards the stern. */
function rubberBoat(s: Solid, fine: boolean) {
  const [u, y, v] = [along(10.4), WORK + 1, -2.75]
  const bend = (t: number): At => { // from one end round the bow to the other
    const a = (t * 2 - 1)
    const nose = Math.max(0, 1 - Math.abs(a) / 0.42)
    const wide = Math.cos(nose * Math.PI / 2) ** 0.8 * 0.82
    return [u + 2.3 - 4.5 * Math.min(1, (1 - Math.abs(a)) / 0.62) ** 0.85, y + 0.3 * nose ** 2, v + Math.sign(a) * wide]
  }
  const line = Array.from({ length: (fine ? 26 : 14) + 1 }, (_, i, n = fine ? 26 : 14) => bend(i / n))
  s.pipe('paintwork', line, 0.27, '#7f8689', fine ? 10 : 6)
  s.pipe('paintwork', line.map(([a, b, c]): At => [a, b + 0.02, c + Math.sign(c - v) * 0.265]), 0.03, OCHRE, 4)
  s.face('paintwork', [[u - 1.6, y - 0.08, v + 0.7], [u + 2.1, y - 0.08, v + 0.75], [u + 2.1, y - 0.08, v - 0.75], [u - 1.6, y - 0.08, v - 0.7]], '#4b5153')
  s.skin('paintwork', 6, 4, (t, k) => [u - 1.9 + 3.9 * t, y - 0.5 + 0.32 * Math.abs(k * 2 - 1) - 0.02 + 0.25 * (1 - t) ** 3, v + (k * 2 - 1) * 0.7 * Math.min(1, t * 3 + 0.2)], WHITE, { flip: false })
  s.box('paintwork', [u - 0.1, y - 0.08, v - 0.28], [u + 0.45, y + 0.72, v + 0.28], WHITE, 'b')
  s.pipe('paintwork', [[u + 0.5, y + 0.78, v - 0.2], [u + 0.5, y + 0.78, v + 0.2]], 0.16, DARK, 6)
  s.box('paintwork', [u + 0.9, y - 0.08, v - 0.4], [u + 1.3, y + 0.35, v + 0.4], GREY, 'b')
  s.box('paintwork', [u + 2.15, y + 0.15, v - 0.26], [u + 2.75, y + 0.85, v + 0.26], DARK)
  s.box('paintwork', [u + 2.3, y - 0.75, v - 0.09], [u + 2.5, y + 0.15, v + 0.09], DARK)
  for (const d of [-1.1, 1.3]) {
    s.box('paintwork', [u + d, WORK, v - 0.95], [u + d + 0.2, WORK + 0.5, v + 0.95], GREY)
    for (const way of [1, -1]) s.box('paintwork', [u + d, WORK + 0.5, v + way * 0.75 - 0.1], [u + d + 0.2, WORK + 0.85, v + way * 0.75 + 0.1], GREY)
  }
}

function winch(s: Solid, fine: boolean) {
  const [u, y] = [along(7.4), WORK + 1]
  const round = fine ? 20 : 9
  s.pipe('paintwork', [[u, y, -0.9], [u, y, 0.9]], 0.6, '#55595a', round)
  if (fine) for (let i = 0; i < 9; i++) s.pipe('paintwork', [[u, y, -0.84 + i * 0.2], [u, y, -0.74 + i * 0.2]], 0.63, '#3d4143', round)
  for (const z of [-0.98, 0.98]) {
    s.pipe('paintwork', [[u, y, z - 0.06], [u, y, z + 0.06]], 0.95, OCHRE, round)
    s.box('paintwork', [u - 0.6, WORK, z - 0.22], [u + 0.6, WORK + 0.75, z + 0.22], OCHRE)
  }
  s.box('paintwork', [u - 0.35, WORK, 1.25], [u + 0.45, y + 0.25, 2], GREY)
  s.box('paintwork', [u - 0.9, WORK, -1.3], [u + 0.9, WORK + 0.14, 2.05], DARK)
}

/** A laboratory in a shipping box, with a lit window. */
function laboratory(s: Solid, fine: boolean) {
  const [x0, x1, z0, z1, y0, y1] = [along(14.6), along(18), -4.15, -2, WORK + 0.12, WORK + 2.5]
  const RED = '#8c463c'
  s.box('paintwork', [x0, y0, z0], [x1, y1, z1], RED, '', '#a06a60')
  const ribs = fine ? 15 : 6
  for (let i = 0; i < ribs; i++) {
    const x = x0 + 0.15 + (x1 - x0 - 0.3) * (i + 0.25) / ribs
    if (x > x0 + 0.6 && x < x0 + 2.1) continue
    s.box('paintwork', [x, y0 + 0.15, z1], [x + 0.1, y1 - 0.15, z1 + 0.05], '#9a5146', 'tb')
  }
  for (const x of [x0, x1 - 0.12]) s.box('paintwork', [x - 0.02, y0 - 0.1, z1 - 0.12], [x + 0.14, y1 + 0.02, z1 + 0.06], '#7a3b33')
  s.box('paintwork', [x0 + 0.72, y0 + 0.95, z1], [x0 + 1.98, y0 + 1.85, z1 + 0.07], '#d6d3c8')
  s.face('glow', [[x0 + 0.8, y0 + 1.03, z1 + 0.08], [x0 + 1.9, y0 + 1.03, z1 + 0.08], [x0 + 1.9, y0 + 1.77, z1 + 0.08], [x0 + 0.8, y0 + 1.77, z1 + 0.08]], '#ffd49a')
  // and its door towards the stern
  s.box('paintwork', [x0 - 0.05, y0 + 0.1, z0 + 0.5], [x0, y0 + 2.1, z0 + 1.45], '#d6d3c8')
  s.face('glow', [[x0 - 0.06, y0 + 1.2, z0 + 0.75], [x0 - 0.06, y0 + 1.2, z0 + 1.2], [x0 - 0.06, y0 + 1.8, z0 + 1.2], [x0 - 0.06, y0 + 1.8, z0 + 0.75]], '#ffd49a')
}

/** A coil of rope or hose on the planks. */
const coil = (s: Solid, x: number, z: number, r: number, colour: string, turns = 3) => {
  const count = turns * 12
  s.pipe('paintwork', Array.from({ length: count + 1 }, (_, i): At => [along(x) + Math.cos(i / 12 * TAU) * (r - 0.05 * (i % 24) / 12), WORK + 0.08 + i / 12 * 0.06, z + Math.sin(i / 12 * TAU) * (r - 0.05 * (i % 24) / 12)]), 0.045, colour, 5)
}

export function gear(work: Work, s: Solid) {
  const fine = work.detail.mouldings
  sternFrame(s, fine, work.lamps)
  crane(s, fine)
  rubberBoat(s, fine)
  winch(s, fine)
  laboratory(s, fine)
  // the wet patch where she has been scrubbed, its edge where the brush has just been, and the bucket
  const wet = Array.from({ length: 14 }, (_, i): At => {
    const a = -i / 14 * TAU
    const r = 1.05 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5)
    return [along(3.5) + Math.cos(a) * r * 1.15, WORK + 0.045, 3.1 + Math.sin(a) * r * 0.95]
  })
  s.face('gloss', wet, '#4e3b29')
  s.lathe('paintwork', [along(5.7), 3.3], [[0.13, WORK + 0.04], [0.18, WORK + 0.38], [0.19, WORK + 0.4], [0.165, WORK + 0.4], [0.15, WORK + 0.3], [0, WORK + 0.3]], '#3f6f8c', fine ? 14 : 8)
  for (const way of [1, -1]) for (const x of [2.9, 14.7]) for (const d of [0, 0.45]) s.lathe('paintwork', [along(x + d), way * 4.5], [[0.13, WORK], [0.13, WORK + 0.5], [0.18, WORK + 0.52], [0.18, WORK + 0.6], [0, WORK + 0.6]], DARK, fine ? 10 : 6)
  s.box('paintwork', [along(12.4), WORK, 0.1], [along(13.6), WORK + 0.75, 0.9], '#3f5d78', 'b', '#4f6f8c')
  s.box('paintwork', [along(12.5), WORK, -1], [along(13.3), WORK + 0.5, -0.3], OCHRE, 'b')
  if (!fine) return
  coil(s, 6.4, -3.6, 0.45, '#b8a67c')
  coil(s, 11.6, 1.7, 0.38, '#35567a')
  coil(s, 2.6, -1.2, 0.5, '#b8a67c')
  s.pipe('paintwork', [[along(5.4), WORK + 0.06, 2.2], [along(6.3), WORK + 0.06, 1.7], [along(8.6), WORK + 0.06, 2.3], [along(11.2), WORK + 0.06, 1.8]], 0.04, '#35567a', 5)
  // spare buoys lashed to the side, and the rail above it
  for (const [x, colour] of [[16.9, '#d8641e'], [17.5, '#d8641e']] as const) s.ball('paintwork', [along(x), WORK + 0.34, 4.2], [0.3, 0.33, 0.3], colour, 12)
  for (const way of [1, -1]) {
    const line = Array.from({ length: 9 }, (_, i): At => { const [u, , z] = side(0.012 + i / 8 * 0.395, 3.3, way, 0.07); return [u, 3.3, z] })
    s.pipe('paintwork', line.map(([a, b, c]): At => [a, b + 0.32, c]), 0.03, WHITE, 4)
    for (const [a, b, c] of line) s.pipe('paintwork', [[a, b, c], [a, b + 0.32, c]], 0.025, WHITE, 4)
  }
}
