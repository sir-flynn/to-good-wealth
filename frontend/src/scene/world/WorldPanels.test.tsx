import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it } from 'vitest'
import { useGame } from '../../net/store'
import { player, state } from '../../ui/logic/testState'
import type { Stage } from '../../world'
import { useAway } from './away'
import { NOT_CONNECTED } from './words'
import { WorldPanels } from './WorldPanels'

const hotel = { id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Scotland', told: 'Modelled from maps.', credits: [], extracts: [] }
const [away, game] = [useAway.getInitialState(), useGame.getInitialState()]
const before = [{ ...away }, { ...game }]
afterEach(() => {
  Object.assign(away, before[0])
  Object.assign(game, before[1])
})

/** The server's picture of a store is its first, so that is what is changed. */
const show = (status: 'open' | 'reconnecting', stage: Stage) => {
  Object.assign(game, { status, state: state([player()]), myId: 'me' })
  Object.assign(away, { place: hotel, stage })
  return renderToStaticMarkup(<WorldPanels playing />)
}

it('says that the connection is lost, though the table and its notices are out of sight', () => {
  expect(show('open', 'there')).not.toContain('Connection lost')
  expect(show('reconnecting', 'there')).toContain('Connection lost')
})

it('says that the game is not connected with a place for as long as it is in view, there and on the way', () => {
  for (const stage of ['out', 'there', 'home', 'over'] as const) expect(show('open', stage)).toContain(NOT_CONNECTED)
  expect(show('open', 'turning')).not.toContain(NOT_CONNECTED)
})
