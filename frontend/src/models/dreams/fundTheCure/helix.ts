import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { ball, drum } from '../../kit/shapes/solids'

const RADIUS = 0.2
// B-form DNA: a turn is 1.7 times as tall as the helix is wide, and holds ten and a half pairs
const TURN = RADIUS * 2 * 1.7
const PAIRS_PER_TURN = 10.5
// the strands are not opposite one another, which leaves one groove wide and the other narrow
const OFFSET = (150 / 180) * Math.PI
const TURNS = 2

const brass = finish('#d9a873', 0.35, { metalness: 0.35, glow: 0.7 })
const silver = finish('#e6dcea', 0.3, { metalness: 0.2, glow: 0.35 })
const BASES = [finish('#a9614f', 0.6, { glow: 0.4 }), finish('#8a6aa6', 0.6, { glow: 0.4 }), finish('#c69a62', 0.6, { glow: 0.4 }), finish('#6f86a0', 0.6, { glow: 0.4 })]
const SEQUENCE = [0, 2, 3, 1, 0, 0, 2, 1, 3, 2, 0, 1, 1, 3, 2, 0, 3, 1, 2, 2, 0, 3]
const PARTNER = [1, 0, 3, 2]

/** A right-handed double helix standing on y = 0. */
export function doubleHelix(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const height = TURN * TURNS
  const at = (turns: number, offset: number) => {
    const angle = turns * Math.PI * 2 + offset
    return new Vector3(Math.cos(angle) * RADIUS, turns * TURN, -Math.sin(angle) * RADIUS)
  }
  const segments = high ? 44 : 22
  for (const [offset, material] of [[0, brass], [OFFSET, silver]] as const) {
    for (let i = 0; i < segments; i++) {
      limb(s, at((i / segments) * TURNS, offset), at(((i + 1.08) / segments) * TURNS, offset), 0.024, 0.024, high ? 6 : 4, material)
    }
    for (const end of [0, TURNS]) ball(s, at(end, offset).toArray(), 0.024, high ? 1 : 0, material)
  }
  const pairs = Math.floor(TURNS * PAIRS_PER_TURN)
  for (let i = 0; i < pairs; i++) {
    const turns = (i + 0.5) / PAIRS_PER_TURN
    const [a, b] = [at(turns, 0), at(turns, OFFSET)]
    const middle = a.clone().lerp(b, 0.5)
    const base = SEQUENCE[i % SEQUENCE.length]
    limb(s, a, middle, 0.012, 0.012, high ? 5 : 3, BASES[base])
    limb(s, middle, b, 0.012, 0.012, high ? 5 : 3, BASES[PARTNER[base]])
  }
  drum(s, [0, -0.06, 0], 0.24, 0.22, 0.04, high ? 28 : 14, P.paleStone)
  drum(s, [0, -0.021, 0], 0.006, 0.006, height + 0.021, 5, P.bronze)
}
