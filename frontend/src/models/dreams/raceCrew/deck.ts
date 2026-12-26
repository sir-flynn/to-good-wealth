import { Matrix4, TorusGeometry, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { crew, SKIN } from '../../kit/people/crew'
import type { Figure } from '../../kit/people/crew'
import { DECK } from './hull'

const jacket = finish('#7a4c5a', 0.85)
const navy = finish('#3b3358', 0.85)
const well = finish('#3a2a3e', 0.8, { glow: 0.35 })

const WINDWARD = Math.PI / 2 // out over the high side
const FORWARD = Math.PI / 2
const seated = (x: number): Figure => ({ at: new Vector3(x, DECK - 0.02, 1.62 - Math.abs(x - 9) * 0.03), facing: 0, pose: 'sit', lean: 0.25, arms: 0.9 })

const CREW: Figure[] = [
  // the helmsman, the tactician beside him and the trimmers, standing in the wells
  { at: new Vector3(2.9, DECK - 0.55, 0.42), facing: FORWARD, arms: 1.1, lean: 0.1, shirt: P.linen, trousers: navy },
  { at: new Vector3(2.1, DECK - 0.55, -0.35), facing: FORWARD, arms: 0.3, shirt: jacket, trousers: P.linen, skin: SKIN[1] },
  { at: new Vector3(6.2, DECK - 0.6, -0.85), facing: WINDWARD * 1.4, arms: 1.4, lean: 0.3, shirt: P.linen, trousers: navy },
  // two on each coffee grinder, facing over the handles
  { at: new Vector3(6.95, DECK - 0.6, 0.35), facing: FORWARD, arms: 1.3, lean: 0.55, shirt: navy, trousers: P.linen, skin: SKIN[2] },
  { at: new Vector3(8.35, DECK - 0.6, 0.35), facing: -FORWARD, arms: 1.3, lean: 0.55, shirt: jacket, trousers: P.linen },
  // one hand at the mast, a bowman crouched by the forestay
  { at: new Vector3(11.9, DECK, 0.75), facing: -FORWARD, arms: 1.9, shirt: P.linen, trousers: navy, skin: SKIN[1] },
  { at: new Vector3(16.6, DECK + 0.15, 0.3), facing: FORWARD, arms: 0.9, lean: 0.5, shirt: jacket, trousers: P.linen },
  // the rest are weight on the high side
  { ...seated(8.9), shirt: P.linen, trousers: navy },
  { ...seated(9.7), shirt: jacket, trousers: P.linen, skin: SKIN[2] },
  { ...seated(10.5), shirt: P.linen, trousers: navy, skin: SKIN[1] },
  { ...seated(5.2), shirt: navy, trousers: P.linen },
]

function winch(s: Sculptor, x: number, z: number, sides: number): void {
  limb(s, new Vector3(x, DECK, z), new Vector3(x, DECK + 0.32, z), 0.2, 0.15, sides, P.hullWhite)
  box(s, [x - 0.12, x + 0.12], [DECK + 0.3, DECK + 0.34], [z - 0.12, z + 0.12], P.bronze)
}

export function deckGear(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  // steering well, then the long well where the grinders work, then hatches
  for (const [x0, x1, half] of [[1.5, 3.9, 0.85], [5.4, 9, 1.05]] as const) {
    box(s, [x0, x1], [DECK - 0.1, DECK + 0.03], [-half, half], well)
    for (const side of [-1, 1]) box(s, [x0 - 0.06, x1 + 0.06], [DECK - 0.1, DECK + 0.14], [side * half - 0.05, side * half + 0.05], P.teak)
    for (const x of [x0, x1]) box(s, [x - 0.05, x + 0.05], [DECK - 0.1, DECK + 0.14], [-half, half], P.teak)
  }
  box(s, [13.2, 14.3], [DECK, DECK + 0.16], [-0.45, 0.45], P.teak, { bevel: high ? 0.05 : 0 })
  box(s, [13.35, 14.15], [DECK + 0.14, DECK + 0.18], [-0.32, 0.32], P.lampStrip)
  s.add(new TorusGeometry(0.62, 0.05, high ? 5 : 3, high ? 18 : 9), P.bronze, new Matrix4().makeRotationY(Math.PI / 2).setPosition(3.45, DECK + 0.5, 0.42))
  box(s, [3.42, 3.62], [DECK - 0.1, DECK + 0.5], [0.32, 0.52], P.hullWhite)
  box(s, [3.45, 3.6], [DECK + 0.5, DECK + 0.6], [0.35, 0.49], P.bulb)
  // the coffee grinder: a pedestal with a handle each side
  box(s, [7.55, 7.75], [DECK - 0.1, DECK + 0.62], [0.25, 0.45], P.hullWhite)
  box(s, [7.3, 8], [DECK + 0.58, DECK + 0.66], [-0.05, 0.75], P.bronze)
  for (const side of [-1, 1]) {
    winch(s, 5, side * 1.35, high ? 8 : 5)
    winch(s, 6.4, side * 1.4, high ? 8 : 5)
    if (high) winch(s, 10.4, side * 0.7, 8)
  }
  for (const person of CREW) crew(s, person, detail)
}
