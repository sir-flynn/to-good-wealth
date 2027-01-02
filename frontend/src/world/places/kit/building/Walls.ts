import { Faces, type Point, type Spot } from './Faces'

/** A wall between two spots. Places on it are given along it from the first, by height, and by how far they stand out. */
export interface Wall {
  length: number
  /** The way it runs. */
  way: Spot
  /** The way it faces. */
  facing: Spot
  at(along: number, y: number, out?: number): Point
  spot(along: number, out?: number): Spot
  /** How far along it a u or a v lies, whichever it runs with. */
  along(place: number): number
}

/** Outside is on the left of the way from a to b, which is the outside of outlines drawn clockwise as seen from above. */
export function wall(a: Spot, b: Spot): Wall {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const way: Spot = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  const facing: Spot = [way[1], -way[0]]
  const spot = (along: number, out = 0): Spot => [a[0] + way[0] * along + facing[0] * out, a[1] + way[1] * along + facing[1] * out]
  return {
    length, way, facing, spot,
    at(along, y, out = 0) {
      const [u, v] = spot(along, out)
      return [u, y, v]
    },
    along: (place) => (Math.abs(way[0]) > Math.abs(way[1]) ? (place - a[0]) / way[0] : (place - a[1]) / way[1]),
  }
}

/** What fills an opening: sashes with bars, plate sashes, a green glazed door, a green frame, a modern frame, painted timber. */
export const GLAZING = { sashes: 0, plate: 1, door: 2, greenFrame: 3, modern: 4, timber: 5 } as const

export interface Glazing {
  /** Panes across and up. */
  nx?: number
  ny?: number
  type?: number
  floor?: number
  /** No lamp ever burns behind it. */
  dark?: boolean
}

export interface Opening extends Glazing {
  /** Its middle along the wall, and its width. */
  s: number
  w: number
  y0: number
  y1: number
  recess?: number
  sill?: boolean
  head?: boolean
  reveal?: string
}

/** What stands for a floor without lamps. */
const UNLIT = 9
const TRIM = '#b7a585'
const REVEAL = '#a8987c'

/** Walls with true openings. */
export class Walls extends Faces {
  /** False leaves out the sills, heads and other small mouldings that nobody can make out on the smallest screens. */
  fine = true
  /** What sills, heads and the depth of windows are made of, for a building that is not of brown stone. */
  trim = { finish: 'stone', colour: TRIM, reveal: REVEAL }

  /** Part of a wall's face, `out` in front of it. */
  face(finish: string, W: Wall, s0: number, s1: number, y0: number, y1: number, out: number, colour: string) {
    this.quad(finish, W.at(s1, y0, out), W.at(s0, y0, out), W.at(s0, y1, out), W.at(s1, y1, out), colour, [[-s1, y0], [-s0, y0], [-s0, y1], [-s1, y1]])
  }

  /** A block standing out from a wall between two depths. `skip` leaves out its top or its underside. */
  block(finish: string, W: Wall, s0: number, s1: number, y0: number, y1: number, inner: number, outer: number, colour: string, skip = '') {
    this.face(finish, W, s0, s1, y0, y1, outer, colour)
    this.quad(finish, W.at(s0, y0, outer), W.at(s0, y0, inner), W.at(s0, y1, inner), W.at(s0, y1, outer), colour)
    this.quad(finish, W.at(s1, y0, inner), W.at(s1, y0, outer), W.at(s1, y1, outer), W.at(s1, y1, inner), colour)
    if (!skip.includes('t')) this.quad(finish, W.at(s1, y1, outer), W.at(s0, y1, outer), W.at(s0, y1, inner), W.at(s1, y1, inner), colour)
    if (!skip.includes('b')) this.quad(finish, W.at(s1, y0, inner), W.at(s0, y0, inner), W.at(s0, y0, outer), W.at(s1, y0, outer), colour)
  }

  /** The glazed part of a window. Each has a number of its own, which settles whether it is lit, and its blinds and curtains. */
  pane(W: Wall, s0: number, s1: number, y0: number, y1: number, out: number, { nx = 3, ny = 4, type = GLAZING.sashes, floor = 0, dark = false }: Glazing = {}) {
    const bag = this.bag('window')
    const corners = [W.at(s1, y0, out), W.at(s0, y0, out), W.at(s0, y1, out), W.at(s1, y1, out)]
    const across = [[0, 0], [1, 0], [1, 1], [0, 1]]
    const own = this.random() * 97 + 1
    for (const i of [0, 1, 2, 0, 2, 3]) {
      bag.position.push(...corners[i])
      bag.normal.push(W.facing[0], 0, W.facing[1])
      bag.metres.push(across[i][0] * (s1 - s0), y0)
      bag.color.push(1, 1, 1)
      bag.uv.push(...across[i])
      bag.pane.push(s1 - s0, y1 - y0, nx, ny)
      bag.kind.push(own, dark ? UNLIT : floor, type)
    }
  }

  /** A window opening: its reveals, glazing and sill. The wall round it is left to `front`. */
  opening(W: Wall, { s, w, y0, y1, recess = 0.17, sill = true, head = false, reveal = this.trim.reveal, ...glazing }: Opening, out = 0) {
    const [a, b, back] = [s - w / 2, s + w / 2, out - recess]
    this.pane(W, a, b, y0, y1, back, glazing)
    const { finish, colour } = this.trim
    this.quad(finish, W.at(a, y0, back), W.at(a, y0, out), W.at(a, y1, out), W.at(a, y1, back), reveal)
    this.quad(finish, W.at(b, y0, out), W.at(b, y0, back), W.at(b, y1, back), W.at(b, y1, out), reveal)
    this.quad(finish, W.at(b, y1, back), W.at(a, y1, back), W.at(a, y1, out), W.at(b, y1, out), reveal)
    if (sill && this.fine) this.block(finish, W, a - 0.12, b + 0.12, y0 - 0.16, y0, out - 0.05, out + 0.09, colour)
    if (head && this.fine) this.block(finish, W, a - 0.14, b + 0.14, y1 + 0.02, y1 + 0.17, out, out + 0.08, colour, 'b')
  }

  /** A wall with openings cut through it, in level bands so that no opening is ever covered. */
  front(finish: string, W: Wall, y0: number, y1: number, openings: readonly Opening[], colour: string, out = 0, s0 = 0, s1 = W.length) {
    const rows: { y0: number; y1: number; list: Opening[] }[] = []
    for (const each of openings) {
      let row = rows.find((found) => each.y0 < found.y1 - 0.01 && each.y1 > found.y0 + 0.01)
      if (!row) rows.push(row = { y0: each.y0, y1: each.y1, list: [] })
      row.y0 = Math.min(row.y0, each.y0)
      row.y1 = Math.max(row.y1, each.y1)
      row.list.push(each)
    }
    let y = y0
    for (const row of rows.sort((a, b) => a.y0 - b.y0)) {
      if (row.y0 > y) this.face(finish, W, s0, s1, y, row.y0, out, colour)
      let s = s0
      for (const each of row.list.sort((a, b) => a.s - b.s)) {
        const [a, b] = [each.s - each.w / 2, each.s + each.w / 2]
        if (a > s) this.face(finish, W, s, a, row.y0, row.y1, out, colour)
        if (each.y0 > row.y0 + 0.001) this.face(finish, W, a, b, row.y0, each.y0, out, colour)
        if (each.y1 < row.y1 - 0.001) this.face(finish, W, a, b, each.y1, row.y1, out, colour)
        this.opening(W, each, out)
        s = b
      }
      if (s < s1) this.face(finish, W, s, s1, row.y0, row.y1, out, colour)
      y = row.y1
    }
    if (y < y1) this.face(finish, W, s0, s1, y, y1, out, colour)
  }

  /** Dressed corner stones, long and short, at the near or the far end of a wall. */
  quoin(W: Wall, end: 'near' | 'far', y0: number, y1: number) {
    let long = true
    for (let y = y0; y < y1 - 0.05; long = !long) {
      const top = Math.min(y + 0.62, y1)
      const w = long ? 0.95 : 0.62
      this.face('stone', W, end === 'far' ? W.length - w : 0, end === 'far' ? W.length : w, y, top, 0.03, '#a99a7e')
      y = top
    }
  }
}
