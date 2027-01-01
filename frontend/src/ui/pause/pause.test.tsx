import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import { player, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { Cards } from '../table/stages/dealt'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

it('asks above the part of a move that scrolls, where nobody can have scrolled past it', () => {
  const me = player()
  const now = state([me, player({ id: 'bea', name: 'Bea' })], { phase: 'roll', pause: { byId: 'bea', agreed: ['bea'], on: false, until: 60_000 } })
  const page = renderToStaticMarkup(<ActionPanel state={now} me={me} moving={false} />)
  const question = page.indexOf('Bea asks to pause the game.')
  expect(question).toBeGreaterThan(-1)
  expect(question).toBeLessThan(page.search(/class="[^"]*content/))
})
