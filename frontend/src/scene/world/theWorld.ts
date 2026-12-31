import type { WebGLRenderer } from 'three'
import type { World } from '../../world'
import type { Detail } from '../../world/maps/pack'

let open: { gl: WebGLRenderer; world: Promise<World> } | null = null

/**
 * The one world of this page, whose code is fetched the first time. The detail of its maps is settled then as well: another would be a
 * second download, for a machine that has only just shown how much it can do. If the code cannot be had, the next to ask tries again.
 */
export function theWorld(gl: WebGLRenderer, detail: Detail): Promise<World> {
  if (open?.gl === gl) return open.world
  closeWorld()
  const world = import('../../world').then(({ createWorld }) => createWorld(gl, detail))
  const mine = { gl, world }
  open = mine
  world.catch(() => { if (open === mine) open = null })
  return world
}

/** Frees every map but that of the whole world, which the globe is painted from. Fetches nothing if there is no world yet. */
export function freeMaps() {
  void open?.world.then(world => world.maps.trim(0), () => {})
}

/** Lets go of every map. Whatever draws from them has to have gone first. */
export function closeWorld() {
  void open?.world.then(world => world.dispose(), () => {})
  open = null
}
