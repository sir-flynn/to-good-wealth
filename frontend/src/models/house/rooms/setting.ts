import { CylinderGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, Vector2, Vector3 } from 'three'
import { box, type Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import { Sculptor } from '../../sculpt/Sculptor'
import { sheet } from '../../sculpt/sheet'
import { type Station, tube } from '../../kit/shapes/tube'
import { place } from '../../kit/placing/place'

/** How finely the rooms are made: what can be told apart from the board, with the smaller things, or with fine edges too. */
export type Making = 'plain' | 'soft' | 'fine'
/** What is always there, or only what is seen by somebody who has come close. */
export type Part = 'rooms' | 'close'

export type Point = readonly [x: number, y: number, z: number]

export interface Lamp {
  at: Vector3
  /** Colour times strength, for something one unit away. */
  light: readonly [number, number, number]
  /** How wide the light itself is, so that nothing beside it burns out. */
  size: number
  /** Where its shade lets it out: 1 straight down, -1 straight up, 0 everywhere. */
  down: number
  fire: boolean
}

interface BoxLook {
  /** Softened edge. Only the finest making has any unless asked. */
  bevel?: number
  /** Splits large faces so that light can fall across them. */
  cell?: number
  /** Which faces are drawn: any of top, bottom, left, right, front and back, by their first letters, with k for the back. */
  faces?: string
  /** Whether it keeps light from what is behind it. */
  shade?: boolean
}

/** Units of the house in a metre: its doors are 2.4 m high. */
export const METRE = 0.37

/** Furniture is made in metres round its own feet, and then set down in a room of the house. */
export class Setting {
  readonly solid = new Sculptor()
  readonly glass = new Sculptor()
  /** Boxes that keep light away: least x, y and z, and then the most. */
  readonly shades: number[][] = []
  readonly lamps: Lamp[] = []
  readonly soft: boolean
  readonly fine: boolean
  /** The smallest square of a panel, in units of the house, however fine it is asked for. */
  private readonly least: number
  private matrix = new Matrix4()
  private closeUp = false

  /** What is not of the wanted part is still made where it shades something, but goes nowhere. */
  constructor(making: Making, private readonly part: Part) {
    this.soft = making !== 'plain'
    this.fine = making === 'fine'
    this.least = this.fine ? 0.085 : this.soft ? 0.125 : 0.26
  }

  private get to(): Sculptor { return this.closeUp === (this.part === 'close') ? this.solid : new Sculptor() }
  private get pane(): Sculptor { return this.closeUp === (this.part === 'close') ? this.glass : new Sculptor() }

  /** Something so small that it is made only for whoever comes close, and never at the plainest. */
  close(make: () => void): void {
    if (this.part !== 'close' || !this.soft) return
    this.closeUp = true
    make()
    this.closeUp = false
  }

  within(matrix: Matrix4, make: () => void): void {
    const before = this.matrix
    this.matrix = before.clone().multiply(matrix)
    make()
    this.matrix = before
  }

  /** Sets something down that is made in metres, turned by `yaw`. */
  put(x: number, y: number, z: number, make: () => void, yaw = 0, scale = 1): void {
    this.within(place(x, y, z, yaw, METRE * scale), make)
  }

  /** The same, for a part of something that is in metres already. */
  inside(x: number, y: number, z: number, make: () => void, yaw = 0): void {
    this.within(place(x, y, z, yaw), make)
  }

  shade(x: Span, y: Span, z: Span): void {
    const low = [Infinity, Infinity, Infinity]
    const high = [-Infinity, -Infinity, -Infinity]
    for (const px of x) for (const py of y) for (const pz of z) {
      const p = new Vector3(px, py, pz).applyMatrix4(this.matrix).toArray()
      for (let k = 0; k < 3; k++) {
        low[k] = Math.min(low[k], p[k])
        high[k] = Math.max(high[k], p[k])
      }
    }
    this.shades.push([...low, ...high])
  }

  box(x: Span, y: Span, z: Span, finish: Finish, { bevel, cell = Infinity, faces = this.soft ? 'tblrfk' : 'tlrf', shade = true }: BoxLook = {}): void {
    if (shade && !this.closeUp) this.shade(x, y, z)
    const edge = bevel === undefined ? (this.fine && cell === Infinity && faces.length === 6 ? 0.01 : 0) : this.soft ? bevel : 0
    if (edge > 0) return box(this.to, x, y, z, finish, { bevel: edge, matrix: this.matrix })
    const [[x0, x1], [y0, y1], [z0, z1]] = [x, y, z]
    const face = (letter: string, from: Point, u: Point, v: Point) => { if (faces.includes(letter)) this.panel(from, u, v, finish, cell) }
    const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0]
    face('t', [x0, y1, z1], [w, 0, 0], [0, 0, -d])
    face('b', [x0, y0, z0], [w, 0, 0], [0, 0, d])
    face('f', [x0, y0, z1], [w, 0, 0], [0, h, 0])
    face('k', [x1, y0, z0], [-w, 0, 0], [0, h, 0])
    face('r', [x1, y0, z1], [0, 0, -d], [0, h, 0])
    face('l', [x0, y0, z0], [0, 0, d], [0, h, 0])
  }

  /** A flat piece from a corner along `u` and `v`, facing u cross v, in squares of at most `cell`. */
  panel(from: Point, u: Point, v: Point, finish: Finish, cell = Infinity): void {
    const [start, across, up] = [from, u, v].map((p) => new Vector3(...p))
    const size = Math.max(cell, this.least / this.matrix.getMaxScaleOnAxis())
    const columns = Math.max(1, Math.ceil(across.length() / size - 1e-6))
    const rows = Math.max(1, Math.ceil(up.length() / size - 1e-6))
    const normal = across.clone().cross(up).transformDirection(this.matrix)
    const s = this.to
    const at = (i: number, j: number) => start.clone().addScaledVector(across, i / columns).addScaledVector(up, j / rows)
    const grid = Array.from({ length: columns + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => s.vertex(at(i, j).applyMatrix4(this.matrix), normal, finish)))
    for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) s.quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1])
  }

  /** Cloth or anything else that curves: a point for each u and v from 0 to 1. Its light is worked out for the side that u cross v points to, or with `flip` for the other. */
  cloth(columns: number, rows: number, at: (u: number, v: number) => Vector3, finish: Finish, flip = false): void {
    sheet(this.to, this.soft ? columns : Math.ceil(columns / 2), this.soft ? rows : Math.ceil(rows / 2), (u, v) => at(u, v).applyMatrix4(this.matrix), finish, flip)
  }

  /** A stuffed cushion lying flat, or leaning by `pitch` and `roll`. */
  cushion([x, y, z]: Point, [w, h, d]: Point, finish: Finish, turn: { yaw?: number; pitch?: number; roll?: number } = {}): void {
    const matrix = new Matrix4().makeRotationY(turn.yaw ?? 0).multiply(new Matrix4().makeRotationX(turn.pitch ?? 0)).multiply(new Matrix4().makeRotationZ(turn.roll ?? 0)).setPosition(x, y, z)
    this.within(matrix, () => {
      if (!this.soft) return this.box([-w / 2, w / 2], [-h / 2, h / 2], [-d / 2, d / 2], finish, { shade: false })
      const steps = this.fine ? 6 : 4
      for (const side of [1, -1]) {
        this.cloth(steps, steps, (u, v) => {
          const [a, b] = [u * 2 - 1, (v * 2 - 1) * side]
          const full = ((1 - a ** 4) * (1 - b ** 4)) ** 0.5
          const drawn = 1 - 0.07 * (1 - Math.abs(a * b)) // the edges are drawn in between the corners
          return new Vector3((a * w * drawn) / 2, (side * h * full) / 2, (-b * d * drawn) / 2)
        }, finish)
      }
    })
  }

  private round(sides: number): number { return this.fine ? sides : this.soft ? Math.max(6, Math.round(sides * 0.6)) : Math.max(5, Math.round(sides * 0.4)) }

  /** Turned on a lathe: [radius, height] from the bottom up. */
  turned(at: Point, profile: readonly (readonly [number, number])[], finish: Finish, sides = 16, glass = false): void {
    const geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), this.round(sides))
    ;(glass ? this.pane : this.to).add(geometry, finish, this.matrix.clone().multiply(new Matrix4().setPosition(...at)))
  }

  drum([x, y, z]: Point, bottom: number, top: number, height: number, finish: Finish, sides = 16, shade = false): void {
    if (shade) this.shade([x - bottom * 0.8, x + bottom * 0.8], [y, y + height], [z - bottom * 0.8, z + bottom * 0.8])
    this.to.add(new CylinderGeometry(top, bottom, height, this.round(sides), 1), finish, this.matrix.clone().multiply(new Matrix4().setPosition(x, y + height / 2, z)))
  }

  ball([x, y, z]: Point, size: number | Point, finish: Finish, detail = this.fine ? 2 : 1): void {
    const [w, h, d] = typeof size === 'number' ? [size, size, size] : size
    this.to.add(new IcosahedronGeometry(1, this.soft ? detail : Math.min(1, detail)), finish, this.matrix.clone().multiply(new Matrix4().makeScale(w, h, d).setPosition(x, y, z)))
  }

  rod(from: Point, to: Point, radius: number, finish: Finish, sides = this.fine ? 6 : 4): void {
    const [a, b] = [from, to].map((p) => new Vector3(...p).applyMatrix4(this.matrix))
    const size = this.matrix.getMaxScaleOnAxis()
    limb(this.to, a, b, radius * size, radius * size, this.soft ? sides : 3, finish)
  }

  /** A bent tube through some points. */
  tube(stations: readonly Station[], rings: number, sides: number, finish: Finish): void {
    const part = new Sculptor()
    tube(part, stations, this.soft ? rings : Math.ceil(rings / 2), this.round(sides * 1.2), finish)
    this.to.append(part, this.matrix)
  }

  /** Anything made by the tools the dreams are made with. */
  add(make: (s: Sculptor) => void): void {
    const part = new Sculptor()
    make(part)
    this.to.append(part, this.matrix)
  }

  /** A sheet of clear glass, given by its corners all the way round. */
  sheet(corners: readonly Point[], normal: Point, finish: Finish): void {
    const s = this.pane
    const [a, b, c, d] = corners.map((p) => s.vertex(new Vector3(...p).applyMatrix4(this.matrix), new Vector3(...normal).transformDirection(this.matrix), finish))
    s.quad(a, b, c, d)
  }

  /** A pane of it with a thickness. */
  clear(x: Span, y: Span, z: Span, finish: Finish): void { box(this.pane, x, y, z, finish, { matrix: this.matrix }) }

  lamp([x, y, z]: Point, light: readonly [number, number, number], { size = 0.12, down = 0, fire = false }: Partial<Omit<Lamp, 'at' | 'light'>> = {}): void {
    this.lamps.push({ at: new Vector3(x, y, z).applyMatrix4(this.matrix), light, size, down, fire })
  }
}
