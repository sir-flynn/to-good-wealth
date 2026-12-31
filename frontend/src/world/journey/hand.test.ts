import { Vector3 } from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import type { Hand } from '../places/about'
import { Looker, turnedBy } from './hand'

const HAND: Hand = { round: [-100, 100], up: [2, 50], away: [40, 300], within: [[-50, 0, -50], [50, 30, 50]], above: 2 } as unknown as Hand
const VIEW = { eye: new Vector3(20, 10, 120), at: new Vector3(0, 10, 0), fov: 48 }
const make = (ground = () => 0) => new Looker(VIEW, HAND, ground)
const settle = (looker: Looker) => { for (let i = 0; i < 200; i++) if (!looker.step(1 / 60)) return i; throw new Error('It never came to rest') }

afterEach(() => { vi.unstubAllGlobals() })

it('turns with the arrow keys, but leaves them to the credits while those are being read', () => {
  const page = new EventTarget()
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
  const looker = make()
  const turn = vi.spyOn(looker, 'turn')
  turnedBy(new EventTarget() as HTMLElement, looker, () => true)
  const press = (inside: boolean) => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key: 'ArrowDown' })
    Object.defineProperty(event, 'target', { value: { closest: () => (inside ? {} : null) } })
    page.dispatchEvent(event)
    return event.defaultPrevented
  }
  expect([press(true), turn.mock.calls.length]).toEqual([false, 0])
  expect([press(false), turn.mock.calls.length]).toEqual([true, 1])
})

it('begins at the door', () => {
  const looker = make()
  looker.aspect = 1.6
  expect(looker.sight().position.distanceTo(VIEW.eye)).toBeLessThan(1e-6)
  expect(looker.step(1 / 60)).toBe(false)
})

it('stops at the edges of what there is to see', () => {
  const looker = make()
  looker.aspect = 1.6
  for (const [round, up, zoom] of [[500, 500, 100], [-500, -500, 0.001]] as const) {
    for (let i = 0; i < 5; i++) looker.turn(round / 5, up / 5)
    looker.zoom(zoom)
    settle(looker)
    const { position, at } = looker.sight()
    const from = position.sub(at)
    const angle = (Math.atan2(from.x, from.z) * 180) / Math.PI
    expect(angle).toBeGreaterThanOrEqual(-100.1)
    expect(angle).toBeLessThanOrEqual(100.1)
    expect(from.length()).toBeGreaterThan(39.8)
    expect(from.length()).toBeLessThan(300.2)
  }
})

it('never goes into the ground', () => {
  const looker = make(() => 40)
  looker.turn(0, -90)
  settle(looker)
  expect(looker.sight().position.y).toBeCloseTo(42)
})

it('moves what is looked at with the fingers, and no further than the place reaches', () => {
  const looker = make()
  looker.slide(-0.2, 0)
  settle(looker)
  expect(looker.sight().at.x).toBeGreaterThan(5)
  for (let i = 0; i < 50; i++) looker.slide(-1, -1)
  settle(looker)
  expect(looker.sight().at.x).toBeLessThanOrEqual(50.01)
})

it('stands further back, with a wider lens, in a narrow window', () => {
  const [wide, narrow] = [make(), make()]
  wide.aspect = 1.6
  narrow.aspect = 0.46
  expect(narrow.sight().fov).toBeGreaterThan(wide.sight().fov)
  expect(narrow.sight().position.length()).toBeGreaterThan(wide.sight().position.length())
})
