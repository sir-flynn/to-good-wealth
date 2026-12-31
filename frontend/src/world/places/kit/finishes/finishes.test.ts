import { type Material, ShaderLib, ShaderMaterial, Texture, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { expect, it } from 'vitest'
import { MOODS } from '../../light/moods'
import { createFinishes } from '.'
import type { NearMap, Nearest } from './earth'
import { patch } from './patch'

const map = (half: number): NearMap => ({ look: new Texture(), lie: new Texture(), half, steep: 1, about: { x: 0, z: 0, step: [1, 0, 0, 1] } })
const maps: Nearest = [map(50_000), map(12_500), map(3_125)]
const square = { x: 0, z: 0, span: 1 }
const make = () => createFinishes(new Texture(), maps, { near: new Texture(), far: new Texture(), nearSquare: square, farSquare: square, middle: [0, 0] })

const PATCHED = ['harl', 'stone', 'rubble', 'slate', 'rock', 'white', 'lead', 'iron', 'lace', 'glassroof', 'pierced', 'baluster', 'window', 'neighbourWindow', 'facade', 'leaves', 'hedge', 'water', 'lagoon', 'flag', 'earth']
const AS_THEY_COME = ['trunk', 'cloth', 'skin', 'paint', 'lampGlass', 'pool']
const OWN = ['lampGlow', 'lampLight']

function changed(material: Material) {
  const { vertexShader, fragmentShader } = ShaderLib.physical
  const shader = { vertexShader, fragmentShader, uniforms: {} } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

// a new release of three.js that words its shaders otherwise makes these throw, instead of losing a finish without a sound
it.each(PATCHED)('still finds every place in the shader for %s', (name) => {
  const { vertexShader, fragmentShader } = changed(make().of(name))
  if (name !== 'leaves') expect(vertexShader).not.toBe(ShaderLib.physical.vertexShader)
  expect(fragmentShader).not.toBe(ShaderLib.physical.fragmentShader)
})

it('says so when the words are gone', () => {
  expect(() => patch('void main(){}', { '#include <gone>': '' })).toThrow('#include <gone>')
})

it('gives each finish a shader of its own, and the same one every time', () => {
  const finishes = make()
  const keys = PATCHED.map((name) => finishes.of(name).customProgramCacheKey())
  expect(new Set(keys).size).toBe(PATCHED.length)
  for (const name of [...PATCHED, ...AS_THEY_COME, ...OWN]) expect(finishes.of(name)).toBe(finishes.of(name))
  for (const name of OWN) expect(finishes.of(name)).toBeInstanceOf(ShaderMaterial)
  expect(() => finishes.of('gold')).toThrow('gold')
})

it('lights the windows and the lamps at dusk and puts them out by day', () => {
  const finishes = make()
  const { uniforms } = changed(finishes.of('window'))
  const glass = finishes.of('lampGlass') as Material & { emissiveIntensity: number }
  finishes.light(MOODS.dusk)
  expect([uniforms.uLit.value, uniforms.uShare.value, glass.emissiveIntensity]).toEqual([1, 0.62, 2.6])
  finishes.light(MOODS.day)
  expect([uniforms.uLit.value, glass.emissiveIntensity]).toEqual([0, 0])
})
