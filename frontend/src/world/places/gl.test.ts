import { ACESFilmicToneMapping, AgXToneMapping, BasicShadowMap, type Light, PCFShadowMap, type Scene, type ShadowMapType, type WebGLRenderer } from 'three'
import { beforeEach, expect, it } from 'vitest'
import { asThePlaceDraws, withShadows } from './gl'

/** Remembers the kind of shadow it drew last, as three.js does, and whose shadows a change of kind made it throw away. */
function shadowMap(type: ShadowMapType) {
  let last = type
  const thrown: string[] = []
  const map = {
    enabled: true, type, autoUpdate: true, needsUpdate: false, thrown,
    render(lights: Light[], scene: Scene) {
      if (!map.enabled || (!map.autoUpdate && !map.needsUpdate) || !lights.length) return
      if (last !== map.type && scene.children.length) thrown.push(scene.name)
      last = map.type
      map.needsUpdate = false
    },
    last: () => last,
  }
  return map
}
let gl: WebGLRenderer
let map: ReturnType<typeof shadowMap>
const state = () => ({ tone: gl.toneMapping, exposure: gl.toneMappingExposure, enabled: map.enabled, type: map.type, autoUpdate: map.autoUpdate, needsUpdate: map.needsUpdate })
const use = (type: ShadowMapType) => {
  map = shadowMap(type)
  gl = { toneMapping: AgXToneMapping, toneMappingExposure: 1.8, shadowMap: map } as unknown as WebGLRenderer
}
beforeEach(() => use(BasicShadowMap))

it('lends the renderer a tone and a kind of shadow, and takes them back', () => {
  map.needsUpdate = true
  const before = state()
  const during = asThePlaceDraws(gl, 1.62, true, state)
  expect(during).toEqual({ tone: ACESFilmicToneMapping, exposure: 1.62, enabled: true, type: PCFShadowMap, autoUpdate: false, needsUpdate: false })
  expect(state()).toEqual(before)
})

it('takes them back from something that failed', () => {
  const before = state()
  expect(() => asThePlaceDraws(gl, 1, false, () => { throw new Error('no') })).toThrow('no')
  expect(state()).toEqual(before)
})

it.each([['plain', BasicShadowMap], ['soft', PCFShadowMap]] as const)('draws its shadows once, and the %s ones of the board are not thrown away', (_, type) => {
  use(type)
  const scene = (name: string) => ({ name, children: [{}] }) as unknown as Scene
  asThePlaceDraws(gl, 1, true, () => {
    withShadows(gl, type, () => {
      expect([map.type, map.needsUpdate]).toEqual([PCFShadowMap, true])
      map.render([{} as Light], scene('place'))
    })
    expect(map.needsUpdate).toBe(false)
  })
  map.render([{} as Light], scene('board'))
  expect(map.thrown).toEqual([])
  expect(map.last()).toBe(type)
})
