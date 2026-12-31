import { DataTexture, ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import { FAR, NEAR } from './detail'
import { townMaterial } from './material'
import { patched } from './patched'

vi.mock('./words', async (original) => ({ ...(await original<typeof import('./words')>()), wordSheet: () => new DataTexture() }))

it('finds everything it changes in the shader that this three.js has', () => {
  const { material } = townMaterial({ map: new DataTexture(new Uint8Array(4), 1, 1), paint: new DataTexture(), steps: 5 })
  const { vertexShader, fragmentShader } = ShaderLib.standard
  const shader = { uniforms: {}, vertexShader, fragmentShader } as unknown as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, null as unknown as WebGLRenderer)
  for (const part of ['uClock', 'transformed=vL']) expect(shader.vertexShader).toContain(part)
  for (const part of ['uMap', 'diffuseColor.rgb=col', 'roughnessFactor=tRough', 'mix(.16,1.,tShade)', 'totalEmissiveRadiance+=tGlow']) expect(shader.fragmentShader).toContain(part)
  expect(Object.keys(shader.uniforms)).toContain('uSun')
})

it('says so when what it means to change has gone, or is there twice', () => {
  expect(patched('a b c', [['b', '$& d'], ['d', 'e']])).toBe('a $& e c')
  expect(() => patched('a b c', [['x', 'y']])).toThrow('0 of "x"')
  expect(() => patched('a b b', [['b', 'y']])).toThrow('2 of "b"')
})

it('follows the light for real shade at every level but the lowest', () => {
  for (const at of [FAR, NEAR]) {
    expect(at.low.steps).toBe(0)
    for (const level of ['medium', 'high', 'ultra'] as const) expect(at[level].steps, level).toBeGreaterThanOrEqual(5)
  }
})
