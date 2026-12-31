import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { useSettings } from '../../settings/store'
import { player, state } from '../logic/testState'
import { PlayersStrip } from './PlayersStrip'
import { TurnButton } from './TurnButton'

const me = player()
const bea = player({ id: 'bea', name: 'Bea' })
const strip = (turnId: string) => renderToStaticMarkup(<PlayersStrip state={state([me, bea], { turnId })} myId="me" />)
const button = (turnId: string) => renderToStaticMarkup(<TurnButton state={state([me, bea], { turnId })} myId="me" open={() => {}} />)

it('marks whoever has the turn with more than a colour, and your own turn apart', () => {
  expect(strip('bea')).toMatch(/aria-current.*<svg.*Their turn/)
  expect(strip('bea')).not.toMatch(/_mine_/)
  expect(strip('me')).toMatch(/_mine_.*aria-current.*Your turn/)
  expect(strip('gone')).not.toContain('aria-current')
})

it('says the same on the button of a phone', () => {
  expect(button('bea')).toContain('aria-label="Bea&#x27;s turn, 2 players"')
  expect(button('bea')).not.toMatch(/_mine_/)
  expect(button('me')).toMatch(/_mine_.*aria-label="Your turn, 2 players"/)
})

it('moves as the turn passes, unless motion is reduced', () => {
  const begun = useSettings.getInitialState()
  expect(strip('me') + button('me')).toMatch(/_passing_.*_passing_/)
  begun.reducedMotion = true
  try { expect(strip('me') + button('me')).not.toContain('_passing_') } finally { begun.reducedMotion = false }
})
