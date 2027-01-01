import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { BOARD, SEAT } from '../places/built/wayIn'
import type { Hand } from '../places/about'
import { Looker } from './hand'
import { turnBack, Turning } from './leaving'
import { plotPath, sightOf } from './path'

/** Somebody who looks north, with a cliff close on the far side of what they look at: too high and too near to rise over, once they have gone round to it. */
const cliff = (_: number, z: number) => (z < -24 ? 400 : 0)
const VIEW = { eye: new Vector3(0, 2, 22), at: new Vector3(0, 8, 0), fov: 50 }
function stand(ground: (x: number, z: number) => number, turned: number, round: [number, number] = [-180, 180]) {
  const looker = new Looker(VIEW, { round, up: [-30, 60], away: [10, 60], within: [[-9, 0, -9], [9, 20, 9]], above: 1.5, over: { roofAt: () => null, beyond: 1e3 } } as Hand, ground)
  looker.aspect = 1.6
  looker.turn(turned, 0)
  looker.step(1e9)
  return { looker, wayFrom: (sight: ReturnType<Looker['sight']>) => plotPath(BOARD, sightOf(SEAT), sight, 1.6, looker.clearAt) }
}

it('sets off as somebody stands where nothing is in the way', () => {
  for (const turned of [0, 60, 170]) {
    const { looker, wayFrom } = stand(() => 0, turned)
    expect(turnBack(looker, wayFrom)).toBe(0)
  }
  const { looker, wayFrom } = stand(cliff, 40)
  expect(turnBack(looker, wayFrom)).toBe(0)
})

it('turns away from a wall behind somebody first, and no further than it takes', () => {
  const { looker, wayFrom } = stand(cliff, 179)
  const through = (back: number) => wayFrom(looker.sight(back)).through(looker.solidAt)
  const back = turnBack(looker, wayFrom)
  expect(through(0)).toBeGreaterThan(5)
  expect(through(back)).toBeLessThan(0.5)
  expect(back).toBeGreaterThan(0)
  expect(back).toBeLessThan(1)
})

it('goes the shorter way round, unless that is where nobody may turn to', () => {
  expect(stand(() => 0, 170).looker.turned).toBeCloseTo(170)
  const turned = (range: [number, number]) => {
    const { looker } = stand(() => 0, 0, range)
    for (let i = 0; i < 3; i++) looker.turn(75, 0) // 225 degrees, which is 135 the other way
    looker.step(1e9)
    return looker.turned
  }
  expect(turned([-180, 180])).toBeCloseTo(135)
  expect(turned([-10, 240])).toBeCloseTo(225)
})

it('turns gently from how somebody stands to where the way begins, and takes that off the way', () => {
  const { looker } = stand(cliff, 170)
  const from = looker.sight().position
  const to = looker.sight(0.5).position
  const turning = new Turning(looker, 0.5, 8)
  expect(turning.sight().position.distanceTo(from)).toBeLessThan(1e-9)
  let [seconds, last, fastest] = [0, from, 0]
  while (!turning.step(1 / 60)) {
    const { position } = turning.sight()
    fastest = Math.max(fastest, position.distanceTo(last) * 60)
    last = position
    seconds += 1 / 60
  }
  expect(seconds).toBeGreaterThan(0.9)
  expect(seconds).toBeLessThan(1.5)
  expect(fastest).toBeLessThan(23 * Math.PI * 0.9) // 160 degrees a second where it is quickest
  expect(turning.sight().position.distanceTo(to)).toBeLessThan(1e-9)
  expect(turning.end()).toBeCloseTo(8 - seconds, 1)
  expect(looker.sight().position.distanceTo(to)).toBeLessThan(1e-9)
  expect(looker.step(1 / 60)).toBe(false)
})

it('takes no more than a quarter of a way that is hurried, also when that is heard of later', () => {
  const { looker } = stand(cliff, 170)
  expect(new Turning(looker, 1, 1.5).end()).toBeCloseTo(1.125)
  const later = new Turning(stand(cliff, 170).looker, 1, 8)
  later.step(0.1)
  later.hurry(1.5)
  let steps = 0
  while (!later.step(1 / 60)) steps++
  expect(steps / 60).toBeLessThan(0.4)
})
