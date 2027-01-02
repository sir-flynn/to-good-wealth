import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { Looker } from '../../journey/hand'
import type { Hand } from '../about'
import { Collector } from '../kit/parts'
import { Kit } from '../kit/building/Kit'
import { chance } from '../kit/random'
import { type View, viewFor } from '../kit/view'
import { across, CELL, REACH, skylineOf } from '../plain/skyline'
import { makingOf } from '../plain/making'
import { aboutBuilt } from './about'
import { paintMade } from './around'
import { raiseOver } from './overhead'
import { standIn } from './standIn'

describe('the grid that carries a camera over what is built', () => {
  const flat = () => 0
  const over = (name: string, finish: string, { turn = 0, top = 8, crowd = false } = {}) => {
    const k = new Kit(chance(1))
    k.box(finish, [20, 0, -5], [40, top, 5], '#ffffff')
    const to = new Collector()
    const [{ shape }] = k.raise()
    if (crowd) to.crowd(to.shape('box', () => shape), [{ at: [0, 0, 0] }, { at: [0, 0, 100] }], { name, finish, frame: 'building' })
    else to.add(shape, { name, finish, frame: 'building' })
    const roofs = new Float32Array(across * across).fill(-Infinity)
    raiseOver(roofs, to.model, turn, flat)
    return skylineOf(flat, roofs)
  }
  it('is lifted over a roof and a little way round it, and nowhere else', () => {
    const at = over('own house painted', 'painted')
    expect([at(30, 0), at(20, 5), at(30, 5)]).toEqual([8, 8, 8])
    expect([at(0, 0), at(30, 20), at(55, 0)]).toEqual([0, 0, 0])
  })
  it('turns with the building, and follows each of a crowd', () => {
    const turned = over('own house painted', 'painted', { turn: Math.PI / 2 })
    expect([turned(0, -30), turned(30, 0)]).toEqual([8, 0])
    const many = over('own sheds painted', 'painted', { crowd: true })
    expect([many(30, 0), many(30, 100), many(30, 50)]).toEqual([8, 8, 0])
  })
  it('takes no notice of leaves, of what is low, of the town, or of what lies beyond its edge', () => {
    for (const at of [over('own trees broad2', 'leaves'), over('own steps painted', 'painted', { top: 2 }), over('town walls facade', 'facade')]) expect(at(30, 0)).toBe(0)
    const k = new Kit(chance(1))
    k.box('painted', [-REACH * 3, 0, -2], [REACH * 3, 9, 2], '#ffffff')
    const to = new Collector()
    to.add(k.raise()[0].shape, { name: 'own wall', finish: 'painted', frame: 'building' })
    const roofs = new Float32Array(across * across).fill(-Infinity)
    raiseOver(roofs, to.model, 0, flat)
    expect(roofs).toHaveLength(across * across)
    expect(roofs[REACH / CELL * across]).toBe(9) // the westernmost of the middle row
  })
})

describe('a hand that turns the camera', () => {
  const view: View = { eye: new Vector3(0, 4, 100), at: new Vector3(0, 4, 0), fov: 30 }
  const hand = (over?: Hand['over']): Hand => ({ round: [-180, 180], up: [0, 80], away: [10, 400], within: [[-9, -9, -9], [9, 9, 9]], above: 1.7, over })
  const eye = (over?: Hand['over']) => {
    const looker = new Looker(view, hand(over), () => 0)
    looker.aspect = 1.6
    return looker.sight().position
  }
  it('rises until it sees over a roof on the way, and no more than that', () => {
    expect(eye().y).toBeCloseTo(4)
    const roof = (from: number, to: number, high: number) => ({ beyond: 30, roofAt: (_: number, z: number) => (z >= from && z <= to ? high : null) })
    const { y, z } = eye(roof(48, 52, 14))
    expect(4 + (y - 4) * 50 / z).toBeCloseTo(14, 5) // its line of sight touches the roof at 50 m
    expect(eye(roof(40, 60, 3)).y).toBeCloseTo(4) // lower than the way it looks already
    expect(eye(roof(0, 28, 40)).y).toBeCloseTo(4) // a roof of the place itself
  })
})

it('gives a phone held upright a view of its own where there is one', () => {
  const [wide, tall, other] = [1, 2, 3].map((fov): View => ({ eye: new Vector3(), at: new Vector3(), fov }))
  const views = { door: wide, lawn: other }
  const upright = { door: tall }
  expect([viewFor(views, upright, 'door', 390 / 844), viewFor(views, upright, 'door', 844 / 390), viewFor(views, upright, 'lawn', 390 / 844), viewFor(views, upright, 'door', 1)]).toEqual([tall, wide, other, wide])
})

it('lets a place paint along its own axes, and puts the pen back', () => {
  const did: unknown[] = []
  const pen = new Proxy({}, { get: (_, name: string) => (...given: number[]) => did.push([name, ...given.map((value) => +value.toFixed(3))]) }) as never
  paintMade(pen, 512, { turn: 90, paint: (_, { size }) => did.push(['paint', size]) })
  // u runs north then, where z is less, and v east
  expect(did).toEqual([['save'], ['transform', 0, -1, 1, 0, 0, 0], ['paint', 512], ['restore']])
  did.length = 0
  paintMade(pen, 512, { turn: 90 })
  expect(did).toEqual([])
})

it('is brought nearer on the sides that a place names, without a jump, and nowhere else', () => {
  const view: View = { eye: new Vector3(0, 4, 200), at: new Vector3(0, 4, 0), fov: 20 }
  const site = standIn()
  const { hand } = aboutBuilt('top-table', { air: { hour: 'dusk', day: 1 }, views: { door: { from: [0, 4, 200], to: [0, 4, 0], lens: 20 } }, hand: { round: 180, sides: [{ round: 90, wide: 40, away: 100 }] } }, { ...makingOf('top-table', site)!.stood! })
  const away = (turn: number) => {
    const looker = new Looker(view, hand, () => 0)
    looker.aspect = 1.6
    looker.turn(turn, 0)
    looker.step(1e9)
    const { position, at } = looker.sight()
    return position.distanceTo(at)
  }
  for (const [turn, far] of [[90, 100], [82, 100], [98, 100], [45, 200], [135, 200], [0, 200], [-90, 200]]) expect(away(turn), `${turn}`).toBeCloseTo(far, 0)
  for (let turn = 40; turn < 90; turn++) expect(Math.abs(away(turn) - away(turn + 1))).toBeLessThan(20)
})
