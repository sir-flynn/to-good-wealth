import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit, Parapet } from '../../kit/building/Kit'
import type { Plan } from '../plan'

const LEVEL = -0.35
const DEEP = LEVEL - 5
const PATH = -15.4
const STEP = 0.5
const DRESSED = '#978b78'
const SHADED = '#8d8577'
const BAY: Spot[] = Array.from({ length: 13 }, (_, i) => {
  const t = (i / 12 - 0.5) * 2.5
  return [43.5 + Math.sin(t) * 16.2, 131.2 + Math.cos(t) * 15.8]
})

function lawnWall(k: Kit, line: readonly Spot[], style: Parapet['style']) {
  const back = [...line].reverse()
  k.sweep('stone', back, [[0.12, DEEP], [0.12, LEVEL]], '#8c8171', false)
  k.parapet(back, LEVEL, { style, h: 0.98, colour: DRESSED })
}

/**
 * The wall between the upper lawn and the park, with a round bay for the fountain, and steps down on the line of the path.
 * Gives the foot of the steps, for the lamps there.
 */
export function gardenWalls(k: Kit, at: Plan) {
  lawnWall(k, [[-46, 138], [-17.4, 138]], null)
  lawnWall(k, [[-13.4, 138], [28.2, 137.6]], null)
  lawnWall(k, BAY, 'baluster')
  lawnWall(k, [[58.8, 136.4], [92, 137], [126, 135]], null)

  const drop = LEVEL - at(PATH, 145.5)
  const count = Math.max(4, Math.round(drop / 0.155))
  for (let i = 0; i < count; i++) {
    const landing = i > count / 2 ? 0.7 : 0
    k.box('stone', [-17.2, DEEP, 138 + i * STEP + landing], [-13.6, LEVEL - (i + 1) * drop / (count + 1), 138.55 + (i + 1) * STEP + 0.7], i % 2 ? SHADED : '#827a6c')
  }
  const foot = 138.7 + count * STEP + 0.7
  const low = LEVEL - drop
  const top = LEVEL + 0.75
  for (const u of [-17.6, -13.2]) {
    const HALF = 0.32
    k.quad('stone', [u - HALF, low + 0.62, foot], [u + HALF, low + 0.62, foot], [u + HALF, top, 138], [u - HALF, top, 138], '#a2917a')
    for (const g of [-1, 1]) {
      const out = u + g * HALF
      const [a, b, c, d]: Point[] = [[out, low - 2, foot], [out, low - 2, 138], [out, top, 138], [out, low + 0.62, foot]]
      if (g > 0) k.quad('stone', a, b, c, d, SHADED)
      else k.quad('stone', b, a, d, c, SHADED)
    }
    k.box('stone', [u - 0.55, low - 1, foot - 0.1], [u + 0.55, low + 0.8, foot + 1], DRESSED)
  }
  return { foot, low }
}
