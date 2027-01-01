import type { Camera, Object3D, WebGLRenderer } from 'three'
import { cardDone } from './cardDone'

const LOOK_AGAIN_MS = 10

/**
 * Goes through some drawing without drawing anything, so that the graphics card hears of every shader it will take, and waits until they are
 * ready. For what draws in ways of its own, such as three's generator of light maps. `work` is done once more, for real, by whoever asked.
 */
export async function rehearse(gl: WebGLRenderer, work: () => void, wanted: () => boolean = () => true): Promise<void> {
  const before = new Set<unknown>(gl.info.programs)
  const { render } = gl
  gl.render = (scene: Object3D, camera: Camera) => { gl.compile(scene, camera) }
  try {
    work()
  } finally {
    gl.render = render
  }
  for (const program of (gl.info.programs ?? []).filter((each) => !before.has(each))) {
    const { isReady } = program as unknown as { isReady(): boolean }
    do await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS))
    while (wanted() && program.program && !isReady())
    await cardDone(gl)
    if (!wanted()) return
    if (program.program) program.getUniforms()
  }
}
