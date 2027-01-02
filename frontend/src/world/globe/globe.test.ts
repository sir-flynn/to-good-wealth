import { DataTexture, FloatType, type Material, type Mesh, RedFormat, ShaderLib, SphereGeometry, Texture, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { beforeEach, expect, it, vi } from 'vitest'
import type { LoadedMap } from '../maps/upload'
import { buildBall } from './ball'
import { createBallMaterial } from './ballMaterial'
import { ENAMEL } from './enamel'
import { buildGlobe } from './globe'
import { createBandMaterial, createGold } from './standMaterials'

/** Sea, but for a block of land 5,000 m high from 0 to 90 degrees east, in the northern half. */
function heights() {
  const [width, height] = [64, 32]
  const data = new Float32Array(width * height).fill(-3000)
  for (let y = 4; y < 14; y++) for (let x = 32; x < 48; x++) data[y * width + x] = 5000
  return new DataTexture(data, width, height, RedFormat, FloatType)
}
const map = () => ({ look: new Texture(), lie: new Texture(), cloud: new Texture(), land: heights(), bytes: 0, dispose() {} }) as unknown as LoadedMap

function changed(material: Material) {
  const { vertexShader, fragmentShader } = ShaderLib.physical
  const shader = { vertexShader, fragmentShader, uniforms: {} } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader
}

// each change throws by itself when three.js no longer has the part, so these look for the rain, which goes on last
it('finds every place in the shader of three.js, and takes rain', () => {
  const picture = new Texture()
  const ball = changed(createBallMaterial({ look: picture, lie: picture, cloud: picture, steep: 26 }))
  expect(ball.fragmentShader).toContain(ENAMEL)
  expect(ball.fragmentShader).toContain('/26.0*16.9')
  expect(ball.uniforms.look.value).toBe(picture)
  for (const shader of [ball, changed(createBandMaterial(picture)), changed(createGold())]) expect(shader.fragmentShader).toContain('WaterGround waterGround(')
})

it('raises the land and leaves the sea round', () => {
  const ball = buildBall(heights(), 96)
  const { position, uv } = ball.attributes
  const radius = (i: number) => Math.hypot(position.getX(i), position.getY(i), position.getZ(i))
  const all = Array.from({ length: position.count }, (_, i) => i)
  const land = all.filter(i => radius(i) > 1.005)
  expect(land.length).toBeGreaterThan(50)
  for (const i of land) {
    expect(uv.getX(i)).toBeGreaterThanOrEqual(0.5)
    expect(uv.getX(i)).toBeLessThanOrEqual(0.75)
    expect(uv.getY(i)).toBeGreaterThan(0.5)
    expect(radius(i)).toBeCloseTo(1 + (5000 * 13) / 6_384_000, 4)
  }
  for (const i of all.filter(i => !land.includes(i))) expect(radius(i)).toBeCloseTo(1, 5)
  expect(position.count).toBe(new SphereGeometry(1, 96, 60).attributes.position.count)
})

const triangles = ({ geometry }: Mesh) => (geometry.index?.count ?? geometry.attributes.position.count) / 3

beforeEach(() => {
  const pen = new Proxy({}, { get: (_, name) => (name === 'measureText' ? () => ({ width: 900 }) : () => {}), set: () => true })
  vi.stubGlobal('document', { fonts: { load: async () => [] }, createElement: () => ({ getContext: () => pen }) })
  return () => vi.unstubAllGlobals()
})
const options = (sides: number) => ({ sides, breathe: async () => {}, signal: new AbortController().signal })

it('has the fine shapes only while the camera is close to it', async () => {
  const { ball, band, metal, fit } = await buildGlobe(map(), 26, options(256))
  const cost = () => triangles(ball) + triangles(band) + triangles(metal)
  fit(34)
  expect(cost()).toBeLessThan(20_000)
  fit(4)
  expect(cost()).toBeGreaterThan(80_000)
  fit(34)
  expect(cost()).toBeLessThan(20_000)
})

it('keeps to 96 sides from anywhere on the lowest level', async () => {
  const { ball, fit } = await buildGlobe(map(), 26, options(96))
  const { geometry } = ball
  fit(4)
  expect(ball.geometry).toBe(geometry)
})

it('lets go of everything it made, also when it is stopped half way', async () => {
  const letGo = vi.spyOn(SphereGeometry.prototype, 'dispose')
  const piece = await buildGlobe(map(), 26, options(256))
  piece.dispose()
  expect(letGo).toHaveBeenCalledTimes(2)
  const stop = new AbortController()
  let breaths = 0
  await expect(buildGlobe(map(), 26, { sides: 256, signal: stop.signal, breathe: async () => { if (++breaths === 3) stop.abort(new Error('not wanted')) } })).rejects.toThrow('not wanted')
  expect(letGo).toHaveBeenCalledTimes(4)
  letGo.mockRestore()
})
