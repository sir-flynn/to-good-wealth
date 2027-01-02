import type { Matrix4 } from 'three'
import { chance } from '../../kit/random'
import { beam, deckAt, FLOOR, sheer } from './hull'
import { LINEN, NAVY, RED } from './measures'
import { type Person, person, type Pose } from './people'
import type { At, Solid } from '../../kit/building/Solid'

// Twelve people in each boat, all with something to do and none of them standing straight: seven at work, and five along the high rail.

const SKINS = ['#c08a68', '#a87353', '#7c5138', '#cf9f7e', '#8f6044']
const HAIR = ['#3a2a20', '#1b1512', '#6b4a2c', '#8a6a3c']
const WHITE = '#e9e5da'

/** On the edge, legs out over the side, leaning out from it: each a little in their own way. */
const rail = (i: number, r: () => number): Pose => {
  const lean = 16 + r() * 18
  const foot = (z: number): At => [0.46 + r() * 0.04, -0.27 - r() * 0.06, z]
  return {
    hip: [0, 0.12, 0], lean, aside: (r() - 0.5) * 9, feet: [foot(-0.12 - r() * 0.04), foot(0.12 + r() * 0.04)], knees: [[1, 0.9, -0.1], [1, 0.9, 0.1]],
    hands: i % 3 === 1 ? [[0.36, 0.3, -0.13], [0.36, 0.3, 0.13]] : i % 3 ? [[0.1, 0.06, -0.32], [0.38, 0.3, 0.12]] : [[0.33, 0.34, 0.08], [0.33, 0.3, -0.05]],
    nod: -6 + r() * 14, look: (r() - 0.35) * -58,
  }
}

export function crew(s: Solid, boat: Matrix4, seed: number, whole: boolean, fine: boolean) {
  const r = chance(seed)
  const n = fine ? 10 : 5
  let count = seed
  /** What they wear: white, navy or dark red above, and shorts of white or navy. */
  const dressed = () => {
    const i = count++
    const top = [LINEN, NAVY, WHITE, RED, LINEN, NAVY, RED][i % 7]
    return { top, legs: top === NAVY || i % 5 === 1 ? WHITE : NAVY, skin: SKINS[i * 3 % 5], hair: HAIR[i % 4], cap: i % 4 === 2 ? undefined : [WHITE, NAVY, WHITE, RED][i % 4], tall: 0.95 + r() * 0.09, shades: i % 3 !== 1 }
  }
  const put = (who: Omit<Person, 'top' | 'legs' | 'skin'>) => person(s, boat, { ...dressed(), ...who }, n)
  for (const [i, x] of [5.6, 6.32, 7.02, 7.75, 8.45].entries()) put({ at: [x + r() * 0.12, sheer(x) + 0.02, beam(x) - 0.38], facing: 88 + r() * 10, pose: rail(i, r) })
  // at the wheel, on the high side of it, looking up at the sails
  put({ at: [2.72, FLOOR, 0.46], facing: 0, upright: 9, pose: { hip: [0, 0.84, 0], lean: 12, feet: [[-0.12, 0.05, -0.2], [0.16, 0.05, 0.22]], hands: [[0.6, 1.22, -0.4], [0.62, 1.3, 0.3]], nod: -14, look: 6 } })
  if (!whole) return
  put({ at: [1.95, FLOOR, -0.28], facing: 30, upright: 10, pose: { hip: [0, 0.78, 0], lean: 22, feet: [[-0.1, 0.05, -0.18], [0.2, 0.05, 0.16]], hands: [[0.4, 0.95, -0.24], [0.42, 1.02, 0.22]], nod: -4, look: 30 } })
  // tailing the headsail's sheet, bent over the winch on the lee side
  put({ at: [5.95, FLOOR, -0.62], facing: -128, upright: 8, pose: { hip: [-0.08, 0.8, 0], lean: 40, feet: [[-0.1, 0.05, -0.2], [0.2, 0.05, 0.18]], hands: [[0.62, 0.98, -0.1], [0.4, 1.16, 0.24]], nod: 24 } })
  // two at the pedestal, face to face, an arm up and an arm down each
  for (const [x, facing, up] of [[7.02, 0, 1], [8.28, 180, -1]] as const) put({
    at: [x, FLOOR, 0.1], facing, upright: 8, pose: { hip: [-0.06, 0.82, 0], lean: 36, feet: [[-0.28, 0.05, -0.2], [0.14, 0.05, 0.2]], hands: [[0.6, 1.0 + 0.14 * up, -0.2], [0.6, 1.0 - 0.14 * up, 0.2]], elbows: [[-0.2, 0.3 * up, -1], [-0.2, -0.3 * up, 1]], nod: 20 },
  })
  // a hand on the mast, one knee down
  put({ at: [11.95, deckAt(12, 0.7), 0.5], facing: 190, upright: 12, pose: { hip: [0, 0.5, 0], lean: 16, feet: [[-0.34, 0.06, -0.14], [0.3, 0.05, 0.18]], knees: [[1, -0.3, -0.1], [1, 0.6, 0.1]], hands: [[0.62, 1.12, 0.16], [0.42, 0.55, 0.32]], nod: -24 } })
  // and one low by the forestay, calling the way
  put({ at: [16.2, deckAt(16.2, 0.2), 0.16], facing: 6, upright: 14, pose: { hip: [0, 0.36, 0], lean: 30, feet: [[-0.3, 0.05, -0.16], [0.26, 0.05, 0.16]], knees: [[1, 0.4, -0.3], [1, 1, 0.2]], hands: [[0.45, 0.1, -0.22], [0.35, 1.06, 0.34]], elbows: [[-0.4, 0, -1], [-0.2, -0.4, 1]], nod: -8 } })
}
