import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Away } from './away'
import { Panels } from './WorldPanels'

const GLENEAGLES = { id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Perthshire, Scotland', told: 'Modelled from maps. Not approved by the hotel.', credits: [{ title: 'Land', licence: 'OGL v3', terms: 'https://licence.example', address: 'https://source.example', wording: 'Contains public land data' }], extracts: [] }
const turn = vi.hoisted(() => ({ mine: false }))
vi.mock('../../net/store', async (original) => ({ ...await original<object>(), useMyMove: () => turn.mine }))
const render = (state: Partial<Away>) =>
  renderToString(<Panels destinations={[]} choosing={false} getting={null} ready={false} wish={null} place={null} stage={null} problem={null} needed={false} {...state} />)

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
  const page = render({ destinations: [GLENEAGLES], choosing: true, needed: true })
  expect(page).toMatch(/aria-disabled="true"[^>]*>Fly there/)
  expect(page).toContain('answer that first')
})

const at = (stage: 'turning' | 'out' | 'there' | 'home') => render({ destinations: [GLENEAGLES], place: GLENEAGLES, stage })

it('says that a place is being made ready, and lets them stay after all', () => {
  const page = render({ destinations: [GLENEAGLES], getting: GLENEAGLES })
  expect(page).toContain('Getting Gleneagles ready')
  expect(page).toContain('Stay here')
  expect(render({ destinations: [GLENEAGLES], getting: GLENEAGLES, ready: true })).toContain('Gleneagles is ready')
})

it('says what is happening on the way, and offers the way home until it has been taken', () => {
  expect(at('turning')).toContain('Setting off for Gleneagles')
  expect(at('out')).toContain('Flying to Gleneagles')
  expect(at('out')).toContain('Back to the board')
  expect(at('there')).toContain('Contains public land data')
  expect(at('home')).toContain('Flying home to your game')
  expect(at('home')).not.toContain('Back to the board')
})

it('has a button that hurries, for those without a keyboard', () => {
  expect(at('home')).toContain('Skip to the board')
  expect(at('there')).not.toContain('Take your turn')
  turn.mine = true
  expect(at('there')).toContain('Take your turn')
  expect(at('there')).toContain('Back to the board') // for those who would rather see the way
  turn.mine = false
})

it('credits every source with a way to it and to its licence, in the list as well as on the way', () => {
  for (const page of [render({ destinations: [GLENEAGLES], choosing: true }), at('out'), at('there')]) {
    expect(page).toContain('Contains public land data')
    expect(page).toMatch(/<a href="https:\/\/source\.example"[^>]*>Land<\/a>/)
    expect(page).toMatch(/<a href="https:\/\/licence\.example"[^>]*>OGL v3<\/a>/)
  }
})

it('tells a player when a place could not be reached', () => {
  expect(render({ destinations: [GLENEAGLES], problem: 'Gleneagles could not be reached just now.' })).toContain('could not be reached')
})
