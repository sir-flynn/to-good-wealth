import { type IUniform, NoBlending, ShaderMaterial, type ShaderMaterialParameters } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

export const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'

/** Covers a whole picture with one shader. */
export const screenQuad = (fragmentShader: string, uniforms: Record<string, IUniform>, settings: ShaderMaterialParameters = { blending: NoBlending }) =>
  new FullScreenQuad(new ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...settings }))

export function disposeQuad(quad: FullScreenQuad) {
  for (const material of [quad.material].flat()) material.dispose()
  quad.dispose()
}
