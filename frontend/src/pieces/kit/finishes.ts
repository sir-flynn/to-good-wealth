import { type Color, type Material, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { BRASS, DUSK, OWN_GLOW, shade, SMOKED, trimFor } from './colours'
import { makeFinest } from './finest'

/** The five finishes every piece is made from. Order matters: it is the material index in the merged geometry. */
export const FINISHES = ['paint', 'dusk', 'plaster', 'metal', 'glass'] as const
export type Finish = (typeof FINISHES)[number]
export type Detail = 'low' | 'high' | 'finest'

function makeSatin(colour: string, detail: Detail): Record<Finish, Material> {
  const gloss = detail === 'high'
    ? (color: Color, roughness: number, clearcoat: number) => new MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.25 })
    : (color: Color, roughness: number) => new MeshStandardMaterial({ color, roughness })
  // Kept satin: a glossier coat turns pale colours white under the midday sun.
  const paint = gloss(shade(colour), 0.55, 0.3)
  paint.emissive.copy(paint.color)
  paint.emissiveIntensity = OWN_GLOW
  return {
    paint,
    dusk: new MeshStandardMaterial({ color: DUSK, roughness: 0.55 }),
    plaster: new MeshStandardMaterial({ color: trimFor(colour), roughness: 0.6 }),
    metal: new MeshStandardMaterial({ color: BRASS, roughness: 0.32, metalness: 0.75 }),
    glass: gloss(shade(SMOKED), 0.12, 0.8),
  }
}

export function makeFinishes(colour: string, detail: Detail): Material[] {
  const finishes = detail === 'finest' ? makeFinest(colour) : makeSatin(colour, detail)
  return FINISHES.map((finish) => finishes[finish])
}
