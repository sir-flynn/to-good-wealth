import type { ComponentProps } from 'react'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { useGame } from '../../net/store'
import { player, state } from '../../ui/logic/testState'
import type { Stage } from '../../world'
import { useBoard } from '../store'
import { useGuide } from '../town/guide'
import { useAway } from './away'
import { STILLS } from './stills'
import { NOT_CONNECTED } from './words'
import { Panels, WorldPanels } from './WorldPanels'

const on = vi.hoisted(() => {
  const on = { laptop: true }
  globalThis.matchMedia = ((asked: string) => ({ get matches() { return on.laptop && asked.includes('960px') }, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
  return on
})
vi.mock('virtual:world-there', () => ({ default: { fine: false, light: false, trial: false } })) // the same with and without maps on this machine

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

it('has nothing over the picture but the name of the place and the way home, whose maps ever they are', () => {
  for (const stage of ['turning', 'out', 'there', 'home', 'over'] as const) {
    const page = show('open', stage)
    expect(page).not.toMatch(/not connected with|modelled from|credit|licen[cs]e|<a |<details/i)
    expect(page.match(/<button/g)).toHaveLength(1)
  }
})

const GLENEAGLES = { id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Perthshire, Scotland', told: 'Modelled from maps. Not approved by the hotel.', credits: [{ title: 'Land', licence: 'OGL v3', terms: 'https://licence.example', address: 'https://source.example', wording: 'Contains public land data' }], extracts: [] }
const turn = vi.hoisted(() => ({ mine: false }))
vi.mock('../../net/store', async (original) => ({ ...await original<object>(), useMyMove: () => turn.mine }))
const render = (state: Partial<ComponentProps<typeof Panels>>) =>
  renderToString(<Panels destinations={[]} choosing={false} getting={null} ready={null} place={null} stage={null} problem={null} still={null} globe={[]} playing way="fly" door={(state.destinations ?? []).length > 0} needed={null} offer={null} {...state} />)

it('says nothing at all where there is nowhere to go', () => {
  expect(render({})).toBe('')
})

it('has a button for those who cannot press the globe', () => {
  expect(render({ destinations: [GLENEAGLES] })).toContain('Look round the world')
})

it('lists each place with where it is, how true it is, and a way there', () => {
  const page = render({ destinations: [GLENEAGLES], choosing: true })
  for (const words of ['Gleneagles', 'Perthshire, Scotland', 'Not approved by the hotel.', 'Fly there']) expect(page).toContain(words)
  expect(page.split('Modelled from maps').length - 1).toBe(1) // said once, and not over again above the credits
  expect(page).not.toMatch(/aria-disabled="true"[^>]*>Fly there/)
})

it('lets nobody leave while the table waits for them', () => {
  const page = render({ destinations: [GLENEAGLES], choosing: true, needed: 'table' })
  expect(page).toMatch(/aria-disabled="true"[^>]*>Fly there/)
  expect(page).toContain('answer that first')
})

const at = (stage: 'turning' | 'out' | 'there' | 'home') => render({ destinations: [GLENEAGLES], place: GLENEAGLES, stage })

it('says that a place is being made ready, and lets them stay after all', () => {
  const page = render({ destinations: [GLENEAGLES], getting: GLENEAGLES })
  expect(page).toContain('Getting Gleneagles ready')
  expect(page).toContain('Stay here')
  expect(render({ destinations: [GLENEAGLES], getting: GLENEAGLES, ready: GLENEAGLES.id })).toContain('Gleneagles is ready')
})

it('says what is happening on the way, and offers the way home until it has been taken', () => {
  expect(at('turning')).toContain('Setting off for Gleneagles')
  expect(at('out')).toContain('Flying to Gleneagles')
  expect(at('out')).toContain('Back to the board')
  expect(at('out')).toContain('Press the picture to be there at once')
  expect(at('there')).toContain('Perthshire, Scotland')
  expect(at('home')).toContain('Flying home to your game')
  expect(at('home')).not.toContain('Back to the board')
})

it('names whoever asks to be seen with their map, all the way and without a press', () => {
  const drawn = (...wordings: string[]) => ({ ...hotel, credits: wordings.map((wording) => ({ wording })) as never })
  const both = drawn('Map data © OpenStreetMap contributors', 'EOxCloudless by EOX IT Services GmbH')
  for (const stage of ['turning', 'out', 'there', 'home'] as const) expect(render({ place: both, stage })).toContain('Maps © OpenStreetMap, EOX and others')
  expect(render({ place: drawn('EOxCloudless by EOX IT Services GmbH'), stage: 'there' })).toContain('Maps © EOX and others')
  expect(render({ place: hotel, stage: 'there' })).not.toContain('Maps ©')
})

it('speaks of the lobby to somebody who set off from there', () => {
  const lobby = { destinations: [GLENEAGLES], lobby: true, playing: false }
  expect(render({ ...lobby, getting: GLENEAGLES })).toContain('Go on choosing meanwhile')
  expect(render({ ...lobby, place: GLENEAGLES, stage: 'there' })).toContain('Back to the lobby')
  expect(render({ ...lobby, place: GLENEAGLES, stage: 'home' })).toContain('Skip to the lobby')
})

it('has a button that hurries, for those without a keyboard', () => {
  expect(at('home')).toContain('Skip to the board')
  expect(at('there')).not.toContain('Take your turn')
  turn.mine = true
  expect(at('there')).toContain('Take your turn')
  expect(at('there')).toContain('Back to the board') // for those who would rather see the way
  turn.mine = false
})

it('has one solid button on the strip: the way home, or the turn when it has come', () => {
  const solid = () => at('there').match(/button-primary[^>]*>[^<]*/g)?.map((button) => button.split('>')[1])
  expect(solid()).toEqual(['Back to the board'])
  turn.mine = true
  expect(solid()).toEqual(['Take your turn'])
  turn.mine = false
  expect(at('home')).not.toContain('button-primary')
})

it('shows the way to the world to everybody while the whole bay is in view, in place of an offer', () => {
  const board = useBoard.getInitialState()
  const offer = { id: GLENEAGLES.id, name: GLENEAGLES.name, dream: true, again: false }
  vi.stubGlobal('innerWidth', 1366)
  vi.stubGlobal('innerHeight', 768)
  Object.assign(board, { cover: { top: 92, right: 0, bottom: 234, left: 0 } })
  try {
    expect(render({ destinations: [GLENEAGLES], offer })).not.toContain('data-shown')
    Object.assign(board, { wide: true })
    expect(render({ destinations: [GLENEAGLES], offer })).not.toContain('data-shown') // the strip has it: ui/table/Edge.tsx
    on.laptop = false
    expect(render({ destinations: [GLENEAGLES], offer })).toMatch(/data-shown[^>]*>Look round the world/)
    expect(render({ destinations: [GLENEAGLES], offer })).not.toContain('See your dream')
  } finally {
    on.laptop = true
    Object.assign(board, { wide: false, cover: null })
    vi.unstubAllGlobals()
  }
})

it('puts a picture over the board as a postcard, or opens it where the board has no room for one', () => {
  const board = useBoard.getInitialState()
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 664)
  on.laptop = false
  try {
    Object.assign(board, { cover: { top: 56, right: 0, bottom: 200, left: 0 } })
    expect(render({ way: 'still', still: STILLS[0] })).toMatch(/<aside[^>]*aria-label="A picture of/)
    Object.assign(board, { cover: { top: 56, right: 0, bottom: 480, left: 0 } })
    expect(render({ way: 'still', still: STILLS[0] })).toMatch(/<dialog[^]*Close the picture/)
  } finally {
    Object.assign(board, { cover: null })
    on.laptop = true
    vi.unstubAllGlobals()
  }
})

it('credits every source of a place in the list, with a way to it and to its licence, and nowhere over the picture', () => {
  const page = render({ destinations: [GLENEAGLES], choosing: true })
  expect(page).toContain('Contains public land data')
  expect(page).toMatch(/<a href="https:\/\/source\.example"[^>]*>Land<\/a>/)
  expect(page).toMatch(/<a href="https:\/\/licence\.example"[^>]*>OGL v3<\/a>/)
  for (const stage of ['turning', 'out', 'there', 'home'] as const) expect(at(stage)).not.toContain('Contains public land data')
})

it('says in the list that the game has nothing to do with a place', () => {
  expect(render({ destinations: [{ ...GLENEAGLES, told: 'Modelled from maps.' }], choosing: true })).toContain(NOT_CONNECTED)
})

it('tells a player when a place could not be reached', () => {
  expect(render({ destinations: [GLENEAGLES], problem: 'Gleneagles could not be reached just now.' })).toContain('could not be reached')
})

it('shows one button at a time in the one spot, which names no dream', () => {
  const board = useBoard.getInitialState()
  const offer = { id: GLENEAGLES.id, name: GLENEAGLES.name, dream: true, again: false }
  const buttons = (state: Parameters<typeof render>[0]) => render({ destinations: [GLENEAGLES], ...state }).match(/See [^<]+(?=<\/span>)/g)
  expect(buttons({ offer })).toEqual(['See your dream'])
  expect(buttons({ offer: { ...offer, dream: false } })?.join()).toMatch(/^See where .*Gleneagles.* is$/)
  Object.assign(board, { viewing: { dreamId: GLENEAGLES.id, plot: 0 } })
  Object.assign(away, { destinations: [GLENEAGLES] })
  try {
    expect(buttons({ offer })).toEqual(['See the real place'])
    expect(buttons({ offer: { ...offer, again: true }, playing: false })).toEqual(['See your dream once more'])
    expect(buttons({ offer, problem: 'It could not be reached.' })).toBeNull()
    expect(buttons({ offer, getting: GLENEAGLES })).toBeNull()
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
