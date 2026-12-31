import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it } from 'vitest'
import { heed, stayHere, useAway, visit } from './away'
import { SeeWhere } from './SeeWhere'

const barn = { id: 'barn', name: 'The barn', where: 'Somewhere', told: '', credits: [], extracts: [] }
const start = useAway.getInitialState()
/** The server's picture of a store is its first, so that is what is changed. */
const shown = (placeId: string, away: Partial<typeof start>) => {
  Object.assign(start, away)
  return renderToStaticMarkup(<SeeWhere placeId={placeId} />)
}
afterEach(() => { Object.assign(start, { destinations: [], place: null, getting: null, needed: false }) })

it('is offered only for a place that is there', () => {
  expect(shown('barn', { destinations: [] })).toBe('')
  expect(shown('mill', { destinations: [barn] })).toBe('')
  expect(shown('barn', { destinations: [barn] })).toContain('See where it is')
})

it('is not offered to somebody who is away already', () => {
  expect(shown('barn', { destinations: [barn], place: barn })).toBe('')
})

it('is not offered while the table waits on them, wherever it stands', () => {
  expect(shown('barn', { destinations: [barn], needed: true })).toBe('')
})

it('leaves nothing waiting that would take the camera later, once they have answered', () => {
  useAway.setState({ destinations: [barn] })
  heed(true)
  visit('barn')
  heed(false)
  expect(useAway.getState().getting).toBeNull()
  visit('barn')
  expect(useAway.getState().getting).toBe(barn)
  stayHere()
})

it('is not offered again while that very place is being made ready', () => {
  expect(shown('barn', { destinations: [barn], getting: barn })).toBe('')
})
