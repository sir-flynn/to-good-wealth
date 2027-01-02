import { DataTexture, Raycaster, ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import { FAR, NEAR } from './detail'
import { raiseTown } from './handOver'
import { townMaterial } from './material'
import { patched } from './patched'
import { COLOUR, HELP, HOLED, SHADE } from './surface'
import { K, OPENING } from '../kit/inks'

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

it('lays down what is in front before it paints, from the same corners in the same place', () => {
  const sheet = { size: 1, data: new Uint8Array(4) }
  const mesh = { position: new Int16Array(12), normal: new Int8Array(12), ink: new Uint8Array(12), uv: new Int16Array(6), info: new Int16Array(12), index: new Uint16Array(3), ranges: [], ends: Array<number>(26).fill(3) }
  const { town, light } = raiseTown({ mesh, heights: sheet, paints: sheet, triangles: 1 }, 5)
  const [before] = town.children as (typeof town)[]
  const material = town.material as ReturnType<typeof townMaterial>['material']
  expect(before.geometry).toBe(town.geometry)
  town.layers.set(3)
  expect(before.layers.mask, 'in the same layers').toBe(town.layers.mask)
  expect(before.renderOrder).toBeLessThan(town.renderOrder)
  expect(before.material).toMatchObject({ colorWrite: false, depthWrite: true, side: material.side })
  const compiled = [before.material as typeof material, material].map((each, i) => {
    const { vertexShader, fragmentShader } = i ? ShaderLib.standard : ShaderLib.basic
    const shader = { uniforms: {} as Record<string, unknown>, vertexShader, fragmentShader }
    each.onBeforeCompile(shader as unknown as WebGLProgramParametersWithUniforms, null as unknown as WebGLRenderer)
    return shader
  })
  const [place, painted] = compiled.map(({ vertexShader }) => vertexShader.match(/vL=position[^]*?transformed=vL\*256\.;[^]*?uSunk[^]*?break;}/)?.[0])
  expect(place).toBeTruthy()
  expect(place).toBe(painted)
  for (const { vertexShader, uniforms } of compiled) {
    expect(vertexShader).toContain('invariant gl_Position')
    for (const each of ['uClock', 'uSunk', 'uEnds'] as const) expect(uniforms[each]).toBe(light[each])
  }
  expect(new Raycaster().intersectObject(before, false)).toEqual([])
})

it('leaves out of the first call everything that has holes in it, and nothing else', () => {
  // what stands before each `discard` says which surface it is in
  const before = COLOUR.split('discard').slice(0, -1)
  const nameOf = (list: Record<string, number>, number: string) => Object.keys(list).find((name) => list[name] === +number)
  const within = before.map((_, i) => nameOf(K, [...before.slice(0, i + 1).join('').matchAll(/kind==(\d+)/g)].at(-1)![1]))
  // the last is in the part for windows, where a shape says what is glass and what is not
  expect(within.slice(0, -1)).toEqual(HOLED.kinds)
  expect(before.at(-1)).toMatch(/if\(shape<\.5&&!rows\)$/)
  const shaped = [...COLOUR.matchAll(/if\(\(([^{}]*)\)\)\{[^{}]*shape=step/g)].flatMap(([, which]) => [...which.matchAll(/t==(\d+)/g)].map(([, number]) => nameOf(OPENING, number)))
  expect(shaped).toEqual(HOLED.openings)
  expect(COLOUR.match(/shape=/g)).toHaveLength(shaped.length + 1) // and once for all the rest
  expect(HELP + SHADE).not.toContain('discard')

  const { first } = townMaterial({ map: new DataTexture(new Uint8Array(4), 1, 1), paint: new DataTexture(), steps: 5 })
  const shader = { uniforms: {}, vertexShader: ShaderLib.basic.vertexShader, fragmentShader: '' }
  first.onBeforeCompile(shader as unknown as WebGLProgramParametersWithUniforms, null as unknown as WebGLRenderer)
  const [, out] = shader.vertexShader.match(/if\((.*)\)gl_Position=vec4\(2/)!
  expect([...out.matchAll(/made==(\d+)\./g)].map(([, number]) => nameOf(K, number))).toEqual([...HOLED.kinds, 'window'])
  expect([...out.matchAll(/opening==(\d+)\./g)].map(([, number]) => nameOf(OPENING, number))).toEqual(HOLED.openings)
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
