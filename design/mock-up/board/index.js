// The ocean board of the mock-up. Version A: six dreams at the ends of long causeways. Version B: the board and the house alone.
import { AgXToneMapping, Group, PCFShadowMap } from 'three'
import { Sculptor } from '@game/models/sculpt/Sculptor'
import { tileOf } from '@game/scene/layout'
import { finishFittings, lightPools, Yard } from './causeway'
import { buildDreams, stepsAlong } from './dreams'
import { buildHouseAndYacht, pierToHouse, stepsFromPath } from './house'
import { breathe } from './model'
import { addSky } from './sky'
import { stoneSet } from './stone'
import { buildBoard } from './terrace'

export { createFinish } from './finish'
export { DREAMS } from './plan'
export { dreamView, place, VIEWS } from './views'

/** The renderer settings the game's materials were made for. */
export function prepareRenderer(renderer) {
  renderer.toneMapping = AgXToneMapping
  renderer.toneMappingExposure = 1.8
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
}

/** The middle of a space's paving in the world, for a beacon, a camera or a marker: [x, y, z]. */
export const spaceAt = (ring, position) => tileOf(ring, position).position

let current = null

/** Moves the water, sky, globe and yacht on. `time` in seconds. Does nothing before the first build. */
export function update(time) { current?.update(time) }

/**
 * Builds version 'A' or 'B' into the scene, replacing whichever was there. Returns at once; `ready` resolves when everything
 * is in place, and `lit` when the sky lights it, which needs a frame to have been drawn.
 * Options: `globe` the piece in the middle, `detail` 'high' or 'low' for the dreams, `mirror` false for water that reflects only the sky, `shadow` map size (0 for none).
 */
export function build(scene, version = 'A', options = {}) {
  current?.dispose()
  const root = new Group()
  root.name = `ocean board ${version}`
  scene.add(root)
  const sky = addSky(scene, options)
  const parts = { board: null, home: null }
  let gone = false

  async function raise() {
    const stone = await stoneSet()
    if (gone) return
    const board = buildBoard(stone, options.globe)
    await breathe()
    const home = buildHouseAndYacht()
    await breathe()
    const yard = new Yard()
    const fittings = new Sculptor()
    const pools = []
    const lines = {}
    let dreams = null
    if (version === 'A') {
      dreams = await buildDreams(yard, fittings, pools, options.detail)
      Object.assign(lines, dreams.lines)
      stepsFromPath(yard, fittings, lines[12], stepsAlong(lines[12]))
    } else lines.house = pierToHouse(yard, fittings, pools)
    if (gone) return
    const paths = yard.build(stone)
    paths.name = 'causeways'
    root.add(board.group, home.house, home.yacht, paths, finishFittings(fittings), lightPools(pools))
    if (dreams) root.add(dreams.group)
    Object.assign(parts, { board, home })
    Object.assign(handle, { lines, pieces: board.pieces })
    sky.shadowDirty()
  }

  const handle = {
    version, root, sky, lit: sky.lit, ready: null, lines: null, pieces: null,
    shadowDirty: sky.shadowDirty,
    /** Without `reflect` the water keeps its last reflection, which halves the drawing. */
    update(time, reflect) {
      sky.update(time, reflect)
      parts.board?.update(time)
      parts.home?.ride(time)
    },
    dispose() {
      gone = true
      scene.remove(root)
      root.traverse(part => part.geometry?.dispose())
      sky.dispose()
      if (current === handle) current = null
    },
  }
  handle.ready = raise()
  current = handle
  return handle
}
