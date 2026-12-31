import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Course } from '../net/protocol'
import { player, race, state } from '../ui/logic/testState'
import { hoursOf } from './hours'
import { RaceChoice } from './RaceChoice'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const choices: Course[] = [
  { length: 'short', flag: 65, walks: 14, rounds: 13, minutes: 75 }, { length: 'normal', flag: 75, walks: 16, rounds: 16, minutes: 118 }, { length: 'long', flag: 85, walks: 18, rounds: 19, minutes: 150 },
]
const page = (hosting: boolean, headStart = true) => renderToStaticMarkup(<RaceChoice state={state([player()], { phase: 'lobby', race: race({ choices, headStart }) })} hosting={hosting} />)
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

it('says a time as roughly as it is known', () => {
  expect([10, 30, 60, 75, 118, 150].map(hoursOf)).toEqual(['about ½ hour', 'about ½ hour', 'about 1 hour', 'about 1½ hours', 'about 2 hours', 'about 2½ hours'])
})

it('lets the host choose between three lengths, each with its points and its time', () => {
  for (const part of ['Short 65 points about 1½ hours', 'Normal 75 points about 2 hours', 'Long 85 points about 2½ hours', 'First to 75 points calls the last lap.', 'about 16 rounds', 'A running start']) expect(words(page(true))).toContain(part)
  expect(page(true)).toMatch(/type="radio"[^>]*checked=""[^>]*\/><span[^>]*>Normal/)
  expect(page(true)).toMatch(/role="switch"[^>]*checked=""/)
  expect(page(true, false)).not.toMatch(/role="switch"[^>]*checked=""/)
})

it('tells a guest what the host has chosen, without a way to change it', () => {
  for (const part of ['A normal game, about 2 hours.', 'two small things that pay a little']) expect(words(page(false))).toContain(part)
  expect(words(page(false, false))).toContain('a job and nothing else')
  expect(page(false)).not.toContain('<input')
})

it('is not there once the server has nothing to say about it', () => {
  expect(renderToStaticMarkup(<RaceChoice state={state([player()], { race: race() })} hosting />)).toBe('')
})
