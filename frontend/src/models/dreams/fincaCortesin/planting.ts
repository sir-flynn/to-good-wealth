import { Vector3 } from 'three'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { palm } from '../../kit/plants/garden'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sprayFoliage } from '../../kit/plants/sprays'

/** The palms along the pool. At low detail each frond is two folded blades. */
export function gardenPalm(s: Sculptor, root: Vector3, height: number, high: boolean, random: Random): void {
  if (high) {
    palm(s, root, height, 'low', random)
    return
  }
  const crown = root.clone().add(new Vector3(0, height, 0))
  limb(s, root, crown, height * 0.02, height * 0.013, 4, P.bark)
  for (let i = 0; i < 11; i++) {
    const turn = i * 2.399
    const lift = 0.24 - (i / 11) * 0.34
    const bend = crown.clone().add(new Vector3(Math.cos(turn) * height * 0.19, height * lift * 0.7, Math.sin(turn) * height * 0.19))
    const tip = crown.clone().add(new Vector3(Math.cos(turn) * height * 0.34, height * (lift - 0.2), Math.sin(turn) * height * 0.34))
    leaf(s, crown, bend, height * 0.1, P.palmLeaf)
    leaf(s, bend.clone().lerp(crown, 0.5), tip, height * 0.14, P.palmLeaf)
  }
}

/** One of the centuries-old olives: a bole of twisted stems under a broad, silvery head. */
export function oldOlive(s: Sculptor, root: Vector3, height: number, high: boolean, random: Random): void {
  const stems = high ? 5 : 4
  for (let i = 0; i < stems; i++) {
    const turn = (i / stems) * Math.PI * 2
    const at = (reach: number, y: number, lead: number) => root.clone().add(new Vector3(Math.cos(turn + lead) * height * reach, height * y, Math.sin(turn + lead) * height * reach))
    const waist = at(0.045, 0.2, 0.5)
    const crown = at(0.23, 0.6 + random() * 0.08, 1.1)
    limb(s, at(0.08, 0, 0), waist, height * 0.055, height * 0.04, 5, P.bark)
    limb(s, waist, crown, height * 0.04, height * 0.014, 4, P.bark)
    sprayFoliage(s, crown, new Vector3(height * 0.21, height * 0.17, height * 0.21), high ? 84 : 14, 0, P.oliveLeaf, random)
  }
  sprayFoliage(s, root.clone().add(new Vector3(0, height * 0.8, 0)), new Vector3(height * 0.24, height * 0.17, height * 0.24), high ? 90 : 14, 0, P.oliveLeaf, random)
}
