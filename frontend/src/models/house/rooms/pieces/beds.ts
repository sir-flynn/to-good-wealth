import { Vector3 } from 'three'
import type { Finish } from '../../../sculpt/finish'
import * as F from '../finishes'
import type { Setting } from '../setting'
import { throwOver } from './seats'

/** A made bed with its head at z = 0 and its foot towards +z. */
export function bed(r: Setting, wide: number, long: number, { cover, folded, pillows }: { cover: Finish; folded: Finish; pillows: readonly Finish[] }): void {
  const w = wide / 2
  r.box([-w - 0.08, w + 0.08], [0.1, 0.22], [0, long + 0.08], F.smokedPlain, { bevel: 0.012 })
  r.box([-w + 0.1, w - 0.1], [0, 0.1], [0.1, long - 0.12], F.dark, { bevel: 0, faces: 'lrf' })
  r.box([-w, w], [0.22, 0.42], [0.01, long], F.ivory, { bevel: 0.05 })
  // the cover hangs over the sides in soft folds, and is turned down at the head
  const [head, top] = [0.56, 0.475]
  r.cloth(22, 10, (u, v) => {
    const around = (u - 0.5) * (wide + 0.5)
    const beyond = Math.max(0, Math.abs(around) - w)
    const z = head + v * (long - head + 0.05)
    const puff = 0.022 * Math.sin(u * 9 + 0.6) * Math.sin(v * 7 + 1) + 0.012 * Math.sin(u * 23 + v * 9)
    const side = Math.sign(around)
    return new Vector3(side * Math.min(Math.abs(around), w + 0.03 + beyond * 0.12 + 0.012 * Math.sin(v * 30) * Math.min(1, beyond * 8)), top + puff * (beyond ? 0.2 : 1) - beyond * 0.94, z)
  }, cover, true)
  r.cloth(22, 2, (u, v) => {
    const around = (u - 0.5) * (wide + 0.46)
    const beyond = Math.max(0, Math.abs(around) - w)
    return new Vector3(Math.sign(around) * Math.min(Math.abs(around), w + 0.05), top + 0.022 - beyond * 0.94, head - 0.03 + v * 0.26)
  }, F.linen, true)
  r.cloth(12, 4, (u, v) => new Vector3((0.5 - u) * wide * 1.02, top + 0.01 - v * 0.3, long + 0.055 + 0.01 * Math.sin(u * 26)), cover)
  const across = Math.max(1, Math.round(wide / 0.8))
  pillows.forEach((cloth, i) => {
    const row = Math.floor(i / across)
    const at = (((i % across) + 0.5) / across - 0.5) * wide * 0.96
    const small = row === 0 ? 1 : 0.72
    r.cushion([at, 0.6 - 0.02 * row, 0.16 + row * 0.17], [(wide / across) * 0.86 * small, 0.2, 0.46 * small], cloth, { pitch: 1.05 - row * 0.05, yaw: (i % 2 ? 1 : -1) * 0.04 })
  })
  throwOver(r, [0.05, top + 0.016, long - 0.66], wide * 0.98, 0.98, folded, 0.66)
}
