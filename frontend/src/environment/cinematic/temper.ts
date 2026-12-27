import type { Look } from '../look'
import { lerp } from '../math'

export interface Balance { key: number; fill: number; ambient: number; exposure: number; across: number }

const BASE_EXPOSURE = 1.52
/** The light of a dusk evening, which the picture was first balanced for. */
const FAMILIAR = 2.6
/** How far the eye makes up for a change of light: 0 not at all, 1 completely. */
const ADAPTS = 0.22

/** How much the moon gives way to the lamps on a starry night. */
const MOONLIT = 0.28

const brightness = ({ r, g, b }: Look['key']) => r * 0.3 + g * 0.59 + b * 0.11

/**
 * The balance of light for the finest level: more from the sun and less from the camera's side, so everything has a lit and a
 * shaded face, except under heavy cloud, where light comes from everywhere. The eye settles to bright noons and dark nights.
 */
export function temper(look: Look, balance: Balance): Balance {
  const { overcast } = look
  balance.key = look.keyPower * lerp(1.25, 0.8, overcast) * (1 - MOONLIT * look.stars)
  balance.fill = look.fillPower * lerp(0.42, 0.7, overcast)
  balance.ambient = look.ambient * lerp(0.92, 1.05, overcast)
  const light = look.keyPower * brightness(look.key) + 1.5 * look.ambient * brightness(look.horizon)
  balance.exposure = BASE_EXPOSURE * (FAMILIAR / light) ** ADAPTS
  balance.across = lerp(0.045, 0.16, Math.max(overcast, look.mist * 0.5))
  return balance
}
