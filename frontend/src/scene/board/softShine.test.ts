import { MeshStandardMaterial, ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { expect, it } from 'vitest'
import { softenShine } from './softShine'

it('still finds its place in the shader three.js supplies', () => {
  const shader = { fragmentShader: ShaderLib.standard.fragmentShader } as WebGLProgramParametersWithUniforms
  softenShine(new MeshStandardMaterial()).onBeforeCompile(shader, {} as WebGLRenderer)
  expect(shader.fragmentShader).toMatch(/lights_fragment_end>\s+vec3 sunShine/)
})
