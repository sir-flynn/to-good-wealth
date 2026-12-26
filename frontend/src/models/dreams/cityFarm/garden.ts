import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import { rosette } from '../../kit/plants/garden'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { Vector3 } from 'three'
import { clayCloth, CLOTHS, leafDark, leafLight, ochreCloth, plumCloth, sageCloth, soil, steel } from '../../kit/finishes'
import { looseFoliage } from '../../kit/plants/loose'
import { ball, drum, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

export type Crop = 'tomatoes' | 'kale' | 'beetroot' | 'beans'

/** A bed walled with old railway sleepers, `long` along z. */
export function raisedBed(s: Sculptor, detail: Detail, random: Random, [x, y, z]: Point, wide: number, long: number, crop: Crop): void {
  const high = detail === 'high'
  const [w, l] = [wide / 2, long / 2]
  for (const [x0, x1, z0, z1] of [[-w, w, -l, -l + 0.022], [-w, w, l - 0.022, l], [-w, -w + 0.022, -l, l], [w - 0.022, w, -l, l]]) {
    box(s, [x + x0, x + x1], [y, y + 0.062], [z + z0, z + z1], P.timberDark, { bevel: high ? 0.004 : 0 })
  }
  box(s, [x - w + 0.01, x + w - 0.01], [y, y + 0.054], [z - l + 0.01, z + l - 0.01], soil)
  const top = y + 0.054
  const fruit = high ? (crop === 'tomatoes' ? 6 : 2) : crop === 'tomatoes' ? 2 : 0
  const rows = Math.max(3, Math.round(long / (crop === 'tomatoes' || crop === 'beans' ? (high ? 0.105 : 0.16) : 0.075)))
  for (let row = 0; row < rows; row++) {
    const pz = z - l + 0.055 + (row * (long - 0.11)) / (rows - 1)
    for (const side of [-1, 1]) {
      const px = x + side * w * 0.45
      if (crop === 'kale') rosette(s, new Vector3(px, top, pz), 0.072, high ? 14 : 6, row % 2 ? sageCloth : leafLight, 0.25)
      else if (crop === 'beetroot') {
        rosette(s, new Vector3(px, top + 0.004, pz), 0.062, high ? 11 : 5, row % 2 ? leafDark : plumCloth, 0.7)
        if (high) ball(s, [px, top + 0.002, pz], 0.014, 0, clayCloth)
      } else {
        // canes lean together over the row, with the plants tied to them
        const peak: Point = [x + side * 0.008, top + 0.21, pz]
        rod(s, [px + side * 0.012, top, pz], peak, 0.003, P.timberDeck, 3)
        looseFoliage(s, [px, top + 0.07, pz], [0.03, 0.068, 0.032], high ? 14 : 6, random)
        for (let i = 0; i < fruit; i++) {
          const a = i * 2.4 + row
          const at: Point = [px + Math.cos(a) * 0.031, top + 0.035 + i * (high ? 0.016 : 0.05), pz + Math.sin(a) * 0.033]
          ball(s, at, crop === 'tomatoes' ? 0.0105 : [0.004, 0.017, 0.004], 0, crop === 'tomatoes' ? (i % 3 ? clayCloth : ochreCloth) : leafLight)
        }
      }
    }
  }
  if (crop === 'tomatoes' || crop === 'beans') rod(s, [x, top + 0.205, z - l + 0.03], [x, top + 0.205, z + l - 0.03], 0.003, P.timberDeck, 3)
}

/** A polytunnel, clear enough to see the seedlings inside. Runs along z. */
export function polytunnel(solid: Sculptor, glass: Sculptor, detail: Detail, [x, y, z]: Point, radius: number, long: number): void {
  const high = detail === 'high'
  const arc = high ? 10 : 5
  const at = (i: number, pz: number): Point => {
    const a = (i / arc) * Math.PI
    return [x + Math.cos(a) * radius, y + Math.sin(a) * radius * 1.05, pz]
  }
  const hoops = high ? 7 : 3
  for (let h = 0; h <= hoops; h++) {
    const pz = z - long / 2 + (h * long) / hoops
    for (let i = 0; i < arc; i++) rod(solid, at(i, pz), at(i + 1, pz), 0.005, steel, high ? 4 : 3)
  }
  for (let i = 0; i < arc; i++) {
    const middle = ((i + 0.5) / arc) * Math.PI
    const out = new Vector3(Math.cos(middle), Math.sin(middle), 0)
    const [a, b, c, d] = [at(i, z - long / 2), at(i, z + long / 2), at(i + 1, z + long / 2), at(i + 1, z - long / 2)].map((p) => glass.vertex(new Vector3(...p), out, P.plaster))
    glass.quad(d, c, b, a)
  }
  rod(solid, [x, y + radius * 1.05, z - long / 2], [x, y + radius * 1.05, z + long / 2], 0.005, steel, 4)
  box(solid, [x - radius, x + radius], [y, y + 0.006], [z - long / 2, z + long / 2], P.sandstone)
  for (const side of [-1, 1]) {
    box(solid, [x + side * radius * 0.55 - 0.07, x + side * radius * 0.55 + 0.07], [y + 0.07, y + 0.08], [z - long / 2 + 0.04, z + long / 2 - 0.04], P.timberDeck)
    const pots = high ? 8 : 3
    for (let i = 0; i < pots; i++) {
      const pz = z - long / 2 + 0.07 + (i * (long - 0.14)) / (pots - 1)
      drum(solid, [x + side * radius * 0.55, y + 0.08, pz], 0.014, 0.019, 0.022, 6, clayCloth)
      rosette(solid, new Vector3(x + side * radius * 0.55, y + 0.1, pz), 0.036, high ? 8 : 5, i % 2 ? leafLight : sageCloth, 0.4)
    }
  }
  for (const pz of [z - long * 0.25, z + long * 0.25]) ball(solid, [x, y + radius * 0.92, pz], 0.014, high ? 1 : 0, P.bulb)
}

export function wheelbarrow(s: Sculptor): void {
  box(s, [-0.035, 0.035], [0.045, 0.075], [-0.045, 0.045], CLOTHS[4], { bevel: 0.006 })
  ball(s, [0, 0.075, 0], [0.03, 0.022, 0.038], 1, soil)
  drum(s, [-0.006, 0.005, 0.068], 0.001, 0.001, 0.03, 3, P.bronze)
  ball(s, [0, 0.02, 0.066], [0.006, 0.02, 0.02], 1, P.bronze)
  for (const x of [-0.026, 0.026]) {
    rod(s, [x * 0.3, 0.022, 0.066], [x * 1.3, 0.066, -0.115], 0.004, P.timberDark, 4)
    rod(s, [x, 0.046, -0.03], [x, 0, -0.04], 0.004, P.timberDark, 4)
  }
}
