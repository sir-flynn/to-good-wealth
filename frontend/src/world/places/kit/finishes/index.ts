import { Color, type Material, type MeshStandardMaterial, type Texture } from 'three'
import type { Light } from '../../light/moods'
import { createEarth, type Nearest, type Painted } from './earth'
import { facade } from './facade'
import * as growing from './growing'
import * as masonry from './masonry'
import * as things from './things'
import { windowGlass } from './window'

/** The share of windows that are lit at dusk, in the building itself, in the houses round about, and in those whose windows are painted. */
const LIT_SHARE = { window: 0.62, neighbourWindow: 0.45, facade: 0.3 }

/** Every finish a place is made of, by the name its parts give. Each is made when it is first asked for. */
export function createFinishes(leaves: Texture, maps: Nearest, painted: Painted) {
  const uLit = { value: 0 }
  const uSky = { value: new Color() }
  const uTime = { value: 0 }
  const earth = createEarth(maps, painted)
  const makers: Record<string, () => Material> = {
    ...masonry, ...things, leaves: () => growing.leaves(leaves), hedge: growing.hedge, trunk: growing.trunk, earth: () => earth.material,
    window: () => windowGlass('window', { uLit, uSky, uShare: { value: LIT_SHARE.window } }),
    neighbourWindow: () => windowGlass('neighbourWindow', { uLit, uSky, uShare: { value: LIT_SHARE.neighbourWindow } }),
    facade: () => facade({ uLit, uSky, uShare: { value: LIT_SHARE.facade } }),
    water: () => things.water(uTime), lagoon: () => things.lagoon(uTime), flag: () => things.flag(uTime), lampGlow: () => things.lampGlow(uLit), lampLight: () => things.lampLight(uLit),
  }
  const made = new Map<string, Material>([['earth', earth.material]])
  return {
    of(name: string): Material {
      const found = made.get(name) ?? makers[name]?.()
      if (!found) throw new Error(`There is no finish called "${name}"`)
      made.set(name, found)
      return found
    },
    light({ lit, window, relief }: Light) {
      uLit.value = lit
      uSky.value.set(window)
      earth.sun.value.set(...relief)
      const glass = made.get('lampGlass') as MeshStandardMaterial | undefined
      if (glass) glass.emissiveIntensity = lit * 2.6
      const pool = made.get('pool') as MeshStandardMaterial | undefined
      if (pool) pool.emissiveIntensity = lit * 0.5
    },
    time(seconds: number) { uTime.value = seconds },
    dispose() { for (const material of made.values()) material.dispose() },
  }
}
export type Finishes = ReturnType<typeof createFinishes>
