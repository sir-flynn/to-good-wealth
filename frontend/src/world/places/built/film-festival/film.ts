import type { Point } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'

// Somebody in profile who looks out to sea from the great screen, drawn from a few curves: nought is the chin, and one the top of the forehead.

const soft = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** A round swelling about a height, and one that rises slowly from above and ends at once below, as a nose does. */
const swell = (y: number, at: number, high: number, out: number) => out * Math.exp(-(((y - at) / high) ** 2))
const nose = (y: number) => 0.108 * (y > 0.372 ? Math.max(0, 1 - (y - 0.372) / 0.17) ** 1.15 : Math.max(0, 1 - (0.372 - y) / 0.045) ** 0.6)
/** Half an egg: how wide a skull is at a height, from its widest place to its crown. */
const egg = (y: number, widest: number, crown: number, wide: number) => wide * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - widest) / (crown - widest)) ** 2.1))

const CROWN = 1.05
/** Shoulders, from where the neck begins to spread. */
const shoulder = (y: number, from: number, wide: number) => wide * (1 - Math.exp(-Math.max(0, from - y) * 5.2)) + Math.max(0, from - y) * 0.16
/** Where the face, the throat and the breast are, out towards the sun. */
function before(y: number) {
  const face = egg(y, 0.62, CROWN, 0.415) - 0.03 * soft(0.6, 0.3, y) + nose(y) + swell(y, 0.272, 0.022, 0.046) + swell(y, 0.205, 0.024, 0.038) + swell(y, 0.055, 0.055, 0.05) - swell(y, 0.54, 0.035, 0.018)
  return -(0.125 + (face - 0.125) * soft(-0.075, 0.012, y)) - shoulder(y, -0.24, 0.62)
}
/** Where the hair, the nape and the back are. */
function behind(y: number) {
  const skull = egg(y, 0.62, CROWN, 0.47)
  const hair = 0.2 + (skull - 0.2) * soft(0.02, 0.45, y)
  const knot = 0.45 + 0.16 * Math.sqrt(Math.max(0, 1 - ((y - 0.43) / 0.17) ** 2))
  return (Math.abs(y - 0.43) < 0.17 ? Math.max(hair, knot) : hair) + shoulder(y, -0.17, 0.86)
}

/** A head and shoulders cut out of the picture, with the light of the low sun along the face. `put` takes a place in the picture to where it hangs. */
export function sitter(k: Kit, put: (x: number, y: number) => Point, [x, chin]: readonly [number, number], size: number) {
  const DARK = '#00ff00' // what the finish takes for somebody, and not for the picture
  const foot = (-0.5 - chin) / size // where the picture ends
  const N = k.fine ? 90 : 44
  const at = (along: number, up: number) => put(x + along * size, chin + up * size)
  for (let i = 0; i < N; i++) {
    const [y0, y1] = [foot + (CROWN - foot) * i / N, foot + (CROWN - foot) * (i + 1) / N]
    const [a0, b0, a1, b1] = [before(y0), behind(y0), before(y1), behind(y1)]
    // the edge towards the sun is a strip of its own, so that its light keeps one breadth
    const [r0, r1] = [Math.min(0.1, (b0 - a0) / 2), Math.min(0.1, (b1 - a1) / 2)]
    k.quad('film', at(a0, y0), at(a0 + r0, y0), at(a1 + r1, y1), at(a1, y1), DARK, [[0, 0], [0.1, 0], [0.1, 1], [0, 1]])
    k.quad('film', at(a0 + r0, y0), at(b0, y0), at(b1, y1), at(a1 + r1, y1), DARK, [[0.1, 0], [1, 0], [1, 1], [0.1, 1]])
  }
}
