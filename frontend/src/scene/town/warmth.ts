// Has the graphics card make the towns' shaders ready while nothing moves: in the lobby, or else before the first town is handed over.
import type { Camera, Mesh, Scene, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { Preset } from '../../settings/quality'
import { coming, compileFor, nextTask } from '../compile'
import { meetShaders } from '../meetShaders'
import { spareRising } from './beacon/Rising'
import { FAR, NEAR } from './draw/detail'
import { spareTowns } from './draw/spare'

/** Prepares some shaders, one to a task, so that the page is never busy for long. Settles once something can be drawn with them all. */
export async function prepareEach(gl: WebGLRenderer, target: WebGLRenderTarget | null, scene: Scene, camera: Camera, meshes: readonly Mesh[], wanted: () => boolean) {
  const met = new Set(gl.info.programs)
  const compiled: Promise<unknown>[] = []
  for (const mesh of meshes) {
    await nextTask()
    if (!wanted()) return
    compiled.push(compileFor(target, gl, mesh, camera, scene, wanted))
    if (coming.gently) await compiled.at(-1) // it would have to stand in line, and may be unwanted by then
  }
  await Promise.all(compiled)
  await meetShaders(gl, wanted, met)
}

/** All that a level draws its towns with. Keep it for as long as there may be towns: a shader goes with the last material that uses it. */
export function warmTowns(gl: WebGLRenderer, target: WebGLRenderTarget | null, scene: Scene, camera: Camera, { towns, arrival }: Pick<Preset, 'towns' | 'arrival'>) {
  const details = [FAR[towns], NEAR[towns]]
  const [standing, rising] = [spareTowns(details), spareRising(arrival, details)]
  let wanted = true
  return {
    ready: prepareEach(gl, target, scene, camera, [...standing.meshes, ...rising.meshes], () => wanted),
    dispose() {
      wanted = false
      standing.dispose()
      rising.dispose()
    },
  }
}
