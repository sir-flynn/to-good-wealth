import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import type { Dream } from '../net/protocol'
import { useAway } from '../scene/world/away'
import { lookAlone, useBoard } from '../scene/store'
import { Alone } from './dreams/Alone'
import { ChosenDream } from './dreams/ChosenDream'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const dream = { id: 'lake-cabin', name: 'The cabin on the lake', location: 'Montana', blurb: 'A dock.', value: 1, price: 1, stamps: 3, lat: 0, lng: 0 } as Dream
const start = useAway.getInitialState()
const chosen = () => renderToStaticMarkup(<ChosenDream dream={dream} others={[]} onSurprise={() => {}} />)
const alone = () => renderToStaticMarkup(<Alone dream={dream} />)
afterEach(() => { Object.assign(start, { destinations: [] }); lookAlone(false) })

it('offers a close look at every dream, and the real place only where that has been built', () => {
  expect(chosen()).toContain('Look closely')
  expect(chosen() + alone()).not.toContain('See the real place')
  Object.assign(start, { destinations: [{ id: 'lake-cabin', name: 'The cabin', where: '', told: '', credits: [], extracts: [] }] })
  expect(chosen()).toContain('See the real place')
  expect(alone()).toContain('See the real place')
  const way = (page: string) => page.match(/data-way-in="(\w+)"/)?.[1]
  expect(way(alone())).not.toBe(way(chosen())) // the keyboard comes home to the one that is in reach
})

it('says whose model it is and how to get back', () => {
  expect(alone()).toContain('The cabin on the lake')
  expect(alone()).toContain('Back to your choices')
})

it('has the camera find its own place again each time the panels fold or come back, and only then', () => {
  const { recentred } = useBoard.getState()
  lookAlone(false)
  expect(useBoard.getState().recentred).toBe(recentred)
  lookAlone(true)
  lookAlone(true)
  expect(useBoard.getState()).toMatchObject({ alone: true, recentred: recentred + 1 })
})
