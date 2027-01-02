import type { Point, Spot } from '../../kit/building/Faces'
import { arc, type Kit, offset } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { core, sides } from './masonry'
import { RED } from './measures'

// The tall red building at the corner: six storeys of dark sandstone, bays from the street to the eaves, white dormers in two rows, and a round
// turret under a white dome.

const [WALL, EDGE, WHITE, GREY] = ['#884a3c', '#935847', '#cfccc2', '#5b5f66']
/** Floors: the street, four more, the eaves, and the top of the steep roof. */
const FLOORS = [0.5, 5.1, 8.9, 12.6, 16.2]
const [EAVES, TOP, FOOT] = [19.8, 26.6, -3]
const SET = 3.9

/** Three lights side by side on every floor, with a ledge of brighter stone. */
function column(k: Kit, W: Wall, s: number, widths: readonly number[], fine: boolean): Opening[] {
  const all = widths.reduce((sum, w) => sum + w + 0.18, -0.18)
  return FLOORS.flatMap((y, floor) => {
    const [y0, y1] = floor ? [y + 0.75, y + 2.95] : [y + 0.9, y + 3.7]
    if (fine) {
      k.block('ashlar', W, s - all / 2 - 0.16, s + all / 2 + 0.16, y1, y1 + 0.26, -0.02, 0.08, EDGE)
      k.block('ashlar', W, s - all / 2 - 0.2, s + all / 2 + 0.2, y0 - 0.18, y0, -0.02, 0.13, EDGE)
    }
    let at = s - all / 2
    return widths.map((w): Opening => {
      at += w + 0.18
      return { s: at - 0.18 - w / 2, w, y0, y1, nx: 1, ny: 2, floor, type: GLAZING.plate, recess: 0.2, sill: false }
    })
  })
}

/** A bay with three sides that climbs the whole front, and ends in a balcony. */
function bay(k: Kit, W: Wall, s: number, half: number, fine: boolean) {
  const line: Spot[] = [[s - half, 0], [s - half + 0.9, 1.2], [s + half - 0.9, 1.2], [s + half, 0]].map(([a, out]) => W.spot(a, out))
  line.slice(1).forEach((b, i) => {
    const side = wall(line[i], b)
    k.front('stone', side, FOOT, EAVES - 0.4, column(k, side, side.length / 2, i === 1 ? [0.85, 1.05, 0.85] : [0.8], fine), WALL)
  })
  for (const y of FLOORS.slice(1)) k.sweep('ashlar', line, [[0, y - 0.1], [0.12, y - 0.04], [0.12, y + 0.14], [0, y + 0.18]], EDGE, false)
  k.sweep('ashlar', line, [[0, EAVES - 0.5], [0.3, EAVES - 0.3], [0.34, EAVES], [-0.1, EAVES + 0.02]], EDGE, false)
  k.cap('lead', line, EAVES, GREY)
  k.parapet(line, EAVES, { style: 'turned', h: 0.95, colour: EDGE, finish: 'ashlar' })
}

/** A white dormer with a gable, standing in the slope of the roof. */
function dormer(k: Kit, W: Wall, s: number, y: number, back: number, half: number, high: number) {
  const at = (along: number, up: number, out: number): Point => W.at(s + along, y + up, out - back)
  k.front('painted', { ...W, at: (a, up, out = 0) => W.at(s - half + a, up, out - back), spot: (a, out = 0) => W.spot(s - half + a, out - back), length: half * 2 }, y, y + high, [{ s: half, w: half * 1.3, y0: y + 0.35, y1: y + high - 0.2, nx: 2, ny: 2, floor: 2, recess: 0.07, sill: false }], WHITE)
  const deep = high * 0.62 + 0.5
  k.quad('lead', at(half, 0, -deep), at(half, 0, 0), at(half, high, 0), at(half, high, -deep), GREY)
  k.quad('lead', at(-half, 0, 0), at(-half, 0, -deep), at(-half, high, -deep), at(-half, high, 0), GREY)
  const [e, peak] = [half + 0.18, high + half * 0.7]
  k.tri('painted', at(e, high, 0.1), at(-e, high, 0.1), at(0, peak, 0.1), WHITE)
  k.quad('slate', at(e, high, 0.12), at(0, peak, 0.12), at(0, peak, -deep - 0.4), at(e, high, -deep - 0.4), GREY)
  k.quad('slate', at(0, peak, 0.12), at(-e, high, 0.12), at(-e, high, -deep - 0.4), at(0, peak, -deep - 0.4), GREY)
}

/** A round turret from the street to a ribbed white dome with a lantern on it. */
function turret(k: Kit, middle: Spot, r: number, [body, drum, dome, lantern]: readonly [number, number, number, number], seen: (facing: Spot) => boolean, fine: boolean) {
  const N = fine ? 16 : 10
  const ring = arc(middle, r, Math.PI * 2, 0, N)
  ring.slice(1).forEach((b, i) => {
    const W = wall(ring[i], b)
    const glazed = seen(W.facing) && i % 2 === 0
    k.front('stone', W, FOOT, body, glazed ? FLOORS.map((y, floor): Opening => ({ s: W.length / 2, w: Math.min(0.9, W.length - 0.3), y0: y + 0.8, y1: y + 2.95, nx: 1, ny: 2, floor, type: GLAZING.plate, sill: false })) : [], WALL)
  })
  for (const y of FLOORS.slice(1)) k.lathe('ashlar', ...middle, [[r, y - 0.1], [r + 0.13, y - 0.04], [r + 0.13, y + 0.14], [r, y + 0.18]], EDGE, N)
  k.lathe('ashlar', ...middle, [[r, body - 0.5], [r + 0.4, body - 0.2], [r + 0.45, body + 0.1], [r - 0.35, body + 0.12]], EDGE, N)
  // the open room under the dome: posts with dark between them
  k.lathe('lead', ...middle, [[r - 0.7, body], [r - 0.7, drum]], '#4a4a4c', N)
  for (const [u, v] of arc(middle, r - 0.38, 0, Math.PI * 2, N / 2).slice(1)) k.lathe('painted', u, v, [[0.22, body + 0.1], [0.17, body + 0.5], [0.15, drum - 0.3], [0.24, drum]], WHITE, fine ? 7 : 4)
  const rise = dome - drum
  const shell = Array.from({ length: fine ? 8 : 5 }, (_, i): [number, number] => {
    const t = i / (fine ? 7 : 4) * Math.PI / 2
    return [(r - 0.1) * Math.cos(t) + 0.42 * Math.sin(t), drum + 0.5 + (rise - 0.5) * Math.sin(t)]
  })
  k.lathe('painted', ...middle, [[r - 0.2, drum - 0.02], [r + 0.2, drum + 0.14], [r + 0.24, drum + 0.42], [r - 0.1, drum + 0.5]], WHITE, N)
  k.lathe('dome', ...middle, shell, WHITE, fine ? 24 : 12)
  for (let i = 0; i < 12; i++) { // its ribs
    const t = i / 12 * Math.PI * 2
    shell.slice(1).forEach(([r1, y1], n) => {
      const [r0, y0] = shell[n]
      const at = (r: number, y: number, by: number): Point => [middle[0] + Math.sin(t) * r + Math.cos(t) * by, y, middle[1] + Math.cos(t) * r - Math.sin(t) * by]
      for (const way of [-1, 1]) k.quad('painted', ...(way > 0 ? [at(r0, y0, 0), at(r0 + 0.13, y0, 0), at(r1 + 0.13, y1, 0), at(r1, y1, 0)] : [at(r0 + 0.13, y0, 0), at(r0, y0, 0), at(r1, y1, 0), at(r1 + 0.13, y1, 0)]) as [Point, Point, Point, Point], '#b9b5aa')
    })
  }
  const high = lantern - dome
  k.lathe('painted', ...middle, [[0.42, dome - 0.1], [0.62, dome + 0.05], [0.44, dome + 0.15], [0.4, dome + high * 0.5], [0.6, dome + high * 0.55], [0.3, dome + high * 0.75], [0.05, dome + high * 0.85], [0.03, lantern]], WHITE, fine ? 10 : 6)
}

/** The red building, all four sides of it. */
export function red({ k, detail }: Work) {
  const fine = detail.mouldings
  k.group = 'own red building'
  const was = k.trim
  k.trim = { finish: 'ashlar', colour: EDGE, reveal: '#70382c' }
  const ring = rect(RED.west, RED.north, RED.east, RED.south)
  const [north, , , west] = sides(ring)
  const [N, E, S] = sides(ring)
  core(k, [RED.west + 1, FOOT, RED.north + 1], [RED.east - 1, EAVES, RED.south - 1])
  const windows = (W: Wall, spots: readonly number[], widths: readonly number[]) => spots.flatMap((s) => column(k, W, s, widths, fine))
  k.front('stone', west, FOOT, EAVES - 0.4, windows(west, [9.6, 16.6], [0.8, 1, 0.8]), WALL)
  k.front('stone', north, FOOT, EAVES - 0.4, windows(N, [11.8, 23, 31.5], [0.8, 1, 0.8]), WALL)
  k.front('stone', E, FOOT, EAVES - 0.4, windows(E, [4, 9.5, 15, 20.5], [0.95]), WALL)
  k.front('stone', S, FOOT, EAVES - 0.4, windows(S, [4, 10, 16, 22, 28], [0.9, 0.9]), WALL)
  for (const s of [6, 13.1, 20.2]) bay(k, west, s, 1.9, fine)
  for (const s of [7.2, 17.4, 27.4]) bay(k, north, s, 2.1, fine)
  for (const W of [west, north]) for (const s of W === west ? [9.6, 16.6] : [11.8, 23]) { // balconies between the bays
    const line = [W.spot(s - 1.35, 0), W.spot(s - 1.35, 0.8), W.spot(s + 1.35, 0.8), W.spot(s + 1.35, 0)]
    for (const y of [FLOORS[2], FLOORS[4]]) {
      k.block('ashlar', W, s - 1.45, s + 1.45, y + 0.05, y + 0.3, 0, 0.95, EDGE)
      k.parapet(line, y + 0.3, { style: 'turned', h: 0.85, colour: EDGE, finish: 'ashlar', piers: false })
    }
  }
  for (const y of [FLOORS[1], FLOORS[3]]) k.sweep('ashlar', ring, [[0, y - 0.1], [0.16, y - 0.02], [0.16, y + 0.16], [0, y + 0.2]], EDGE)
  k.sweep('ashlar', ring, [[0, EAVES - 0.6], [0.14, EAVES - 0.54], [0.18, EAVES - 0.3], [0.52, EAVES - 0.14], [0.56, EAVES + 0.08], [-0.2, EAVES + 0.1]], EDGE)

  // the steep roof, its dormers, its flat top, and the tall red stacks
  k.sweep('slate', ring, [[0.1, EAVES + 0.1], [-SET, TOP]], GREY)
  const flat = offset(ring, -SET)
  k.sweep('painted', flat, [[0, TOP - 0.1], [0.16, TOP], [0.16, TOP + 0.3], [-0.3, TOP + 0.32]], WHITE)
  k.cap('lead', flat, TOP + 0.1, '#6d7178')
  for (const [W, lower, upper] of [[west, [3.2, 9.6, 16.6, 22.4], [6.3, 13.1, 19.8]], [north, [4, 11.8, 17.4, 23, 28.6, 32.6], [9, 14.6, 20.2, 25.8]], [S, [4, 10, 16, 22, 28], [7, 13, 19, 25]], [E, [4, 9.5, 15, 20.5], [7, 13, 18]]] as const) {
    for (const s of lower) dormer(k, W, s, EAVES + 0.5, 0.45, 1, 2.1)
    for (const s of upper) dormer(k, W, s, EAVES + 3.7, 2.35, 0.72, 1.5)
  }
  for (const [u, v] of [[17, 57.4], [26.5, 57.4], [37, 57.4], [20, 74], [33, 74], [15.6, 66.4]]) {
    k.box('stone', [u - 1.4, EAVES + 4, v - 0.6], [u + 1.4, 29.4, v + 0.6], WALL)
    k.box('ashlar', [u - 1.55, 28.9, v - 0.75], [u + 1.55, 29.2, v + 0.75], EDGE, '')
    for (let i = 0; i < 4; i++) k.lathe('stucco', u - 1 + i * 0.66, v, [[0.17, 29.4], [0.14, 30.1], [0.18, 30.15], [0, 30.15]], '#b9805c', fine ? 6 : 4)
  }
  turret(k, [RED.west + 1.5, RED.north + 1.5], 3.1, [21.2, 25, 29.6, 33.2], ([u, v]) => u < 0.4 && v < 0.4, fine)
  turret(k, [RED.west + 0.9, RED.south - 1.2], 2.1, [20.6, 23, 26, 28.6], ([u]) => u < -0.3, fine)

  // the door on the street, in an arch of pale stone
  const door = north.length / 2 + 2.3
  k.block('ashlar', north, door + 1.6, door + 5, FOOT, 4.9, 0, 0.5, EDGE)
  k.pane(north, door + 2.4, door + 4.2, 0.3, 3.8, 0.53, { nx: 2, ny: 2, type: GLAZING.timber })
  k.trim = was
}
