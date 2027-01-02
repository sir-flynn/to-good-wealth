import { Matrix4, Vector3 } from 'three'
import { rod } from '../../../models/kit/shapes/solids'
import { tube } from '../../../models/kit/shapes/tube'
import { box } from '../../../models/sculpt/box'
import { finish } from '../../../models/sculpt/finish'
import { Sculptor } from '../../../models/sculpt/Sculptor'
import { brass, WEAVE } from '../light/solid'
import { FREE, SEATS } from '../seats'

const velvet = finish('#4a2440', 0.7, { pattern: WEAVE.skin })

/** A delicate chair of thin bent brass: four fine legs, an oval back with a fan of wires, and a small cushion. */
function chair(sides: number): Sculptor {
  const s = new Sculptor()
  const [w, d, seat] = [0.205, 0.2, 0.44]
  const [leg, wire] = sides > 8 ? [6, 4] : [3, 3]
  for (const side of [-1, 1]) {
    rod(s, [side * w * 1.1, 0.005, d * 1.12], [side * w * 0.92, seat, d * 0.9], 0.0095, brass, leg)
    rod(s, [side * w * 1.08, 0.005, -d * 1.35], [side * w * 0.88, seat, -d * 0.9], 0.0095, brass, leg)
    rod(s, [side * w * 1.0, 0.2, d], [side * w * 0.99, 0.2, -d * 1.1], 0.005, brass, wire)
  }
  rod(s, [-w, 0.2, 0], [w, 0.2, 0], 0.005, brass, wire)
  box(s, [-w, w], [seat - 0.012, seat + 0.006], [-d, d], brass, { bevel: 0.006 })
  box(s, [-w * 0.96, w * 0.96], [seat + 0.006, seat + 0.052], [-d * 0.95, d * 0.95], velvet, { bevel: 0.022 })
  const back = (t: number): readonly [number, number, number, number] => {
    const a = Math.PI * (1.12 - 1.24 * t)
    const y = 0.66 + Math.sin(a) * 0.25
    return [Math.cos(a) * w * 1.02, y, -d * 0.92 - (y - seat) * 0.2, 0.0098]
  }
  const bow = Array.from({ length: 9 }, (_, i) => back(i / 8))
  const foot = (side: number) => [side * w * 0.9, seat, -d * 0.9, 0.0098] as const
  tube(s, [foot(-1), ...bow, foot(1)], sides > 12 ? 26 : sides > 8 ? 14 : 9, leg, brass)
  for (let i = 1; i < 6; i++) {
    const [x, y, z] = back(0.14 + i * 0.12)
    rod(s, [(i - 3) * 0.035, seat, -d * 0.92], [x, y, z], 0.0042, brass, wire)
  }
  return s
}

/** All ten. The free one is drawn back from the table and a little askew, as by a waiter. */
export function chairs(into: Sculptor, sides: number) {
  const one = chair(sides)
  SEATS.forEach(({ x, z, turn }, i) => {
    const place = new Matrix4().makeRotationY(turn).setPosition(x, 0, z)
    if (i === FREE) place.multiply(new Matrix4().makeRotationY(-0.32).setPosition(new Vector3(0.06, 0, -0.3)))
    into.append(one, place)
  })
}
