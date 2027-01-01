import { digHollows } from '../../environment/rainwater/waterUniforms'
import { HOUSE_PARTS } from '../../models/house/build'
import { modelBeforehand } from '../../models/sculpt/model'
import { useGame } from '../../net/store'
import { pieceGeometry } from '../../pieces/Piece'
import type { Preset } from '../../settings/presets'
import { boardMaterials } from '../board/materials'
import { terraceFor } from '../board/terraceFor'
import type { TextureSet } from '../textures/sets'
import { breathe } from '../../world/maps/breathe'

/**
 * Makes the large things of a level before the scene asks for them, which it does for all of them at once, with a picture after each. Each is kept by whoever makes it,
 * so a thing that is left out here is made in the end all the same, and only holds up the page a little.
 */
export async function makeBeforehand(quality: Preset, textures: TextureSet, wanted: () => boolean) {
  const { detail, surface } = quality
  const pieces = useGame.getState().state?.players.map(({ piece }) => piece) ?? []
  const works = [
    () => modelBeforehand('house', detail, HOUSE_PARTS, breathe),
    () => terraceFor(quality),
    () => boardMaterials(surface, textures),
    () => { if (surface !== 'plain') digHollows() },
    ...pieces.map((piece) => () => pieceGeometry(piece, surface === 'finest' ? 'finest' : detail)),
  ]
  for (const work of works) {
    await breathe()
    if (!wanted()) return
    await work()
  }
  await breathe() // what comes next takes as long again
}
