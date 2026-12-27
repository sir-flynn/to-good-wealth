import { BasicShadowMap, type WebGLRenderer } from 'three'
import type { Preset } from '../settings/quality'

type Wanted = Pick<Preset, 'shadows' | 'lighting'>

/** The finest shadows are softened by our own shader, which reads its depths from the plainest kind of map. */
export const shadowType = ({ shadows, lighting }: Wanted) => shadows && (lighting === 'cinematic' ? 'basic' : 'percentage')

/** Whether the canvas has yet gone over to the kind of shadow a level wants. */
export function shadowsMatch({ shadowMap }: Pick<WebGLRenderer, 'shadowMap'>, wanted: Wanted): boolean {
  const type = shadowType(wanted)
  return shadowMap.enabled === Boolean(type) && (!type || (shadowMap.type === BasicShadowMap) === (type === 'basic'))
}
