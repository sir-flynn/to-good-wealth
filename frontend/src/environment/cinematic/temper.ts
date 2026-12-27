import type { Look } from '../look'
import { lerp, smoothstep } from '../math'

export interface Balance { key: number; fill: number; ambient: number; exposure: number; across: number }

const BASE_EXPOSURE = 1.66
/** The light of a dusk evening, which the picture was first balanced for. */
const FAMILIAR = 2.6
/** How far the eye makes up for a change of light: 0 not at all, 1 completely. */
const ADAPTS = 0.22

/** How much the moon gives way to the lamps on a starry night. */
const MOONLIT = 0.28

/** The power of the sun at the end of dusk, and once it is well up. */
const BY_DAY = [3, 3.35] as const

const brightness = ({ r, g, b }: Look['key']) => r * 0.3 + g * 0.59 + b * 0.11

/**
 * The balance of light for the finest level: more from the sun and less from the camera's side, so everything has a lit and a
 * shaded face, except under heavy cloud, where light comes from everywhere. A high sun fills the shade as well, by way of the water
 * and the pale stone, or the front of the house would sink into the dark by day. The eye settles to bright noons and dark nights.
 */
export function temper(look: Look, balance: Balance): Balance {
  const { overcast } = look
  const day = smoothstep(...BY_DAY, look.keyPower)
  balance.key = look.keyPower * lerp(1.25, 0.8, overcast) * (1 - MOONLIT * look.stars)
  balance.fill = look.fillPower * lerp(lerp(0.42, 1, day), 0.7, overcast)
  balance.ambient = look.ambient * lerp(lerp(0.92, 1.4, day), 1.05, overcast)
  const light = look.keyPower * brightness(look.key) + 1.5 * look.ambient * brightness(look.horizon)
  balance.exposure = BASE_EXPOSURE * (FAMILIAR / light) ** ADAPTS
  balance.across = lerp(0.045, 0.16, Math.max(overcast, look.mist * 0.5))
  return balance
}
