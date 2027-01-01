import { type Camera, Mesh, PlaneGeometry, Scene, ShaderMaterial, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { FullScreenQuad, type Pass } from 'three/addons/postprocessing/Pass.js'
import { compileFor } from '../compile'

/** Without normals, like the shape the passes draw on: three makes another shader for a shape that has them. */
const plane = new PlaneGeometry().deleteAttribute('normal')

/** What a pass draws with. three offers no list, so this looks through everything the pass holds. */
export function shadersIn(pass: Pass): ShaderMaterial[] {
  const held = Object.values(pass).flat().map((value: unknown) => (value instanceof FullScreenQuad ? value.material : value))
  return [...new Set(held.filter(value => value instanceof ShaderMaterial))]
}

/** The output pass settles on its shader only as it draws, so it is taken through the motions with nothing to draw on. */
export function settleOutput(pass: OutputPass, { outputColorSpace, toneMapping, toneMappingExposure }: WebGLRenderer, target: WebGLRenderTarget) {
  const nowhere = { outputColorSpace, toneMapping, toneMappingExposure, setRenderTarget() {}, clear() {}, render() {} }
  pass.render(nowhere as unknown as WebGLRenderer, target, target, 0, false)
}

/**
 * Prepares the shaders of the finishing passes, of which only the last draws to the screen. With `gently` one pass waits for the other, as all of
 * them together leave the processor nothing for a picture that is still drawn.
 */
export async function compileFinishing(gl: WebGLRenderer, passes: readonly Pass[], camera: Camera, offScreen: WebGLRenderTarget, gently = false) {
  const compiled: Promise<unknown>[] = []
  for (const pass of passes) {
    if (pass instanceof OutputPass) settleOutput(pass, gl, offScreen)
    const scene = new Scene()
    for (const material of shadersIn(pass)) scene.add(new Mesh(plane, material))
    compiled.push(compileFor(pass === passes.at(-1) ? null : offScreen, gl, scene, camera))
    if (gently) await compiled.at(-1)
  }
  await Promise.all(compiled)
}
