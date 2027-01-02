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
  expect([2, 35, 43, 54, 66, 80, 100, 118, 136, 210].map(hoursOf)).toEqual(['5 minutes', '35 minutes', '45 minutes', '55 minutes', '70 minutes', '80 minutes', '1½ hours', '2 hours', '2½ hours', '3½ hours'])
})

it('lets the host choose between three lengths, each with its points and its time', () => {
  for (const part of ['The race times are a guess', 'Short 65 points 80 minutes', 'Normal 75 points 2 hours', 'Long 85 points 2½ hours', 'First to 75 points calls the last lap, after about 16 rounds. From round 16 the flag comes closer by itself.', 'A running start']) expect(words(page(true))).toContain(part)
  expect(page(true)).toMatch(/type="radio"[^>]*checked=""[^>]*\/><span[^>]*>Normal/)
  expect(page(true)).toMatch(/role="switch"[^>]*checked=""/)
  expect(page(true, false)).not.toMatch(/role="switch"[^>]*checked=""/)
})

it('warns a table that means to sit for hours, and nobody else', () => {
  const lobby = (minutes: number) => words(renderToStaticMarkup(<RaceChoice state={state([player()], { phase: 'lobby', race: race({ choices: [{ ...choices[1], minutes }] }) })} hosting />))
  expect(lobby(200)).toContain('this one has to end within six hours')
  expect(lobby(120)).not.toContain('six hours')
})

it('tells a guest what the host has chosen, without a way to change it', () => {
  for (const part of ['A normal game, about 2 hours.', 'two small things that already pay']) expect(words(page(false))).toContain(part)
  expect(words(page(false, false))).toContain('a job and nothing else')
  expect(page(false)).not.toContain('<input')
})

it('is not there once the server has nothing to say about it', () => {
  expect(renderToStaticMarkup(<RaceChoice state={state([player()], { race: race() })} hosting />)).toBe('')
})
