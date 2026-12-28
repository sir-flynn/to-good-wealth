import { MeshStandardMaterial, ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { beforeEach, expect, it, vi } from 'vitest'
import { setWaterGrade } from './waterGrade'
import { waterUniforms } from './waterUniforms'
import { wetPiece } from './wetProp'
import { wetten } from './wetten'

function compile(material: MeshStandardMaterial) {
  const { vertexShader, fragmentShader } = ShaderLib.standard
  const shader = { uniforms: {}, vertexShader, fragmentShader } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

beforeEach(() => setWaterGrade('finest'))

it('adds water after whatever a material already does to its shader', () => {
  const material = new MeshStandardMaterial()
  const own = vi.fn()
  material.onBeforeCompile = own
  material.customProgramCacheKey = () => 'marble'
  const shader = compile(wetten(material, wetPiece))
  expect(own).toHaveBeenCalledOnce()
  expect(material.customProgramCacheKey()).toBe('marble wet piece 2')
  expect(shader.uniforms.uRainwater).toBe(waterUniforms.uRainwater)
})

it('finds every place it needs in the shaders of three', () => {
  const { vertexShader, fragmentShader } = compile(wetten(new MeshStandardMaterial(), wetPiece))
  expect(vertexShader).toContain('vWaterPlace = position')
  for (const part of ['WaterGround waterGround(', 'float waterPond = 0.', 'waterNeighbours(waterAt', 'waterSeen(waterAt']) expect(fragmentShader).toContain(part)
})

it('makes the shader again for another level, with only the water it draws', () => {
  const material = wetten(new MeshStandardMaterial(), wetPiece)
  const { version } = material
  setWaterGrade('plain')
  expect(material.version).toBeGreaterThan(version)
  expect(material.customProgramCacheKey()).toMatch(/ wet piece 0$/)
  expect(compile(material).fragmentShader).toContain('#define WATER_GRADE 0')
  const plain = material.version
  setWaterGrade('plain')
  expect(material.version).toBe(plain)
})
