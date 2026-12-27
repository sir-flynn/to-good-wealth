import { seeded } from '../../../src/scene/board/noise'
import { type Colour, fill, mix, shade } from './canvas'
import { gradientNoise, layeredNoise, ramp, ridge } from './noise'

const CHALK: Colour = [0.95, 0.925, 0.945]
const SMOKE: Colour = [0.63, 0.55, 0.65]
const OCHRE: Colour = [0.78, 0.62, 0.54]

/** Polished marble: milky, with a few bold veins trailing smoke, and hairlines branching off them. `relief` is the size of its shine. */
export function marble(size: number, relief: number) {
  const random = seeded(41)
  const cloud = layeredNoise(3, 3, 4, random)
  const bendX = layeredNoise(2, 2, 5, random)
  const bendY = layeredNoise(2, 2, 5, random)
  const bold = gradientNoise(4, 5, random)
  const thin = gradientNoise(8, 10, random)
  const hair = gradientNoise(17, 19, random)
  const strength = gradientNoise(5, 5, random)
  const rust = gradientNoise(3, 3, random)
  const crystal = layeredNoise(180, 180, 2, random)

  const at = (x: number, y: number) => {
    const u = x + bendX(x, y) * 0.12
    const v = y + bendY(x, y) * 0.12
    const vein = bold(u, v)
    const weight = 0.35 + 0.65 * ramp(-0.35, 0.4, strength(x, y))
    return {
      smoke: ridge(vein, 0.34) ** 2 * weight,
      bold: ridge(vein, 0.03 + 0.06 * weight) ** 0.8 * weight,
      fine: Math.max(ridge(thin(u, v), 0.045) * weight * 0.7, ridge(hair(u, v), 0.05) * ramp(0.05, 0.5, strength(y, x)) * 0.45),
    }
  }
  return {
    'marble-finest': fill(size, (x, y) => {
      const { smoke, bold: line, fine } = at(x, y)
      const milk = shade(CHALK, 0.97 + cloud(x, y) * 0.07 + crystal(x, y) * 0.018)
      const veined = mix(mix(milk, SMOKE, smoke * 0.34 + fine * 0.62), shade(SMOKE, 0.8), line * 0.6)
      return mix(veined, OCHRE, Math.max(line * 0.5, smoke * 0.25) * ramp(0.05, 0.5, rust(x, y)))
    }),
    'marble-finest-rough': fill(relief, (x, y) => {
      const { bold: line, fine } = at(x, y)
      return 0.52 + cloud(x, y) * 0.12 + Math.max(line, fine) * 0.3
    }),
  }
}

const PALE: Colour = [0.97, 0.915, 0.955]
const BED: Colour = [0.62, 0.51, 0.6]
const IRON: Colour = [0.83, 0.69, 0.67]
const HOLLOW: Colour = [0.36, 0.27, 0.35]

/** Honed limestone: soft clouds and fine grain, a hint of the beds it was laid down in, and a few small hollows. `relief` is the size of their shine. */
export function limestone(size: number, relief: number) {
  const random = seeded(29)
  const swayX = layeredNoise(3, 3, 3, random)
  const swayY = layeredNoise(3, 3, 3, random)
  const cloud = layeredNoise(5, 6, 5, random)
  const mottle = layeredNoise(26, 30, 3, random)
  const beds = layeredNoise(2, 6, 2, random)
  const iron = layeredNoise(4, 6, 3, random)
  const hollows = layeredNoise(120, 170, 2, random)
  const pinholes = gradientNoise(370, 420, random)
  const where = layeredNoise(9, 13, 2, random)
  const shell = gradientNoise(150, 160, random)
  const grain = layeredNoise(260, 280, 2, random)

  const at = (x: number, y: number) => {
    const u = x + swayX(x, y) * 0.05
    const v = y + swayY(x, y) * 0.05
    const crowd = ramp(-0.05, 0.55, where(u, v))
    const hollow = ramp(0.66, 0.84, hollows(u, v) + crowd * 0.3 - 0.04)
    const pinhole = ramp(0.68, 0.9, pinholes(u, v) + crowd * 0.18) * 0.6
    return { u, v, pit: Math.max(hollow, pinhole), soft: cloud(u, v) * 0.62 + mottle(u, v) * 0.3 }
  }
  return {
    'limestone-finest': fill(size, (x, y) => {
      const { u, v, pit, soft } = at(x, y)
      const bed = ramp(-0.6, 0.75, soft + beds(u, v) * 0.35)
      const stone = mix(mix(PALE, BED, bed * 0.42), IRON, ramp(0.1, 0.8, iron(u, v)) * 0.16)
      const light = 0.98 + grain(x, y) * 0.07 + ramp(0.42, 0.62, shell(u, v)) * 0.06
      return mix(shade(stone, light), HOLLOW, pit * 0.55)
    }),
    'limestone-finest-bump': fill(size, (x, y) => {
      const { pit, soft } = at(x, y)
      return 0.74 + soft * 0.05 + grain(x, y) * 0.05 - pit * 0.42
    }),
    'limestone-finest-rough': fill(relief, (x, y) => {
      const { pit, soft } = at(x, y)
      return 0.74 + soft * 0.14 + pit * 0.24
    }),
  }
}
