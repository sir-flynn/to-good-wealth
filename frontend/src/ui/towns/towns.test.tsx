import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { coach, useGuide, visitTown } from '../../scene/town/guide'
import { player } from '../logic/testState'
import { TownBar } from './TownBar'
import { VisitTown } from './VisitTown'

vi.hoisted(() => {
  globalThis.matchMedia = ((asked: string) => ({ matches: asked.includes('960px'), /* a laptop */ addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim()
const me = player({ id: 'me', name: 'Ada' })
const bea = player({ id: 'bea', name: 'Bea' })
const bar = (guide: Partial<ReturnType<typeof useGuide.getState>>) => {
  // drawn as text, a store is as it was at first
  Object.assign(useGuide.getInitialState(), { open: true, at: null, asked: false, hint: false, missed: null, ...guide })
  return words(<TownBar players={[me, bea]} myId="me" />)
}
afterEach(() => { coach.current = null })

it('offers one\'s own town, once there are towns', () => {
  expect(bar({ open: false })).toBe('')
  expect(words(<VisitTown player={bea} mine={false} />)).toBe('')
  expect(bar({})).toBe('Your town')
  expect(words(<VisitTown player={bea} mine={false} />)).toBe("Visit Bea's town")
})

it('says where the camera is, and how to look round for somebody who asked to go', () => {
  expect(bar({ at: 'bea' })).toBe("Bea's town")
  expect(bar({ at: 'me', asked: true })).toBe('Your town Drag to look round, and scroll or pinch to come closer. Back to the board')
  expect(bar({ hint: true })).toBe('Pinch or scroll to look closer. This is your town.')
  expect(bar({ missed: { playerId: 'me', block: 2 } })).toBe('See what has changed')
})

it('goes nowhere while there is nobody to take them', () => {
  expect(visitTown('bea')).toBe(false)
  coach.current = { go: vi.fn(() => true), home: vi.fn() }
  expect(visitTown('bea', 3)).toBe(true)
  expect(coach.current.go).toHaveBeenCalledWith('bea', 3)
})
