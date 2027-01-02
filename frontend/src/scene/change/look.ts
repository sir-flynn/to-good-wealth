import { PCFShadowMap, BasicShadowMap, type WebGLRenderer } from 'three'
import { borrowWaterGrade } from '../../environment/rainwater/waterGrade'
import type { Preset } from '../../settings/presets'
import { shadowType } from '../shadowType'

type Wanted = Pick<Preset, 'shadows' | 'lighting' | 'surface'>

/** What the renderer is to know of a level's shadows. Without any, the kind is still named, as it is part of every shader's name. */
export function shadowsFor(wanted: Pick<Wanted, 'shadows' | 'lighting'>) {
  const type = shadowType(wanted)
  return { enabled: Boolean(type), type: type === 'basic' ? BasicShadowMap : PCFShadowMap }
}

/**
 * Does something as it is done at a level, whichever one is on the canvas. A shader depends on the kind of shadow and on how much water is
 * drawn, which are one setting each for the whole page.
 */
export function inLook<T>(gl: Pick<WebGLRenderer, 'shadowMap'>, wanted: Wanted, work: () => T): T {
  const { shadowMap } = gl
  const { enabled, type } = shadowMap
  const giveBack = borrowWaterGrade(wanted.surface)
  Object.assign(shadowMap, shadowsFor(wanted))
  try {
    return work()
  } finally {
    Object.assign(shadowMap, { enabled, type })
    giveBack()
  }
}
