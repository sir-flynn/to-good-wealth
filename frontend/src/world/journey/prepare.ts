import type { WebGLRenderer } from 'three'
import { EARTH } from '../globe/enamel'
import { breathe as nextPicture } from '../maps/breathe'
import type { MapStore } from '../maps/store'
import { type DetailName, DETAILS } from '../places/detail'
import { createPlace } from '../places/place'
import { FINENESS } from './fineness'
import type { BoardSide } from './journey'
import { createOuting, type Outing } from './outing'
import { plotPath, shown, sightOf } from './path'

/** Points of the way that between them use everything the card has to have at hand. The end comes first, as it asks for most. */
const REHEARSED = [1, 0.9, 0.8, 0.76, 0.7, 0.55, 0.4, 0.34, 0.3, 0.27]

export interface Wanted {
  board: Pick<BoardSide, 'camera' | 'centre' | 'radius' | 'globe' | 'look'>
  detail: DetailName
  signal: AbortSignal
  breathe?: () => Promise<void>
}

/** Fetches the maps of a place, builds it, and draws a few pictures of the way unseen, so that nothing has to be waited for in the middle of a journey. */
export async function prepareOuting(gl: WebGLRenderer, maps: MapStore, id: string, { board, detail, signal, breathe = nextPicture }: Wanted): Promise<Outing> {
  await maps.prepare(id, signal)
  const found = maps.place(id)
  if (!found?.site) throw new Error(`There is no site "${id}"`)
  const { entries, maps: loaded, site } = found
  const { lat, lng, turn } = entries[entries.length - 1]
  const spot = { lat, lng, turn, height: site.datum }
  const place = await createPlace(gl, { id, site, entries, maps: loaded, detail: DETAILS[detail], signal, breathe })
  let outing: Outing | null = null
  try {
    outing = createOuting(gl, { spot, entries, maps: loaded, place, covers: board.globe.covers, metresInUnit: EARTH / board.radius, fineness: FINENESS[detail] })
    const { width, height } = gl.domElement
    outing.setSize(width, height)
    await outing.prepare()
    const seat = sightOf(board.camera)
    const { eye: position, at, fov } = place.door
    const door = sightOf(Object.assign(board.camera.clone(), { fov, position }))
    door.quaternion.setFromRotationMatrix(board.camera.matrix.clone().lookAt(position, at, board.camera.up))
    const site_ = shown(board.camera.position, board.centre)
    const path = plotPath({ centre: board.centre, radius: board.radius, site: site_ }, seat, { ...door, at }, width / height)
    for (const share of REHEARSED) {
      await breathe()
      signal.throwIfAborted()
      const before = gl.getRenderTarget()
      outing.draw({ look: path.at(share), seconds: 0, moving: true, board: board.look(), drawBoard() {} }, true)
      gl.setRenderTarget(before)
    }
    return outing
  } catch (error) {
    if (outing) outing.dispose()
    else place.dispose()
    throw error
  }
}
