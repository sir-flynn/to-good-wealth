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

/** Prepares the shaders of the finishing passes, of which only the last draws to the screen, for as long as they are wanted. */
export function compileFinishing(gl: WebGLRenderer, passes: readonly Pass[], camera: Camera, offScreen: WebGLRenderTarget, wanted?: () => boolean) {
  return Promise.all(passes.map(pass => {
    if (pass instanceof OutputPass) settleOutput(pass, gl, offScreen)
    const scene = new Scene()
    for (const material of shadersIn(pass)) scene.add(new Mesh(plane, material))
    return compileFor(pass === passes.at(-1) ? null : offScreen, gl, scene, camera, null, wanted)
  }))
}
