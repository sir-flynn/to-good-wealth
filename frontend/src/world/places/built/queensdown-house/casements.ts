import type { Point } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import type { Opening, Wall } from '../../kit/building/Walls'
import { GREEN } from './measures'

export interface Casement extends Opening {
  /** Leaves side by side, and level bars across each. */
  lights?: number
  bars?: number
  /** Which leaves stand ajar, by their number from the near end. */
  ajar?: readonly number[]
  /** Seen from within as well: its bars are whole, and there is no room painted behind it. */
  within?: boolean
  /** Nothing fills it. */
  hole?: boolean
  /** A door: a solid foot so high. */
  foot?: number
}
const FRAME = 0.055

/** The kit, with the steel windows of the thirties in its openings: thin dark green frames, and level bars like a ladder. */
export class House extends Kit {
  override opening(W: Wall, each: Casement, out = 0) {
    if (!each.hole) this.casement(W, each, out)
  }

  private casement(W: Wall, { s, w, y0, y1, recess = 0.11, sill = true, lights = 1, bars = 3, ajar = [], within = false, foot = 0, floor = 0 }: Casement, out: number) {
    const [a, b, back] = [s - w / 2, s + w / 2, out - recess]
    const reveal = '#cfbf9f'
    this.pane(W, a, b, y0, y1, back - 0.02, { nx: 1, ny: 1, floor: within ? 7 : floor })
    this.quad('render', W.at(a, y0, back), W.at(a, y0, out), W.at(a, y1, out), W.at(a, y1, back), reveal)
    this.quad('render', W.at(b, y0, out), W.at(b, y0, back), W.at(b, y1, back), W.at(b, y1, out), reveal)
    this.quad('render', W.at(b, y1, back), W.at(a, y1, back), W.at(a, y1, out), W.at(b, y1, out), '#a8997c')
    if (sill) {
      this.block('bricks', W, a - 0.07, b + 0.07, y0 - 0.1, y0 + 0.01, back, out + 0.07, '#a8654c')
      this.run(W, a - 0.1, b + 0.1, y0 - 0.1, out)
    }
    else this.quad('flags', W.at(b, y0, out), W.at(a, y0, out), W.at(a, y0, back), W.at(b, y0, back), '#b9ab8e')
    const [f, skip] = [back + 0.03, within ? '' : 'tb']
    const bar = (s0: number, s1: number, h0: number, h1: number, deep = f) => {
      if (this.fine || within) this.block('iron', W, s0, s1, h0, h1, back - (within ? 0.05 : 0.02), deep, GREEN, s1 - s0 > h1 - h0 ? skip.replace('b', '') : skip)
      else this.face('iron', W, s0, s1, h0, h1, deep, GREEN)
      if (within) this.quad('iron', W.at(s0, h0, back - 0.05), W.at(s1, h0, back - 0.05), W.at(s1, h1, back - 0.05), W.at(s0, h1, back - 0.05), GREEN)
    }
    bar(a, a + FRAME, y0, y1)
    bar(b - FRAME, b, y0, y1)
    bar(a + FRAME, b - FRAME, y0, y0 + FRAME + foot)
    bar(a + FRAME, b - FRAME, y1 - FRAME, y1)
    for (let i = 0; i < lights; i++) {
      const [p, q] = [a + w * i / lights, a + w * (i + 1) / lights]
      if (i) bar(p - 0.035, p + 0.035, y0 + FRAME, y1 - FRAME)
      for (let n = 1; n <= bars; n++) {
        const y = y0 + foot + (y1 - y0 - foot) * n / (bars + 1)
        bar(p + 0.035, q - 0.035, y - 0.016, y + 0.016, f - 0.012)
      }
      if (ajar.includes(i)) this.leaf(W, i ? q - 0.03 : p + 0.03, i ? p : q, y0 + 0.05, y1 - 0.05, f, bars)
    }
  }

  /** What the rain has washed down the wall under a sill. */
  run(W: Wall, s0: number, s1: number, top: number, out = 0) {
    const [own, low] = [Math.floor(this.random() * 50), top - 0.95]
    this.quad('stains', W.at(s1, low, out + 0.004), W.at(s0, low, out + 0.004), W.at(s0, top, out + 0.004), W.at(s1, top, out + 0.004), '#5d5a48', [[own + 1, 1], [own, 1], [own, 0], [own + 1, 0]])
  }

  /** One leaf that stands open, hinged at `hinge` and as wide as it is from there to `end`. */
  private leaf(W: Wall, hinge: number, end: number, y0: number, y1: number, out: number, bars: number) {
    const [wide, way] = [Math.abs(end - hinge), Math.sign(end - hinge)]
    const at = (t: number, y: number): Point => W.at(hinge + way * t * wide * 0.5, y, out + t * wide * 0.86)
    const strip = (t0: number, t1: number, h0: number, h1: number) => {
      this.quad('iron', at(t0, h0), at(t1, h0), at(t1, h1), at(t0, h1), GREEN)
    }
    strip(0, 0.07, y0, y1)
    strip(0.93, 1, y0, y1)
    this.quad('gloss', at(0.07, y0), at(0.93, y0), at(0.93, y1), at(0.07, y1), '#93a9ba')
    for (let n = 0; n <= bars + 1; n++) {
      const y = y0 + (y1 - y0) * n / (bars + 1)
      strip(0.07, 0.93, y - 0.02, y + 0.02)
    }
  }
}
