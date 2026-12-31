import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { coach, useGuide, visitTown } from '../../scene/town/guide'
import { useGame } from '../../net/store'
import { player } from '../logic/testState'
import { TownBar } from './TownBar'
import { VisitTown, WhyNoVisits } from './VisitTown'

vi.hoisted(() => {
  globalThis.matchMedia = ((asked: string) => ({ matches: asked.includes('960px'), /* a laptop */ addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim()
const me = player({ id: 'me', name: 'Ada' })
const bea = player({ id: 'bea', name: 'Bea' })
const line = (status: 'open' | 'reconnecting') => Object.assign(useGame.getInitialState(), { status })
line('open')
const bar = (guide: Partial<ReturnType<typeof useGuide.getState>>) => {
  // drawn as text, a store is as it was at first
  Object.assign(useGuide.getInitialState(), { open: true, at: null, asked: false, hint: false, missed: null, out: false, refused: null, toCome: false, wish: null, failed: null, ...guide })
  return words(<TownBar players={[me, bea]} myId="me" />)
}
afterEach(() => {
  coach.current = null
  bar({})
  line('open')
})

it('offers one\'s own town, once there are towns', () => {
  expect(bar({ open: false })).toBe('')
  expect(words(<VisitTown player={bea} mine={false} />)).toBe('')
  expect(bar({})).toBe('Your town')
  expect(words(<VisitTown player={bea} mine={false} />)).toBe("Visit Bea's town")
})

it('offers one\'s own town before there are any, where they come when somebody asks', () => {
  expect(bar({ open: false, toCome: true })).toBe('Your town')
  expect(words(<VisitTown player={bea} mine={false} />)).toBe("Visit Bea's town")
  expect(bar({ open: false, toCome: true, wish: { playerId: 'me', block: null } })).toBe('It is on its way')
  expect(bar({ open: false, toCome: true, missed: { playerId: 'me', block: 1 } })).toBe('See what has changed')
})

it('says where the camera is, and how to look round for somebody who asked to go', () => {
  expect(bar({ at: 'bea' })).toBe("Bea's town Back to the board")
  expect(bar({ at: 'me', asked: true })).toBe('Your town Drag to look round, and scroll or pinch to come closer. The arrow keys, + and − do the same. Back to the board')
  expect(bar({ hint: true })).toBe('Pinch or scroll to look closer. This is your town. Your town')
  expect(bar({ missed: { playerId: 'me', block: 2 } })).toBe('See what has changed')
})

it('says why nobody can go just now, on buttons that can still be found', () => {
  const refused = 'Answer your card first.'
  expect(bar({ refused })).toBe('Answer your card first. Your town')
  expect(bar({ refused, missed: { playerId: 'me', block: 2 } })).toBe('Answer your card first. See what has changed')
  expect(bar({ refused, at: 'bea', asked: true })).not.toContain(refused) // they are there, and can come back
  const drawn = (node: ReactNode) => renderToStaticMarkup(node)
  Object.assign(useGuide.getInitialState(), { at: null, asked: false, missed: null, refused })
  for (const [button, why] of [[<TownBar players={[me, bea]} myId="me" />, null], [<VisitTown player={bea} mine={false} />, <WhyNoVisits />]]) {
    const page = drawn(<>{why}{button}</>)
    const [, id] = /<button[^>]*aria-disabled="true"[^>]*aria-describedby="([^"]+)"/.exec(page)!
    expect(page).toMatch(new RegExp(`id="${id}"[^>]*>[^<]*${refused}`))
  }
  Object.assign(useGuide.getInitialState(), { refused: null })
  expect(drawn(<><WhyNoVisits /><VisitTown player={bea} mine={false} /></>)).not.toMatch(/aria-|<p/)
})

it('says that the towns could not be fetched, and offers to try again', () => {
  const failed = { playerId: 'bea', block: null }
  expect(bar({ open: false, toCome: true, failed })).toBe('The towns could not be fetched. Try again')
  expect(bar({ open: false, toCome: true, failed, wish: failed })).toBe('It is on its way')
  expect(bar({ failed })).toBe('Your town') // they have come since
})

it.each([['with towns', { open: true }], ['before there are any', { open: false, toCome: true }]])('cannot be used while the connection is lost, and says why, %s', (_, guide) => {
  line('reconnecting')
  expect(bar(guide)).toBe('The connection is lost. Your town')
  expect(renderToStaticMarkup(<TownBar players={[me, bea]} myId="me" />)).toMatch(/<button[^>]*aria-disabled="true"[^>]*aria-describedby/)
  expect(renderToStaticMarkup(<VisitTown player={bea} mine={false} />)).toContain('aria-disabled="true"')
  expect(words(<WhyNoVisits />)).toContain('The connection is lost.')
  expect(bar({ ...guide, open: true, at: 'me', asked: true })).toContain('Back to the board')
})

it('has one button, whatever it does, so that a keyboard keeps its place', () => {
  for (const guide of [{}, { at: 'me' }, { at: 'bea', asked: true }, { hint: true }, { missed: { playerId: 'me', block: null } }, { refused: 'No.' }, { open: false, toCome: true, failed: { playerId: 'me', block: null } }]) {
    bar(guide)
    expect(renderToStaticMarkup(<TownBar players={[me, bea]} myId="me" />).match(/<button/g)).toHaveLength(1)
  }
})

it('goes nowhere while there is nobody to take them', () => {
  expect(visitTown('bea')).toBe(false)
  coach.current = { go: vi.fn(() => true), home: vi.fn() }
  expect(visitTown('bea', 3)).toBe(true)
  expect(coach.current.go).toHaveBeenCalledWith('bea', 3)
})
