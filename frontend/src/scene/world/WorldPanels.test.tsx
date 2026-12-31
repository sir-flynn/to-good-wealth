import type { ComponentProps } from 'react'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { afterEach, expect, it } from 'vitest'
import { useGame } from '../../net/store'
import { player, state } from '../../ui/logic/testState'
import type { Stage } from '../../world'
import { useBoard } from '../store'
import { useGuide } from '../town/guide'
import { useAway } from './away'
import { STILLS } from './stills'
import { NOT_CONNECTED } from './words'
import { Panels, WorldPanels } from './WorldPanels'

const hotel = { id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Scotland', told: 'Modelled from maps.', credits: [], extracts: [] }
const guide = useGuide.getInitialState()
const [away, game] = [useAway.getInitialState(), useGame.getInitialState()]
const before = [{ ...away }, { ...game }]
afterEach(() => {
  Object.assign(away, before[0])
  Object.assign(game, before[1])
})

/** The server's picture of a store is its first, so that is what is changed. */
const show = (status: 'open' | 'reconnecting', stage: Stage) => {
  Object.assign(game, { status, state: state([player()]), myId: 'me' })
  Object.assign(away, { place: hotel, stage })
  return renderToStaticMarkup(<WorldPanels playing />)
}

it('says that the connection is lost, though the table and its notices are out of sight', () => {
  expect(show('open', 'there')).not.toContain('Connection lost')
  expect(show('reconnecting', 'there')).toContain('Connection lost')
})

it('says that the game is not connected with a place for as long as it is in view, there and on the way', () => {
  for (const stage of ['out', 'there', 'home', 'over'] as const) expect(show('open', stage)).toContain(NOT_CONNECTED)
  expect(show('open', 'turning')).not.toContain(NOT_CONNECTED)
})

const GLENEAGLES = { id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Perthshire, Scotland', told: 'Modelled from maps. Not approved by the hotel.', credits: [{ title: 'Land', licence: 'OGL v3', terms: '', address: '', wording: 'Contains public land data' }], extracts: [] }
const render = (state: Partial<ComponentProps<typeof Panels>>) =>
  renderToString(<Panels destinations={[]} choosing={false} place={null} stage={null} waiting={false} problem={null} still={null} globe={[]} playing way="fly" door={(state.destinations ?? []).length > 0} needed={null} offer={null} {...state} />)

it('says nothing at all where there is nowhere to go', () => {
  expect(render({})).toBe('')
})

it('has a button for those who cannot press the globe', () => {
  expect(render({ destinations: [GLENEAGLES] })).toContain('Look round the world')
})

it('lists each place with where it is, how true it is, and a way there', () => {
  const page = render({ destinations: [GLENEAGLES], choosing: true })
  for (const words of ['Gleneagles', 'Perthshire, Scotland', 'Not approved by the hotel.', 'Fly there']) expect(page).toContain(words)
  expect(page).not.toMatch(/aria-disabled="true"[^>]*>Fly there/)
})

it('lets nobody leave while the table waits for them', () => {
  const page = render({ destinations: [GLENEAGLES], choosing: true, needed: 'table' })
  expect(page).toMatch(/aria-disabled="true"[^>]*>Fly there/)
  expect(page).toContain('answer that first')
})

it('says what is happening on the way, and offers the way home until it has been taken', () => {
  const at = (stage: 'turning' | 'out' | 'there' | 'home', waiting = false) => render({ destinations: [GLENEAGLES], place: GLENEAGLES, stage, waiting })
  expect(at('turning', true)).toContain('Finding Gleneagles on the map')
  expect(at('out')).toContain('Flying to Gleneagles')
  expect(at('out')).toContain('Back to the board')
  expect(at('there')).toContain('Contains public land data')
  expect(at('home')).toContain('Flying home to your game')
  expect(at('home')).not.toContain('Back to the board')
})

it('tells a player when a place could not be reached', () => {
  expect(render({ destinations: [GLENEAGLES], problem: 'Gleneagles could not be reached just now.' })).toContain('could not be reached')
})

it('shows one button at a time in the one spot, which names no dream', () => {
  const board = useBoard.getInitialState()
  const offer = { id: GLENEAGLES.id, name: GLENEAGLES.name, dream: true, again: false }
  const buttons = (state: Parameters<typeof render>[0]) => render({ destinations: [GLENEAGLES], ...state }).match(/See [^<]+(?=<\/button>)/g)
  expect(buttons({ offer })).toEqual(['See your dream'])
  expect(buttons({ offer: { ...offer, dream: false } })?.join()).toMatch(/^See where .*Gleneagles.* is$/)
  Object.assign(board, { viewing: { dreamId: GLENEAGLES.id, plot: 0 } })
  Object.assign(away, { destinations: [GLENEAGLES] })
  try {
    expect(buttons({ offer })).toEqual(['See where it is'])
    expect(buttons({ offer: { ...offer, again: true }, playing: false })).toEqual(['See your dream once more'])
    expect(buttons({ offer, problem: 'It could not be reached.' })).toBeNull()
    guide.at = 'me'
    expect(buttons({ offer })).toBeNull() // at a town there is only the way back
    guide.at = null
  } finally {
    Object.assign(board, { viewing: null })
  }
})

it('announces a still in a place that was there before it', () => {
  expect(render({ way: 'still' })).toMatch(/^<p role="status"[^>]*><\/p>$/)
  expect(render({ way: 'still', still: STILLS[0] })).toContain('Here is a picture of')
})
