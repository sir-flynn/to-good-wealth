import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TOWN_BAR } from './guide'
import { takeHands } from './hands'

class Thing extends EventTarget {
  constructor(private readonly within: string[] = []) { super() }
  closest(what: string) { return this.within.some((each) => what.split(', ').includes(each)) ? this : null }
}
let page: EventTarget
let dialog: boolean
let canvas: Thing
let hands: ReturnType<typeof takeHands>
const visits = { trip: null as { why: string } | null }
const flight = { stage: null as string | null, turn: vi.fn() }
const escort = { touched: vi.fn(() => { flight.stage = 'home' }), end: vi.fn() }
const visitMine = vi.fn(() => { visits.trip = { why: 'asked' } })

const send = (to: EventTarget, type: string, more: object = {}) => {
  const event = Object.assign(new Event(type, { cancelable: true }), more)
  to.dispatchEvent(event)
  return event
}
const press = (key: string, target: Thing = new Thing(), more: object = {}) => {
  const event = new Event('keydown', { cancelable: true })
  Object.defineProperty(event, 'target', { value: target })
  page.dispatchEvent(Object.assign(event, { key, ...more }))
  return event
}
const finger = (type: string, pointerId: number, clientX = 0, clientY = 0) => send(type === 'pointerdown' ? canvas : page, type, { pointerId, clientX, clientY })

beforeEach(() => {
  page = new EventTarget()
  dialog = false
  canvas = new Thing()
  Object.assign(visits, { trip: null })
  flight.stage = null
  vi.stubGlobal('Element', Thing)
  vi.stubGlobal('document', { querySelector: () => (dialog ? {} : null) })
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
  hands = takeHands(canvas as unknown as HTMLElement, { visits: visits as never, flight: flight as never, escort, visitMine, still: () => false })
})
afterEach(() => {
  hands.stop()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('has any key and any touch bring the board back from a visit that nobody asked for', () => {
  visits.trip = { why: 'mine' }
  press('a')
  press('Escape')
  finger('pointerdown', 1)
  send(canvas, 'wheel', { deltaY: 1 })
  expect(escort.touched).toHaveBeenCalledTimes(4)
})

it('has any key and one finger end the stop on the way home, and a pinch or a scroll go closer, as it says there', () => {
  flight.stage = 'pausing'
  press('Shift')
  expect(escort.touched).toHaveBeenCalledOnce()
  flight.stage = 'pausing'
  finger('pointerdown', 1)
  expect(escort.touched).toHaveBeenCalledTimes(2)
  expect(visitMine).not.toHaveBeenCalled()
  finger('pointerdown', 2, 100)
  expect(visitMine).toHaveBeenCalledOnce()
  finger('pointerup', 1)
  finger('pointerup', 2)
  visits.trip = null
  flight.stage = 'pausing'
  send(canvas, 'wheel', { deltaY: -100 })
  expect(visitMine).toHaveBeenCalledTimes(2)
  expect(flight.turn.mock.lastCall![2]).toBeLessThan(1)
})

it('leaves a press on the bar\'s own button to the button', () => {
  visits.trip = { why: 'mine' }
  const button = new Thing([`#${TOWN_BAR}`])
  press(' ', button)
  press('Enter', button)
  expect(escort.touched).not.toHaveBeenCalled()
  press('Tab', button)
  expect(escort.touched).toHaveBeenCalledOnce()
})

it('looks round a town with the arrow keys for as long as they are held', () => {
  visits.trip = { why: 'asked' }
  expect(hands.step(0.1)).toBe(false)
  expect(press('ArrowRight').defaultPrevented).toBe(true)
  press('ArrowRight', new Thing(), { repeat: true })
  press('+')
  expect(hands.step(0.1)).toBe(true)
  expect(flight.turn.mock.calls).toEqual([[expect.closeTo(0.09), 0, 1], [0, 0, expect.closeTo(0.914, 3)]])
  send(page, 'keyup', { key: 'ArrowRight' })
  send(page, 'blur')
  expect(hands.step(0.1)).toBe(false)
  expect(escort.touched).not.toHaveBeenCalled()
  press('Escape')
  expect(escort.end).toHaveBeenCalledOnce()
})

it('takes no key that is meant for something else, and lets go when they leave', () => {
  visits.trip = { why: 'asked' }
  expect(press('ArrowLeft', new Thing(['input'])).defaultPrevented).toBe(false)
  press('ArrowLeft', new Thing(), { ctrlKey: true })
  press('x')
  dialog = true
  press('ArrowLeft')
  press('Escape')
  expect([hands.step(0.1), escort.end.mock.calls.length]).toEqual([false, 0])
  dialog = false
  press('ArrowLeft')
  visits.trip = null
  expect(hands.step(0.1)).toBe(false)
  hands.stop()
  press('a')
  expect(escort.touched).not.toHaveBeenCalled()
})
