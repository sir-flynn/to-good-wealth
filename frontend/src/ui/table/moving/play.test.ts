import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useSettings } from '../../../settings/store'
import { endAll, isCalm, play } from './play'

interface Made { frames: unknown; options: Record<string, unknown>; paused: boolean; cancelled: boolean; onfinish?: () => void }
let made: Made[] = []

/** As much of an element as is asked for. */
function element(inside: unknown[] = []) {
  return {
    contains: (other: unknown) => inside.includes(other),
    animate(frames: unknown, options: Record<string, unknown>) {
      const one: Made & { pause(): void; cancel(): void } = { frames, options, paused: false, cancelled: false, pause() { one.paused = true }, cancel() { one.cancelled = true } }
      made.push(one)
      return one
    },
  } as unknown as HTMLElement
}
const moves = [{ transform: 'translateY(9px)' }, { transform: 'none' }]

beforeEach(() => {
  made = []
  vi.stubGlobal('document', { hidden: false })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})
afterEach(() => { endAll(); vi.unstubAllGlobals(); useSettings.setState({ reducedMotion: false }) })

it('lets go of what it moved when that has ended, and says so once', () => {
  const after = vi.fn()
  play(element(), moves, 200, { delay: 50, after })
  expect(made[0].options).toMatchObject({ duration: 200, delay: 50, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
  made[0].onfinish!()
  endAll()
  expect([made[0].cancelled, after.mock.calls.length]).toEqual([true, 1])
})

it('ends all of it at a press, but keeps still what the finger is on until that has gone', () => {
  const button = {} as Node
  const [other, card] = [vi.fn(), vi.fn()]
  play(element(), moves, 200, { after: other })
  play(element([button]), moves, 320, { after: card })
  endAll(button)
  expect([other.mock.calls.length, card.mock.calls.length, made[1].paused]).toEqual([1, 0, true])
  endAll()
  expect(card).toHaveBeenCalledOnce()
})

it('begins nothing on a page in the background, and is done with it at once', () => {
  vi.stubGlobal('document', { hidden: true })
  const after = vi.fn()
  play(element(), moves, 200, { after })
  expect([made.length, after.mock.calls.length]).toEqual([0, 1])
})

it('is calm by the settings or by the system, whichever asks for it', () => {
  expect(isCalm()).toBe(false)
  useSettings.setState({ reducedMotion: true })
  expect(isCalm()).toBe(true)
  useSettings.setState({ reducedMotion: false })
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  expect(isCalm()).toBe(true)
})
