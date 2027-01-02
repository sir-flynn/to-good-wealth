import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState } from '../../../net/protocol'
import { card, player, state } from '../../logic/testState'
import { Cards } from './dealt'
import { STAGES } from './index'
import type { StageProps } from './props'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const [me, bea] = [player(), player({ id: 'bea', name: 'Bea' })]
const draw = (now: GameState, moment: 'card' | 'letter' | 'sleeping' | 'dream', patch: Partial<StageProps> = {}) => {
  const Stage = STAGES[moment]
  return renderToString(<Stage state={now} me={me} act={() => {}} busy={false} waiting moment="a" onCarryOn={() => {}} buyer={null} legacy={null} question={undefined} {...patch} />).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
}
const boiler = card({ kind: 'bill', title: 'The boiler', body: 'It has opinions.', cost: 650 })

it('has what a card is called while the rest of it is on its way, and then the card itself', async () => {
  const [mine, theirs] = [state([me, bea], { card: boiler }), state([me, bea], { card: { ...boiler, kind: 'caller' }, turnId: 'bea', waiting: ['bea'] })]
  expect(draw(mine, 'card')).toContain('The boiler The rest of it is on its way.')
  expect(draw(mine, 'card')).not.toContain('It has opinions.')
  expect(draw(theirs, 'card')).toContain("Bea's card")
  expect(draw(theirs, 'card')).not.toMatch(/boiler|opinions/)
  expect(draw(mine, 'sleeping', { question: { title: 'The sums do not work', body: '', answers: [], costs: [] } as never })).toContain('The sums do not work')
  expect(draw(mine, 'dream', { buyer: bea })).toContain('There is news for you')
  await Cards.fetch()
  expect(draw(mine, 'card')).toMatch(/The boiler.*It has opinions.*£650.*Carry on/)
})
