import { Color, type Material, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'

/** The five finishes every piece is made from. Order matters: it is the material index in the merged geometry. */
export const FINISHES = ['paint', 'dusk', 'plaster', 'metal', 'glass'] as const
export type Finish = (typeof FINISHES)[number]
export type Detail = 'low' | 'high'

const PLASTER = '#F4E9EF'
const MAUVE = '#A183A6'
/** Under the midday sun full-strength plaster burns out to white, taking the shape of the piece with it. */
const SUNLIT_PLASTER = 0.8
/** A trace of the owner's own colour in the paint, or blue moonlight turns sage, sky, lilac and lagoon into one another. */
const OWN_GLOW = 0.12

const shade = (colour: string) => new Color(colour).multiplyScalar(colour === PLASTER ? SUNLIT_PLASTER : 1)

export function makeFinishes(colour: string, detail: Detail): Material[] {
  // A plaster-coloured piece needs its trim in stone, or the two would merge.
  const trim = colour === PLASTER ? MAUVE : PLASTER
  const gloss = detail === 'high'
    ? (color: Color, roughness: number, clearcoat: number) => new MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.25 })
    : (color: Color, roughness: number) => new MeshStandardMaterial({ color, roughness })
  // Kept satin: a glossier coat turns pale colours white under the midday sun.
  const paint = gloss(shade(colour), 0.55, 0.3)
  paint.emissive.copy(paint.color)
  paint.emissiveIntensity = OWN_GLOW
  const finishes: Record<Finish, Material> = {
    paint,
    dusk: new MeshStandardMaterial({ color: '#2B1A40', roughness: 0.55 }),
    plaster: new MeshStandardMaterial({ color: shade(trim), roughness: 0.6 }),
    metal: new MeshStandardMaterial({ color: '#D9A066', roughness: 0.32, metalness: 0.75 }),
    glass: gloss(new Color('#1B1029'), 0.12, 0.8),
  }
  return FINISHES.map((finish) => finishes[finish])
}
