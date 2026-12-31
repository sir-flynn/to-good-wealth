import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { mount } from '../../ui/logic/testMount'
import { director } from '../camera/director'
import { heed, stayHere, useAway, visit } from './away'
import { SeeWhere } from './SeeWhere'
import { setOff } from './setOff'

const barn = { id: 'barn', name: 'The barn', where: 'Somewhere', told: '', credits: [], extracts: [] }
const start = useAway.getInitialState()
/** The server's picture of a store is its first, so that is what is changed. */
const shown = (placeId: string, away: Partial<typeof start>) => {
  Object.assign(start, away)
  return renderToStaticMarkup(<SeeWhere placeId={placeId} />)
}
afterEach(() => { Object.assign(start, { destinations: [], place: null, getting: null, needed: null }) })

it('is offered only for a place that is there', () => {
  expect(shown('barn', { destinations: [] })).toBe('')
  expect(shown('mill', { destinations: [barn] })).toBe('')
  expect(shown('barn', { destinations: [barn] })).toContain('See where it is')
})

it('is not offered to somebody who is away already', () => {
  expect(shown('barn', { destinations: [barn], place: barn })).toBe('')
})

it('has the place made ready, and leaves the camera at the board until it is', () => {
  useAway.setState({ destinations: [barn] })
  const closed = vi.fn()
  const seen = mount(SeeWhere)
  const button = seen.render({ placeId: 'barn', onGo: closed }) as ReactElement<{ onClick(): void }>
  button.props.onClick()
  expect(closed).toHaveBeenCalledOnce()
  expect(useAway.getState()).toMatchObject({ getting: barn, folded: false })
  expect(director.visit).toBeNull()
  seen.unmount()
  stayHere()
  useAway.setState({ destinations: [] })
})

it('is not offered while the table waits on them, wherever it stands', () => {
  expect(shown('barn', { destinations: [barn], needed: 'table' })).toBe('')
})

it('leaves nothing waiting that would take the camera later, once they have answered', () => {
  useAway.setState({ destinations: [barn] })
  heed('table')
  expect(useAway.getState().needed).toBe('table')
  visit('barn')
  heed(null)
  expect(useAway.getState().getting).toBeNull()
  visit('barn')
  expect(useAway.getState().getting).toBe(barn)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  void setOff('barn')
  expect(director.visit?.subject).toEqual({ kind: 'place', placeId: 'barn' })
  heed('table')
  expect(director.visit).toBeNull()
  heed(null)
  stayHere()
  useAway.setState({ folded: false })
  vi.unstubAllGlobals()
})

it('is not offered again while that very place is being made ready', () => {
  expect(shown('barn', { destinations: [barn], getting: barn })).toBe('')
})
