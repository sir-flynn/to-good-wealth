import { CanvasTexture, Color, MeshStandardMaterial, SRGBColorSpace, type Vector3Tuple } from 'three'
import { wetten } from '../../environment/rainwater/wetten'
import type { Preset } from '../../settings/quality'
import { type Pictures, type TextureSet, useTextures } from '../textures/sets'
import { type CloseUp, closeUp } from './closeUp'
import type { Finish } from './finishes'
import { drawIconAtlases } from './icons'
import { inlaid } from './inlaid'
import { softenShine } from './softShine'
import { wetDecking, wetPlinth, wetStone } from './wetGround'

export interface BoardMaterials {
  paving: Record<Finish, MeshStandardMaterial>
  /** The same stone without the tone the paving blocks carry in their vertices. */
  plinth: MeshStandardMaterial
  paleInlay: MeshStandardMaterial
  darkInlay: MeshStandardMaterial
  litInlay: MeshStandardMaterial
  /** Lets the pale icons take up some of the lamplight, from 0 by day to 1 at night, so they always read. */
  light: (lamps: number) => void
}

const PALE_INLAY_GLOW = 0.2

const atlasTexture = (canvas: HTMLCanvasElement) => {
  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 16
  return texture
}

const ICON_PIXELS = { plain: 256, fine: 512, finest: 768 }
/** How three's own relief is scaled, how the finest surfaces are laid, and what evens out the colour of their richer pictures. */
const LAID = {
  marble: { bumpScale: 1, near: { depth: 0, repeat: 4.3, tint: 0.15 }, evened: [1, 1, 1] },
  limestone: { bumpScale: 0.6, near: { depth: 0.011, repeat: 5.3, tint: 0.3, relief: 0.06 }, evened: [0.95, 1.02, 1] },
  deck: { bumpScale: 2, near: { depth: 0.022 }, evened: [1.08, 1.22, 1.18] },
} satisfies Record<string, { bumpScale: number; near: CloseUp; evened: Vector3Tuple }>

function createMaterials(surface: Preset['surface'], textures: TextureSet): BoardMaterials {
  const drawn = drawIconAtlases(ICON_PIXELS[surface])
  const cover = atlasTexture(drawn.cover)
  const stone = atlasTexture(drawn.stone)
  stone.colorSpace = SRGBColorSpace

  const laid = (kind: keyof typeof LAID, color: string, roughness: number, vertexColors = true) => {
    const pictures: Pictures = textures[kind]
    const material = new MeshStandardMaterial({ color, roughness, ...pictures, bumpScale: LAID[kind].bumpScale, vertexColors })
    if (surface !== 'finest') return softenShine(material)
    material.color.multiply(new Color(...LAID[kind].evened))
    return closeUp(material, LAID[kind].near)
  }
  const inlay = (color: string, emissive: string, glow: number, roughness: number) => {
    const material = new MeshStandardMaterial({
      color, emissive, emissiveIntensity: glow, roughness, map: stone, emissiveMap: stone, alphaMap: cover, transparent: true,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    })
    return surface === 'finest' ? inlaid(material, textures.marble.map) : softenShine(material)
  }

  const paving: BoardMaterials['paving'] = {
    polished: laid('marble', '#e2d0dd', 0.36),
    light: laid('limestone', '#c4adc4', 0.7),
    honed: laid('limestone', '#8d7294', 0.88),
    dark: laid('limestone', '#59456a', 0.8),
    base: laid('limestone', '#55425f', 0.78),
    deck: laid('deck', '#a57d86', 0.62),
  }
  const plinth = laid('limestone', '#7d6887', 0.55, false)
  Object.entries(paving).forEach(([finish, material]) => wetten(material, finish === 'deck' ? wetDecking : wetStone))
  wetten(plinth, wetPlinth)
  const paleInlay = inlay('#e4d5df', '#f3e7ee', PALE_INLAY_GLOW, 0.5)
  return {
    paving,
    plinth,
    paleInlay,
    darkInlay: inlay('#24132f', '#000000', 0, 0.9),
    litInlay: inlay('#ffb469', '#ffb469', 1.5, 0.5),
    light: lamps => { paleInlay.emissiveIntensity = PALE_INLAY_GLOW * (0.3 + 1.3 * lamps) },
  }
}

const made = new Map<Preset['surface'], BoardMaterials>()

/** One set of stone, timber and inlay for the whole terrace at each level of surface, kept for the life of the page. */
export const useBoardMaterials = (surface: Preset['surface']): BoardMaterials => boardMaterials(surface, useTextures(surface))

export function boardMaterials(surface: Preset['surface'], textures: TextureSet): BoardMaterials {
  const materials = made.get(surface) ?? createMaterials(surface, textures)
  made.set(surface, materials)
  return materials
}
