import { expect, it } from 'vitest'
import { offerCopy } from './cardCopy'
import { dreamJustWon } from './closing'
import { rollHint } from './hints'
import { takenCopy } from './takenCopy'
import { card, player, state } from './testState'

const encore = { rounds: 0 }

it('promises no points once the result is known and the table plays on', () => {
  const me = player({ ring: 'outer', dreamTurn: 1, stamps: Array.from({ length: 30 }, (_, i) => ({ name: `${i}` })) })
  const visit = card({ kind: 'visit', cost: 100, place: { id: 'nice', lat: 0, lng: 0, name: 'Somewhere nice', category: 'restaurant' } })
  const won = card({ kind: 'dream', taken: true })
  const said = (now = {}) => [rollHint(me, state([me], now)), offerCopy(visit, me, state([me], now)).reward, takenCopy(won, me, 'encore' in now)].join(' ')
  expect(said()).toContain('points')
  expect(said({ encore })).not.toMatch(/points|still count/)
})

it('does not tell anybody again of a dream from before the result', () => {
  const [me, bea] = [player(), player({ id: 'bea', name: 'Bea', dreamTurn: 20 })]
  const score = { playerId: 'bea', name: 'Bea', freedom: 20, dream: 60, dreamTurn: 20, stamps: 0, reputation: 0, total: 80 }
  const result = { winnerIds: ['bea'], scores: [score], decided: 'dream' as const, loose: [], epilogues: [] }
  expect(dreamJustWon(state([me, bea], { turnNo: 21, encore, result }), me, [])).toBeUndefined()
  expect(dreamJustWon(state([me, bea], { turnNo: 21, encore, result: { ...result, scores: [{ ...score, dreamTurn: 0 }] } }), me, [])).toBe(bea)
})
