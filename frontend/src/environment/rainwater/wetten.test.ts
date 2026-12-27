import { MeshStandardMaterial, ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import { waterUniforms } from './waterUniforms'
import { wetPiece } from './wetProp'
import { wetten } from './wetten'

function compile(material: MeshStandardMaterial) {
  const { vertexShader, fragmentShader } = ShaderLib.standard
  const shader = { uniforms: {}, vertexShader, fragmentShader } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

it('adds water after whatever a material already does to its shader', () => {
  const material = new MeshStandardMaterial()
  const own = vi.fn()
  material.onBeforeCompile = own
  material.customProgramCacheKey = () => 'marble'
  const shader = compile(wetten(material, wetPiece))
  expect(own).toHaveBeenCalledOnce()
  expect(material.customProgramCacheKey()).toBe('marble wet piece')
  expect(shader.uniforms.uRainwater).toBe(waterUniforms.uRainwater)
})

it('finds every place it needs in the shaders of three', () => {
  const { vertexShader, fragmentShader } = compile(wetten(new MeshStandardMaterial(), wetPiece))
  expect(vertexShader).toContain('vWaterPlace = position')
  for (const part of ['WaterGround waterGround(', 'float waterPond = 0.', 'waterNeighbours(waterAt', 'waterSeen(waterAt']) expect(fragmentShader).toContain(part)
})
