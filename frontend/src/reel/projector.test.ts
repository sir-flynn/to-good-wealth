import { expect, it, vi } from 'vitest'
import { createProjector } from './projector'
import type { Beat, Scene } from './script'

const beat = (words: string, more: Partial<Beat> = {}): Beat => ({ show: 'start', shot: 'start', words, ms: 1000, ...more })
const ask = beat('Tempted?', { presses: 'first', ask: { idle: 'buy', answers: { buy: [beat('Bought')], done: [beat('Left')] } } })
const scenes: Scene[] = [[beat('One')], [ask, beat('After')], [beat('Last')]]

function begin({ acting = 0, still = false, settled = () => true }: Partial<{ acting: number; still: boolean; settled: () => boolean }> = {}) {
  const show = vi.fn((_beat: Beat, _entrance: string) => acting)
  const projector = createProjector({ scenes, show, settled, still: () => still })
  projector.start()
  const frame = projector.store.getState
  return { projector, show, frame, words: () => frame().beat.words, pass: (ms: number) => { for (let t = 0; t < ms; t += 50) projector.tick(50) } }
}

it('plays to the end on its own, giving the idle answer', () => {
  const { projector, frame } = begin()
  const said: string[] = [frame().beat.words]
  projector.store.subscribe(({ beat: { words } }) => { if (said.at(-1) !== words) said.push(words) })
  for (let i = 0; i < 200 && !frame().over; i++) projector.tick(50)
  expect(said).toEqual(['One', 'Tempted?', 'Bought', 'After', 'Last'])
  expect(frame()).toMatchObject({ over: true, progress: 1 })
})

it('follows the answer the viewer gives, once', () => {
  const { projector, words, pass } = begin()
  pass(1000)
  expect(projector.answer('nonsense')).toBe(false)
  expect(projector.answer('done')).toBe(true)
  expect(words()).toBe('Left')
  expect(projector.answer('buy')).toBe(false)
  pass(1000)
  expect(words()).toBe('After')
})

it('gets on with it when its own card is pressed, but never answers for the viewer', () => {
  const { projector, words, pass } = begin()
  projector.hurry()
  expect(words()).toBe('One') // the second half of a double tap
  pass(500)
  projector.hurry()
  expect(words()).toBe('Tempted?')
  pass(500)
  projector.hurry()
  expect(words()).toBe('Tempted?')
})

it('leaves the card alone while the viewer is busy with it', () => {
  const { projector, words, pass, frame } = begin()
  pass(1800)
  const { progress } = frame()
  projector.linger()
  pass(3000)
  expect(words()).toBe('Tempted?')
  expect(frame().progress).toBe(progress)
  pass(1000)
  expect(words()).toBe('Bought')
})

it('lets the dice and the piece come to rest before the words have their time', () => {
  let still = false
  const { frame, pass, words } = begin({ acting: 500, settled: () => still })
  pass(3000)
  expect(frame().landed).toBe(false)
  still = true
  pass(1000)
  expect(frame().landed).toBe(true)
  expect(words()).toBe('One')
})

it('shows the press just before it makes it', () => {
  const { frame, pass } = begin()
  pass(1500)
  expect(frame().pressing).toBeUndefined()
  pass(300)
  expect(frame().pressing).toBe('first')
})

it('goes forward and back a scene at a time, putting each on the board afresh', () => {
  const { projector, show, frame, words } = begin()
  projector.back()
  expect(words()).toBe('One')
  projector.next()
  expect(words()).toBe('Tempted?')
  projector.next()
  projector.next()
  expect(frame().over).toBe(true)
  projector.back()
  expect(frame()).toMatchObject({ over: false, scene: 2 })
  projector.back()
  expect(words()).toBe('Tempted?')
  expect(show.mock.calls.every(([, entrance]) => entrance === 'jump')).toBe(true)
})

it('waits for the viewer at every line when they want less movement', () => {
  const { projector, words, pass } = begin({ still: true })
  pass(5000)
  expect(words()).toBe('One')
  projector.next()
  projector.next()
  expect(words()).toBe('Bought')
})

it('does not make them wait at a brief one', () => {
  const projector = createProjector({ scenes: [[beat('Set', { brief: true }), beat('Told')]], show: () => 0, settled: () => true, still: () => true })
  projector.start()
  for (let t = 0; t < 3000; t += 50) projector.tick(50)
  expect(projector.store.getState()).toMatchObject({ beat: { words: 'Told' }, over: false })
})
