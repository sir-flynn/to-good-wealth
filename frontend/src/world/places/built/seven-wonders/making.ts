import { Kit } from '../../kit/building/Kit'
import type { Made } from '../kind'
import { cliffs } from './cliffs'
import type { Fine } from './carving'
import { front } from './front'
import { life } from './life'
import { groundAt, sunAt } from './mass'
import { TURN } from './measures'
import { clamp } from '../../kit/noise'
import { plaza } from './plaza'
import { darken, Sheets } from './sheets'

/** The Treasury at Petra, as somebody sees it who comes out of the gorge before it on a morning in April. */
export const made: Made = {
  turn: TURN,
  clears: [{ at: [0, 20], within: 175 }, { at: [-30, 250], within: 90 }, { at: [-80, 380], within: 90 }],
  finer: { step: 3, reach: 72 },
  ground: (u, v, given) => groundAt(u, v, given),
  look: { land: { base: ['#a57666', 0.9], road: '#b08a78', pavement: '#b08a78', kinds: {} }, trees: [{ kind: 'acacia', share: 0.5 }, { kind: 'olive', share: 0.5 }] },
  near: { x: -120, z: -120, span: 240 },
  build(work) {
    const { to, detail, random, at } = work
    const sheets = new Sheets()
    const k = new Kit(random)
    k.fine = detail.mouldings
    const fine: Fine = !detail.shadows ? 0 : !detail.mouldings ? 1 : detail.corners ? 3 : 2
    const ledges = cliffs(sheets, detail, at)
    front(k, sheets, fine)
    plaza(work, k, sheets, fine, ledges)
    life(sheets, fine)
    // where no shadows are drawn, they are laid on the stone itself
    const light = detail.shadows ? undefined : ([u, y, v]: readonly [number, number, number]) => 0.45 + 0.55 * clamp(sunAt(u, y, v))
    sheets.setDown(to, light)
    for (const { group, finish, shape } of k.raise()) {
      const { position, normal, color } = shape.attributes
      if (light) darken(position.array, normal.array, color.array, light)
      to.add(shape, { name: group, frame: 'building', finish, casts: true, receives: true })
    }
  },
  paint(pen) {
    pen.fillStyle = '#a57666'
    pen.fillRect(-170, -170, 340, 340)
  },
}
