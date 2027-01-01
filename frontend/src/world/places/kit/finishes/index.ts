import { Color, type Material, MathUtils, MeshStandardMaterial, Texture } from 'three'
import type { Light } from '../../light/moods'
import { createEarth, type Nearest, type Painted } from './earth'
import { facade, type FacadeStyle, styled } from './facade'
import * as growing from './growing'
import * as masonry from './masonry'
import * as more from './more'
import type { Reflection } from '../../light/mirror'
import type { Shared } from './patch'
import { enrich, type Rich } from './rich'
import * as things from './things'
import { windowGlass } from './window'

/** The share of windows that are lit at dusk, in the building itself, in the houses round about, and in those whose windows are painted. */
const LIT_SHARE = { window: 0.62, neighbourWindow: 0.45, facade: 0.3 }

/** Corners are found without these, so none is shown on them. */
const NO_CORNERS = /^(leaves|water|pond|lagoon|railing|curtain|turned)/

/** Floodlight is for walls. On these, which fill most of a picture, working it out costs a tenth of its time and shows nothing. */
const NO_WASHES = /^(earth|leaves|water|pond|lagoon)/

/** On these of the kit's the sun is let down where there are no shadows. A place that lights leaves of its own sees to that itself. */
const GROWS = /^(earth|leaves|hedge)$/
/** These are meant to glitter. */
const GLITTERS = /^(water|pond|lagoon|window|neighbourWindow)/
/** How much of a sun that stands so high is left: what trees and houses let through of a low one, and nearly all at noon. A crown has more of it than the ground. */
const sunLeftAt = ([x, y, z]: Light['from'], least: number) => MathUtils.lerp(least, 0.9, MathUtils.smoothstep(y / Math.hypot(x, y, z), 0.05, 0.7))

/** What a finish of a place's own is given. */
export interface Given {
  uLit: { value: number }
  uTime: { value: number }
  uSky: { value: Color }
  /** For what it makes and holds besides its pictures, such as something it draws into: it goes with the place, and says how much of the card it takes. */
  keep: <T extends { dispose(): void; bytes?: number }>(thing: T) => T
}

/** What one place has besides: how its town and its water look, what makes its walls richer, and finishes of its own. */
export interface Own {
  town?: FacadeStyle
  water?: things.WaterLook
  mirror?: Reflection | null
  rich?: Omit<Rich, 'uLit' | 'sunLeft' | 'glares'>
  /** It is drawn without shadows. */
  open?: boolean
  finishes?: Record<string, (shared: Given) => Material>
}

/** The pictures a material holds, in its own fields or for what it adds to its shader. The place's own are nobody else's to free. */
const picturesOf = (material: Material) => [...Object.values(material), ...Object.values((material as Material & { uniforms?: Shared }).uniforms ?? {}).map(({ value }) => value), ...Object.values((material.userData.uniforms as Shared | undefined) ?? {}).map(({ value }) => value)].filter((value): value is Texture => value instanceof Texture)

/** Every finish a place is made of, by the name its parts give. Each is made when it is first asked for. */
export function createFinishes(leaves: Texture, maps: Nearest, painted: Painted, { town, water, mirror, rich, open = false, finishes = {} }: Own = {}) {
  const uLit = { value: 0 }
  const uSky = { value: new Color() }
  const uTime = { value: 0 }
  const [uSunLeft, uSunOnLeaves] = [{ value: 1 }, { value: 1 }]
  const [uHigh, uLow] = [{ value: new Color() }, { value: new Color() }]
  const kept: { dispose(): void; bytes?: number }[] = []
  const keep = <T extends { dispose(): void; bytes?: number }>(thing: T): T => {
    kept.push(thing)
    return thing
  }
  const earth = createEarth(maps, painted, uLit)
  const makers: Record<string, () => Material> = {
    ...masonry, ...more, ...things, leaves: () => growing.leaves(leaves), hedge: growing.hedge, trunk: growing.trunk, earth: () => earth.material,
    window: () => windowGlass('window', { uLit, uSky, uShare: { value: LIT_SHARE.window } }),
    neighbourWindow: () => windowGlass('neighbourWindow', { uLit, uSky, uShare: { value: LIT_SHARE.neighbourWindow } }),
    facade: () => facade({ uLit, uSky, ...styled(town), uShare: { value: LIT_SHARE.facade } }),
    water: () => things.water(uTime, water, mirror), pond: () => things.pond({ uTime, uHigh, uLow }, {}, mirror), fittings: () => things.fittings(uLit), lagoon: () => things.lagoon(uTime), flag: () => things.flag(uTime), lampGlow: () => things.lampGlow(uLit), lampLight: () => things.lampLight(uLit), jet: () => things.jet(uTime, uLit), foam: () => things.foam(uTime, uLit),
    ...Object.fromEntries(Object.entries(finishes).map(([name, make]) => [name, () => make({ uLit, uTime, uSky, keep })])),
  }
  const richer = (material: Material) => (rich && material instanceof MeshStandardMaterial ? enrich(material, { uLit, ...rich, ...(NO_CORNERS.test(material.name) && { corners: null }), ...(NO_WASHES.test(material.name) && { washes: [] }), ...(open && GROWS.test(material.name) && { sunLeft: material.name === 'leaves' ? uSunOnLeaves : uSunLeft }), glares: !open || GLITTERS.test(material.name) }) : material)
  const made = new Map<string, Material>([['earth', richer(earth.material)]])
  return {
    of(name: string): Material {
      const found = made.get(name) ?? (Object.hasOwn(makers, name) ? richer(makers[name]()) : undefined)
      if (!found) throw new Error(`There is no finish called "${name}"`)
      made.set(name, found)
      return found
    },
    light({ lit, window, relief, mid, low, from }: Light) {
      uSunLeft.value = sunLeftAt(from, 0.3)
      uSunOnLeaves.value = sunLeftAt(from, 0.62)
      uLit.value = lit
      uSky.value.set(window)
      uHigh.value.set(mid)
      uLow.value.set(low).lerp(uHigh.value, 0.45)
      earth.sun.value.set(...relief)
      const glass = made.get('lampGlass') as MeshStandardMaterial | undefined
      if (glass) glass.emissiveIntensity = lit * 2.6
      const pool = made.get('pool') as MeshStandardMaterial | undefined
      if (pool) pool.emissiveIntensity = lit * 0.5
    },
    time(seconds: number) { uTime.value = seconds },
    /** What they draw into, on the graphics card. */
    get bytes() { return kept.reduce((sum, { bytes = 0 }) => sum + bytes, 0) },
    dispose() {
      for (const name of Object.keys(finishes)) if (made.has(name)) for (const picture of picturesOf(made.get(name)!)) picture.dispose()
      for (const thing of [...made.values(), ...kept]) thing.dispose()
    },
  }
}
export type Finishes = ReturnType<typeof createFinishes>
