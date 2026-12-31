import { Quaternion, ShaderChunk, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { placeVector } from '../../scene/globe/globeMath'
import { gradeIn } from '../../scene/effects/gradeShader'
import { EARTH, RELIEF } from '../globe/enamel'
import { toPlace } from './axes'
import { near, reliefAt } from './light'
import { choose } from './planet'
import { FRAGMENT, VERTEX } from './shaders'
import { CLOSE_WOVEN, createSheet, LOOSE_WOVEN } from './sheet'

const SPOT = { lat: 56.2834, lng: -3.7524, turn: 0, height: 160 }
const HALVES = [21_000_000, 2_500_000, 400_000, 64_000, 12_000, 2_000]

it('lays a place with its up away from the middle of the world, its east to the right and its south towards us', () => {
  const site = toPlace(SPOT)
  const seen = (lat: number, lng: number) => placeVector(lat, lng).applyMatrix4(site)
  expect(seen(SPOT.lat, SPOT.lng).distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-9)
  expect(seen(SPOT.lat, SPOT.lng + 0.1).x).toBeGreaterThan(0)
  expect(seen(SPOT.lat - 0.1, SPOT.lng).z).toBeGreaterThan(0)
  expect(site.determinant()).toBeCloseTo(1)
})

it('turns with the maps of the place', () => {
  const east = placeVector(SPOT.lat, SPOT.lng + 0.01).applyMatrix4(toPlace({ ...SPOT, turn: 10 })).setY(0)
  expect(Math.abs(Math.atan2(east.z, east.x) * 180 / Math.PI)).toBeCloseTo(10, 1)
})

it('draws the whole world from far off, and the nearest maps from near, four at a time', () => {
  expect(choose(HALVES, 3e8).map(({ map }) => map)).toEqual([0, 1, 2, 3])
  expect(choose(HALVES, 3e8).map(({ show }) => show)).toEqual([1, 0, 0, 0])
  expect(choose(HALVES, 500).map(({ map }) => map)).toEqual([2, 3, 4, 5])
  expect(choose(HALVES, 500).every(({ show }) => show === 1)).toBe(true)
})

it('has no map come or go but by fading, and never lets go of one before another has covered it', () => {
  let before = choose(HALVES, 3e8)
  for (let metres = 3e8; metres > 50; metres *= 0.995) {
    const now = choose(HALVES, metres)
    const showing = (list: typeof now, map: number) => list.find(each => each.map === map)?.show ?? 0
    HALVES.forEach((_, map) => {
      const [was, is] = [showing(before, map), showing(now, map)]
      if (is > was) expect(is - was).toBeLessThan(0.05)
      if (is < was) expect(now[0].map === map || now[0].map > map).toBe(true)
    })
    before = now
  }
})

it.each([CLOSE_WOVEN, LOOSE_WOVEN])('covers the ground from the drive to beyond any horizon with one sheet', weave => {
  const { geometry, between } = createSheet(weave)
  const points = geometry.getAttribute('position')
  const last = points.getZ(points.count - 1)
  expect(points.getZ(0)).toBe(4)
  expect(last).toBeGreaterThan(Math.PI * EARTH * 0.98)
  expect(last).toBeLessThan(Math.PI * EARTH)
  const hollow = between(100, 50_000)
  expect(hollow).toBeLessThanOrEqual(100)
  const { start, count } = geometry.drawRange
  expect(start + count).toBeLessThanOrEqual(geometry.index!.count)
  const reached = points.getZ(geometry.index!.getX(start + count - 1))
  expect(reached).toBeGreaterThanOrEqual(50_000)
})

it('stands the land taller from afar and true at the place, without a step', () => {
  expect(reliefAt(1e8)).toBe(RELIEF)
  expect(reliefAt(5000)).toBe(1)
  for (let metres = 1e8; metres > 1000; metres *= 0.99) expect(reliefAt(metres * 0.99)).toBeLessThanOrEqual(reliefAt(metres) + 1e-9)
  expect([near(10, 5, 1), near(0.5, 5, 1)]).toEqual([0, 1])
})

it("keeps three's own tones, with the exposure given at each call", () => {
  expect(ShaderChunk.tonemapping_pars_fragment).toContain('uniform float toneMappingExposure;')
  expect(FRAGMENT).not.toContain('toneMappingExposure')
  expect(FRAGMENT).toContain('vec3 AgXToneMapping(')
  expect(FRAGMENT).toContain('vec3 ACESFilmicToneMapping(')
})

it('takes on what the finishing passes of each level add', () => {
  expect([gradeIn(false, 'simple'), gradeIn(true, 'full'), gradeIn(true, 'cinematic')]).toEqual([
    { contrast: 0, cinema: false }, { contrast: 0.55, cinema: false }, { contrast: 0.76, cinema: true },
  ])
})

it('is given every value its shaders ask for', async () => {
  const { createPlanet } = await import('./planet')
  const planet = createPlanet(SPOT, HALVES.map(half => ({ half, steep: 3 })) as never, HALVES.map(() => ({ look: {}, lie: {}, land: {}, cloud: null })) as never, [62, 16, 6], LOOSE_WOVEN)
  const declared = [...`${VERTEX}${FRAGMENT}`.matchAll(/uniform (?:highp )?(?:float|vec[234]|mat3|sampler2D) ([^;]+);/g)].flatMap(([, names]) => names.split(','))
  for (const name of new Set(declared)) expect(planet.uniforms).toHaveProperty(name)
  planet.aim(new Vector3(), new Vector3(0, 1e5, 1e5), new Quaternion(), 1.4e5, { fov: 40, aspect: 1.6, shift: [0, 0] })
  expect(planet.camera.position.length()).toBeCloseTo(1.01, 1)
  planet.dispose()
})
