import type { WebGLRenderer } from 'three'
import { dotsOf } from '../../settings/fewerDots'
import { EARTH } from '../globe/enamel'
import { breathe as nextPicture } from '../maps/breathe'
import type { MapStore } from '../maps/store'
import { filesFor } from '../maps/catalogue'
import { type DetailName, DETAILS } from '../places/detail'
import { createPlace } from '../places/place'
import { FINENESS } from './fineness'
import { Looker } from './hand'
import type { BoardSide } from './journey'
import { createOuting, type Outing } from './outing'
import { plotPath, shown, sightOf } from './path'

/** Points of the way that between them use everything the card has to have at hand. The end comes first, as it asks for most. */
const REHEARSED = [1, 0.9, 0.8, 0.76, 0.7, 0.55, 0.4, 0.34, 0.3, 0.27]

export interface Wanted {
  board: Pick<BoardSide, 'camera' | 'centre' | 'radius' | 'globe' | 'look'>
  detail: DetailName
  /** Which level it has its dots from, if that is another: a card with no time for everything in a place may still draw it sharply. */
  dots?: DetailName
  signal: AbortSignal
  breathe?: () => Promise<void>
}

/** Fetches the maps of a place, builds it, and draws a few pictures of the way unseen, so that nothing has to be waited for in the middle of a journey. */
export async function prepareOuting(gl: WebGLRenderer, maps: MapStore, id: string, { board, detail, dots = detail, signal, breathe = nextPicture }: Wanted): Promise<Outing> {
  await maps.prepare(id, signal, true)
  const found = maps.place(id)
  if (!found?.site) throw new Error(`There is no site "${id}"`)
  const { entries, maps: loaded, site: survey } = found
  const { lat, lng, turn, look, width: wide } = filesFor(id, maps.detail)!.site
  const spot = { lat, lng, turn, height: survey.datum }
  const place = await createPlace(gl, { id, site: survey, entries, maps: loaded, spot: { lat, lng, turn }, look: { look, width: wide }, detail: DETAILS[detail], signal, breathe })
  let outing: Outing | null = null
  try {
    outing = createOuting(gl, { spot, entries, maps: loaded, place, covers: board.globe.covers, metresInUnit: EARTH / board.radius, fineness: FINENESS[dots], dots: dotsOf(`${id} ${detail}`, [1]) })
    const { width, height } = gl.domElement
    outing.setSize(width, height)
    await outing.prepare()
    await rehearse(gl, outing, { board, signal, breathe })
    return outing
  } catch (error) {
    if (outing) outing.dispose()
    else place.dispose()
    throw error
  }
}

/** Draws a few pictures of the way where nobody sees them, so that the card has everything at hand. A place that has been left for a while needs it again. */
export async function rehearse(gl: WebGLRenderer, outing: Outing, { board, signal, breathe = nextPicture }: Omit<Wanted, 'detail' | 'dots'>) {
  const { place } = outing
  const { width, height } = gl.domElement
  const seat = sightOf(board.camera)
  const aspect = width / height
  const looker = new Looker(place.viewOf('door', aspect), place.hand, place.groundAt)
  looker.aspect = aspect
  const site = shown(board.camera.position, board.centre)
  const path = plotPath({ centre: board.centre, radius: board.radius, site }, seat, looker.sight(), looker.aspect, looker.clearAt)
  for (const share of REHEARSED) {
    await breathe()
    signal.throwIfAborted()
    const before = gl.getRenderTarget()
    outing.draw({ look: path.at(share), seconds: 0, clock: 0, moving: true, board: board.look(), drawBoard() {} }, true)
    gl.setRenderTarget(before)
  }
}
