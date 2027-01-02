import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Opened, Result } from '../../net/protocol'
import { finalePages } from '../logic/finale'
import { empireStory } from '../logic/landmarkNews'
import { landmarks, quarters } from '../logic/testEmpire'
import { player, score, state } from '../logic/testState'
import { FinaleContent } from './FinaleContent'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1')
const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const opened: Opened[] = [
  { id: 1, wasId: 'bea', runnerId: 'me', strengths: [{ playerId: 'me', pays: 290_000, money: 200_000 }, { playerId: 'bea', pays: 120_000 }], order: ['bea', 'me'] },
  { id: 2, wasId: 'me', runnerId: 'me', strengths: [{ playerId: 'me', pays: 80_000 }], order: ['me', 'bea'] },
  { id: 3, strengths: [], order: ['me', 'bea'] },
  { id: 4, runnerId: 'bea', strengths: [{ playerId: 'bea', pays: 40_000, money: 40_000 }], order: ['me', 'bea'] },
]
const secret = { kind: 'news' as const, playerId: 'me', text: 'It came out.', change: -10, points: -5 }
const result = (patch: Partial<Result> = {}): Result => ({
  winnerIds: ['me'], decided: 'quarters', loose: [], epilogues: [], quarters: opened,
  scores: [score('me', 'Marlowe', { freedom: 10, dream: 20, quarters: 20, total: 50 }), score('bea', 'Bea', { freedom: 10, dream: 25, quarters: 10, total: 45 })],
  places: [{ playerId: 'me', place: 1, by: 'quarters' }, { playerId: 'bea', place: 2, by: 'dream' }], ...patch,
})
const over = (patch: Partial<Result> = {}) => state([bea, me], { phase: 'over', quarters: quarters(), landmarks: landmarks(), closing: { left: 0 }, result: result(patch) })
const pageOf = (kind: string, patch: Partial<Result> = {}, still = true) => {
  const now = over(patch)
  return words(<FinaleContent page={finalePages(now).find((page) => page.kind === kind)!} state={now} myId="me" still={still} />)
}

it('opens the quarters after the count and before any secret', () => {
  expect(finalePages({ result: result({ loose: [secret] }) }).map(({ kind }) => kind)).toEqual(['day', 'count', 'quarters', 'secret', 'place', 'place'])
  expect(finalePages({ result: result({ quarters: undefined }) }).some(({ kind }) => kind === 'quarters')).toBe(false)
})

it('leaves the quarters out of the count, and adds them one by one until the totals are those of the result', () => {
  expect(pageOf('count')).toMatch(/Bea 35 Marlowe 30/)
  expect(pageOf('count')).not.toContain('quarters')
  const page = finalePages({ result: result() }).find(({ kind }) => kind === 'quarters')
  if (page?.kind !== 'quarters') throw new Error('there is no such page')
  expect(page.tables.map((table) => table.map(({ playerId, total }) => `${playerId} ${total}`).join())).toEqual(['bea 35,me 30', 'bea 35,me 40', 'me 50,bea 35', 'me 50,bea 35', 'me 50,bea 45'])
})

it('gets to what stood before the secrets, where one cost points', () => {
  const page = finalePages({ result: result({ loose: [secret], scores: [score('me', 'Marlowe', { freedom: 10, reputation: -5, quarters: 20, total: 25 }), score('bea', 'Bea', { quarters: 10, total: 10 })] }) }).find(({ kind }) => kind === 'quarters')
  expect(page?.kind === 'quarters' && page.tables.at(-1)?.map(({ total }) => total)).toEqual([30, 10])
})

it('says of each who had it, whose money came and who has it', () => {
  const page = pageOf('quarters')
  for (const part of ['The Harbour You Taken from Bea. £290,000 a payday, £200,000 of it last money. Bea: £120,000.', 'The Market You Kept. £80,000 a payday.', 'The Gardens Nobody', 'The Old Town Bea £40,000 a payday, all of it last money.', 'You 50 Bea 45']) expect(page).toContain(part)
})

it('gives nothing away before a quarter is opened', () => {
  const begun = pageOf('quarters', {}, false)
  expect(begun.match(/Still shut/g)).toHaveLength(4)
  expect(begun).not.toContain('£')
  expect(begun).toContain('Bea 35 You 30')
})

it('fits the finale of six with two secrets into the 90 seconds the server waits', () => {
  const ids = Array.from({ length: 6 }, (_, i) => `p${i}`)
  const six = result({ loose: [secret, secret], scores: ids.map((id) => score(id, id)), places: ids.map((playerId, i) => ({ playerId, place: i + 1, by: 'kept' })) })
  expect(finalePages({ result: six }).reduce((sum, { ms }) => sum + ms, 0)).toBeLessThanOrEqual(90_000)
})

it('tells on the podium what somebody built for the table and ran at the end', () => {
  expect(empireStory(over(), { playerId: 'me' }, true)).toEqual(['Helped to build the Ferry and the Workshop', 'Ran the Harbour and the Market at the end', 'Your last money won the Harbour'])
  expect(empireStory(over(), { playerId: 'bea' }, false).at(-1)).toBe('Their last money won the Old Town')
  expect(empireStory(state([me]), { playerId: 'me' }, true)).toEqual([])
  expect(pageOf('place')).toContain('Helped to build')
})
