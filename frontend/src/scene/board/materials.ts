import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { wetten } from '../../environment/rainwater/wetten'
import type { Preset } from '../../settings/quality'
import { type TextureSet, useTextures } from '../textures/sets'
import type { Finish } from './finishes'
import { drawIconAtlases } from './icons'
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

function createMaterials(detail: Preset['detail'], { marble, limestone, deck }: TextureSet): BoardMaterials {
  const drawn = drawIconAtlases(detail === 'high' ? 512 : 256)
  const cover = atlasTexture(drawn.cover)
  const stone = atlasTexture(drawn.stone)
  stone.colorSpace = SRGBColorSpace

  const polished = (color: string, roughness: number) => softenShine(new MeshStandardMaterial({
    color, roughness, ...marble, vertexColors: true,
  }))
  const honed = (color: string, roughness: number, vertexColors = true) => softenShine(new MeshStandardMaterial({
    color, roughness, ...limestone, bumpScale: 0.6, vertexColors,
  }))
  const inlay = (color: string, emissive: string, glow: number, roughness: number) => softenShine(new MeshStandardMaterial({
    color, emissive, emissiveIntensity: glow, roughness, map: stone, emissiveMap: stone, alphaMap: cover, transparent: true,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }))

  const paving: BoardMaterials['paving'] = {
    polished: polished('#e2d0dd', 0.36),
    light: honed('#c4adc4', 0.7),
    honed: honed('#8d7294', 0.88),
    dark: honed('#59456a', 0.8),
    base: honed('#55425f', 0.78),
    deck: softenShine(new MeshStandardMaterial({ color: '#a57d86', roughness: 0.62, ...deck, bumpScale: 2, vertexColors: true })),
  }
  const plinth = honed('#7d6887', 0.55, false)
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

const made = new Map<Preset['detail'], BoardMaterials>()

/** One set of stone, timber and inlay for the whole terrace at each level of detail, kept for the life of the page. */
export function useBoardMaterials(detail: Preset['detail']): BoardMaterials {
  const textures = useTextures(detail)
  const materials = made.get(detail) ?? createMaterials(detail, textures)
  made.set(detail, materials)
  return materials
}
