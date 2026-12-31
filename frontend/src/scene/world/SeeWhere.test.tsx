import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { mount } from '../../ui/logic/testMount'
import { director } from '../camera/director'
import { heed, useAway } from './away'
import { SeeWhere } from './SeeWhere'
import { setOff } from './setOff'

const barn = { id: 'barn', name: 'The barn', where: 'Somewhere', told: '', credits: [], extracts: [] }
const start = useAway.getInitialState()
/** The server's picture of a store is its first, so that is what is changed. */
const shown = (placeId: string, away: Partial<typeof start>) => {
  Object.assign(start, away)
  return renderToStaticMarkup(<SeeWhere placeId={placeId} />)
}
afterEach(() => { Object.assign(start, { destinations: [], place: null, needed: null }) })

it('is offered only for a place that is there', () => {
  expect(shown('barn', { destinations: [] })).toBe('')
  expect(shown('mill', { destinations: [barn] })).toBe('')
  expect(shown('barn', { destinations: [barn] })).toContain('See where it is')
})

it('is not offered to somebody who is away already', () => {
  expect(shown('barn', { destinations: [barn], place: barn })).toBe('')
})

it('sets off as every journey does, so that they are brought home when others need them', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  useAway.setState({ destinations: [barn] })
  const closed = vi.fn()
  const seen = mount(SeeWhere)
  const button = seen.render({ placeId: 'barn', onGo: closed }) as ReactElement<{ onClick(): void }>
  button.props.onClick()
  expect(closed).toHaveBeenCalledOnce()
  expect(useAway.getState().folded).toBe(true)
  expect(director.visit).toMatchObject({ subject: { kind: 'place', placeId: 'barn' }, why: 'asked' })
  director.leave('place')
  seen.unmount()
  useAway.setState({ destinations: [], folded: false })
  vi.unstubAllGlobals()
})

it('is not offered while the table waits on them, wherever it stands', () => {
  expect(shown('barn', { destinations: [barn], needed: 'table' })).toBe('')
})

it('leaves nothing waiting that would take the camera later, once they have answered', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  heed('table')
  expect(useAway.getState().needed).toBe('table')
  void setOff('barn')
  heed(null)
  expect(director.visit).toBeNull()
  void setOff('barn')
  expect(director.visit?.subject).toEqual({ kind: 'place', placeId: 'barn' })
  heed('table')
  expect(director.visit).toBeNull()
  heed(null)
  useAway.setState({ folded: false })
  vi.unstubAllGlobals()
})
