import { type Material, Matrix4, MeshStandardMaterial, ShaderLib, ShaderMaterial, Texture, Vector2, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { expect, it } from 'vitest'
import { MOODS } from '../../light/moods'
import { createFinishes, type Own } from '.'
import type { NearMap, Nearest } from './earth'
import { styled } from './facade'
import { finish, patch } from './patch'

const map = (half: number): NearMap => ({ look: new Texture(), lie: new Texture(), half, steep: 1, about: { x: 0, z: 0, step: [1, 0, 0, 1] } })
const maps: Nearest = [map(50_000), map(12_500), map(3_125)]
const square = { x: 0, z: 0, span: 1 }
const make = (own?: Own) => createFinishes(new Texture(), maps, { near: new Texture(), far: new Texture(), nearSquare: square, farSquare: square, middle: [0, 0] }, own)

const PATCHED = ['harl', 'stone', 'rubble', 'slate', 'rock', 'white', 'lead', 'iron', 'lace', 'glassroof', 'pierced', 'baluster', 'window', 'neighbourWindow', 'facade', 'leaves', 'hedge', 'water', 'pond', 'fittings', 'lagoon', 'flag', 'earth',
  'painted', 'ashlar', 'rusticated', 'stucco', 'brick', 'boards', 'logs', 'pantile', 'thatch', 'seamed', 'concrete', 'paving', 'snow', 'canvas', 'railing', 'slabs', 'turned']
const AS_THEY_COME = ['trunk', 'cloth', 'skin', 'paint', 'lampGlass', 'pool', 'gilt', 'steel', 'gloss', 'curtain']
const OWN = ['lampGlow', 'lampLight', 'jet', 'foam']

function changed(material: Material) {
  const { vertexShader, fragmentShader } = ShaderLib.physical
  const shader = { vertexShader, fragmentShader, uniforms: {} } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

// a new release of three.js that words its shaders otherwise makes these throw, instead of losing a finish without a sound
it.each(PATCHED)('still finds every place in the shader for %s', (name) => {
  const { vertexShader, fragmentShader } = changed(make().of(name))
  if (name !== 'fittings') expect(vertexShader).not.toBe(ShaderLib.physical.vertexShader)
  expect(fragmentShader).not.toBe(ShaderLib.physical.fragmentShader)
})

it.each(PATCHED)('takes floodlight, soft corners and a mirror as well: %s', (name) => {
  const washes = [{ low: [0, 0, 0], high: [1, 1, 1], way: [0, 0, -1], colour: '#ffffff', strength: 1, fades: 9 }] as const
  const corners = { shade: { value: null }, size: { value: new Vector2() } }
  const mirror = { uMirror: { value: null }, uMirrorAt: { value: new Matrix4() }, uMirrorY: { value: 0 } }
  const material = make({ rich: { washes, corners }, mirror }).of(name)
  const { fragmentShader, uniforms } = changed(material)
  const walls = !['leaves', 'earth', 'water', 'pond', 'lagoon'].includes(name)
  expect(fragmentShader.includes('wGlow')).toBe(walls)
  if (walls) expect(fragmentShader.match(/uniform float uLit/g)).toHaveLength(1)
  expect('cShade' in uniforms).toBe(!['leaves', 'water', 'pond', 'lagoon', 'railing', 'turned'].includes(name))
  if (walls || 'cShade' in uniforms || 'uMirror' in uniforms) expect(material.customProgramCacheKey()).not.toBe(make().of(name).customProgramCacheKey())
})

it('gives a town no shutters and no painted frames unless it asks for them', () => {
  for (const style of [undefined, {}]) {
    const { uShutter, uTrim } = styled(style)
    expect([uShutter.value.w, uTrim.value.w]).toEqual([0, 0])
  }
  const { uShutter, uTrim } = styled({ shutters: { colour: '#ffffff', share: 0.7 }, trim: '#ffffff' })
  expect([uShutter.value.w, uTrim.value.w]).toEqual([0.7, 1])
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

it('frees the pictures that a place\'s own finishes hold, and whatever they asked to have kept, but none of anybody else\'s', () => {
  const gone: string[] = []
  const watched = (name: string) => Object.assign(new Texture(), { name, dispose: () => gone.push(name) })
  const [leafy, own, added, drawn, unused] = ['leaves', 'own', 'added', 'drawn', 'unused'].map(watched)
  const finishes = createFinishes(leafy, maps, { near: watched('near'), far: watched('far'), nearSquare: square, farSquare: square, middle: [0, 0] }, {
    finishes: {
      tiles: () => new MeshStandardMaterial({ map: own }), glass: ({ keep }) => { keep({ dispose: () => gone.push('target') }); return finish('glass', new MeshStandardMaterial(), { uniforms: { uSeen: { value: added } } }) },
      glow: () => new ShaderMaterial({ uniforms: { uAt: { value: drawn } } }), never: () => new MeshStandardMaterial({ map: unused }),
    },
  })
  for (const name of ['leaves', 'tiles', 'glass', 'glow']) finishes.of(name)
  finishes.dispose()
  expect(gone.sort()).toEqual(['added', 'drawn', 'own', 'target'])
})

it('lets a low sun down on ground and leaves where there are no shadows, and on nothing else, nor where there are', () => {
  const rich = { washes: [], corners: null }
  const less = (name: string, own: Own) => changed(make(own).of(name)).fragmentShader.includes('directLight.color*=uSunLeft')
  expect(['earth', 'leaves', 'hedge', 'painted', 'paving'].map((name) => less(name, { rich, open: true }))).toEqual([true, true, true, false, false])
  expect(['earth', 'leaves', 'hedge'].some((name) => less(name, { rich }))).toBe(false)
  const glare = (name: string, own: Own) => !changed(make(own).of(name)).fragmentShader.includes('directSpecular*=mix(1.,.1')
  expect(['earth', 'paving', 'painted', 'water', 'window'].map((name) => glare(name, { rich, open: true }))).toEqual([false, false, false, true, true])
  expect(glare('paving', { rich })).toBe(true)
  const finishes = make({ rich, open: true })
  const { uniforms } = changed(finishes.of('earth'))
  finishes.light(MOODS.dusk)
  expect(uniforms.uSunLeft.value).toBeLessThan(0.45)
  finishes.light(MOODS.day)
  expect(uniforms.uSunLeft.value).toBeGreaterThan(0.75)
})
