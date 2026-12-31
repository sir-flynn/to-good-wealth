// The board's stone, timber and bronze. The game makes these inside a React hook; this is the same recipe from the same parts.
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { wetten } from '@game/environment/rainwater/wetten'
import { bronzeFor } from '@game/scene/board/bronze'
import { drawIconAtlases } from '@game/scene/board/icons'
import { softenShine } from '@game/scene/board/softShine'
import { wetDecking, wetPlinth, wetStone } from '@game/scene/board/wetGround'
import { textureSet } from '@game/scene/textures/sets'

const BUMP = { marble: 1, limestone: 0.6, deck: 2 }
const LAMPS = 1

const atlas = (canvas) => {
  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 16
  return texture
}

async function make() {
  const textures = await textureSet('fine')
  const drawn = drawIconAtlases(512)
  const cover = atlas(drawn.cover)
  const stone = atlas(drawn.stone)
  stone.colorSpace = SRGBColorSpace
  const laid = (kind, color, roughness, vertexColors = true) =>
    softenShine(new MeshStandardMaterial({ color, roughness, ...textures[kind], bumpScale: BUMP[kind], vertexColors }))
  const inlay = (color, emissive, glow, roughness) => softenShine(new MeshStandardMaterial({
    color, emissive, emissiveIntensity: glow, roughness, map: stone, emissiveMap: stone, alphaMap: cover, transparent: true,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }))
  const paving = {
    polished: laid('marble', '#e2d0dd', 0.36), light: laid('limestone', '#c4adc4', 0.7), honed: laid('limestone', '#8d7294', 0.88),
    dark: laid('limestone', '#59456a', 0.8), base: laid('limestone', '#55425f', 0.78), deck: laid('deck', '#a57d86', 0.62),
  }
  const plinth = laid('limestone', '#7d6887', 0.55, false)
  for (const [finish, material] of Object.entries(paving)) wetten(material, finish === 'deck' ? wetDecking : wetStone)
  wetten(plinth, wetPlinth)
  return {
    textures, paving, plinth, bronze: bronzeFor('fine'),
    paleInlay: inlay('#e4d5df', '#f3e7ee', 0.2 * (0.3 + 1.3 * LAMPS), 0.5),
    darkInlay: inlay('#24132f', '#000000', 0, 0.9),
    litInlay: inlay('#ffb469', '#ffb469', 1.5, 0.5),
  }
}

let made
/** One set for the life of the page. */
export const stoneSet = () => (made ??= make())
