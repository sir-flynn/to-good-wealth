import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Away } from './away'
import { Panels } from './WorldPanels'

const GLENEAGLES = { id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Perthshire, Scotland', told: 'Modelled from maps. Not approved by the hotel.', credits: [{ title: 'Land', licence: 'OGL v3', terms: '', address: '', wording: 'Contains public land data' }], extracts: [] }
const render = (state: Partial<Away>) =>
  renderToString(<Panels destinations={[]} choosing={false} place={null} stage={null} waiting={false} slow={false} problem={null} needed={false} {...state} />)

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

it('says what is happening on the way, and offers the way home until it has been taken', () => {
  const at = (stage: 'turning' | 'out' | 'there' | 'home', waiting = false) => render({ destinations: [GLENEAGLES], place: GLENEAGLES, stage, waiting })
  expect(at('turning', true)).toContain('Finding Gleneagles on the map')
  expect(at('out')).toContain('Flying to Gleneagles')
  expect(at('out')).toContain('Back to the board')
  expect(at('there')).toContain('Contains public land data')
  expect(at('home')).toContain('Flying home to your game')
  expect(at('home')).not.toContain('Back to the board')
})

it('says so when a place takes too long to find, and that they can go back', () => {
  const waiting = (slow: boolean) => render({ destinations: [GLENEAGLES], place: GLENEAGLES, stage: 'turning', waiting: true, slow })
  expect(waiting(false)).not.toContain('longer than it should')
  expect(waiting(true)).toContain('This is taking longer than it should. You can go back')
  expect(waiting(true)).toContain('Back to the board')
})

it('tells a player when a place could not be reached', () => {
  expect(render({ destinations: [GLENEAGLES], problem: 'Gleneagles could not be reached just now.' })).toContain('could not be reached')
})
