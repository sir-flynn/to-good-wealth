import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { choosingExample, tooFewExample } from '../../net/choosing.example'
import type { Choosing, Mine, Player, Result } from '../../net/protocol'
import { useGame } from '../../net/store'
import { player, score, state } from '../logic/testState'
import { HowYouChose } from './HowYouChose'
import { WinScreen } from './WinScreen'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const me = player()
const bea = player({ id: 'bea', name: 'Bea' })
const over = (patch: Partial<Result> = {}, players: Player[] = [me, bea]) => state(players, {
  phase: 'over', winnerId: 'bea', winner: { name: 'Bea', dreamId: 'starbonne', stamps: [], points: 45 },
  result: { winnerIds: ['bea'], scores: [score('bea', 'Bea'), score('me', 'Marlowe'), score('cal', 'Cal')], decided: 'dream', loose: [], epilogues: [], places: [{ playerId: 'bea', place: 1, by: 'dream' }], ...patch },
})
const words = (node: React.ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
function page(chose?: Choosing, now = over()) {
  Object.assign(useGame.getInitialState(), { mine: chose ? ({ chose } as Mine) : null }) // which is what rendering to a string reads
  return words(<HowYouChose state={now} myId="me" />)
}

it('says how well somebody chose, with the best, the worst, the clues and the luck', () => {
  const said = page(choosingExample)
  for (const part of [
    '74 out of 100, from 17 choices', 'On these choices, luck was against you by about two paydays.', 'you spotted 7 of 9.',
    'Round 9 Row of garages. You bought it. Good decision, bad luck.', 'Round 4 Biscuit Coin. You said yes without a check. You got away with that one.',
    'It is no part of the points.', 'Show my score to the table',
  ]) expect(said).toContain(part)
  expect(said.indexOf('Row of garages')).toBeLessThan(said.indexOf('Biscuit Coin'))
})

it('gives no score for too few choices, and offers nothing to show', () => {
  const said = page(tooFewExample)
  expect(said).toContain('Too few to score. 3 choices counted, and it takes 10.')
  expect(said).toContain('Your best choices')
  expect(said).not.toMatch(/Worst|Show my score|out of 100/)
  expect(page({ ...tooFewExample, judged: 0, best: [] })).toContain('No choices counted')
  expect(page({ ...tooFewExample, judged: 0, best: [] })).not.toContain('Your best')
})

it('counts a score of nothing as a score', () => {
  expect(page({ ...choosingExample, score: 0 })).toContain('0 out of 100')
  expect(page({ ...choosingExample, score: 0 })).toContain('Show my score')
})

it('tells the table a score and nothing else, and says who showed it but never who did not', () => {
  const said = page(undefined, over({ shown: [{ playerId: 'bea', score: 81 }, { playerId: 'cal', score: 40 }] })) // Cal has left since
  expect(said).toContain('How well they chose')
  expect(said).toMatch(/Bea 81 Cal 40/)
  expect(said).not.toContain('Marlowe')
  expect(page(choosingExample, over({ shown: [{ playerId: 'bea', score: 81 }] }))).not.toMatch(/not shown|has not/)
})

it('offers to show it once, and only with somebody there to see', () => {
  const shown = page(choosingExample, over({ shown: [{ playerId: 'me', score: 74 }] }))
  expect(shown).toContain('The table can see your score')
  expect(shown).toContain('You 74')
  expect(shown).not.toContain('Show my score')
  expect(page(choosingExample, over({}, [me, { ...bea, bot: true }]))).not.toContain('Show my score')
  expect(page(choosingExample, over({}, [me]))).not.toContain('Show my score')
})

it('is nowhere without a report, and not in the finale', () => {
  expect(page()).toBe('')
  page(choosingExample)
  expect(words(<WinScreen state={over()} myId="me" />)).toContain('74 out of 100')
  expect(words(<WinScreen state={over({ watching: ['me'] })} myId="me" />)).not.toContain('out of 100')
})
