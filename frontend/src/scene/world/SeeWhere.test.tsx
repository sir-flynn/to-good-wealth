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
afterEach(() => { Object.assign(start, { destinations: [], place: null, getting: null, ready: null, needed: null }) })

it('is offered only for a place that is there', () => {
  expect(shown('barn', { destinations: [] })).toBe('')
  expect(shown('mill', { destinations: [barn] })).toBe('')
  expect(shown('barn', { destinations: [barn] })).toMatch(/Fly there.*See the real place/)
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

it.each([['table', 'the table needs you'], ['cut off', 'no connection']] as const)('cannot be pressed while they are wanted, and says why: %s', (needed, why) => {
  const page = shown('barn', { destinations: [barn], needed })
  expect(page).toContain('aria-disabled="true"')
  expect(page).toContain(why)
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

it('says how far the place it was pressed for has got, in the same spot, and nothing of any other', () => {
  const mill = { ...barn, id: 'mill' }
  const says = (away: Partial<typeof start>) => shown('barn', { destinations: [barn, mill], ready: null, ...away })
  expect(says({ getting: barn })).toMatch(/data-state="making".*Getting it ready/)
  expect(says({ getting: barn, ready: 'barn' })).toMatch(/data-state="ready".*Ready to fly/)
  expect(says({ getting: mill, ready: 'mill' })).toMatch(/data-state="open".*Fly there/)
})

it('is taken back by a second press', () => {
  useAway.setState({ destinations: [barn], getting: null })
  const seen = mount(SeeWhere)
  const press = () => (seen.render({ placeId: 'barn' }) as ReactElement<{ onClick(): void }>).props.onClick()
  press()
  expect(useAway.getState().getting).toBe(barn)
  press()
  expect(useAway.getState().getting).toBeNull()
  seen.unmount()
  useAway.setState({ destinations: [] })
})
