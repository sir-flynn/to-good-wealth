import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import type { GameState, Mine, Player } from '../../net/protocol'
import { ActionPanel } from '../turn/ActionPanel'
import { announcement } from '../logic/announcement'
import { callFor } from '../logic/call'
import { cardMoves } from '../logic/cardMoves'
import { lastTurn, turnsLeft } from '../logic/closing'
import { quarters } from '../logic/testEmpire'
import { card, holding, player, race, score, state } from '../logic/testState'
import { Flag } from '../table/Corner'
import { LastQuestion, LastMoney } from './Backing'
import { Cards } from '../table/stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

beforeAll(async () => {
  LastQuestion.fetch()
  await import('./LastQuestion')
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1')
const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const question = card({ kind: 'backing', title: 'Your last money', body: 'Which quarter does the money you have left stand behind?' })
const table = (patch: Partial<GameState> = {}, who: Player = me) => state([who, bea], { card: question, quarters: quarters(), race: race(), closing: { left: 0 }, turnId: 'bea', waiting: ['me', 'bea'], scores: [score('me', 'Marlowe')], ...patch })
const has = { amount: 2_000_000, strength: 200_000 }
const page = (backing?: Mine['backing'], patch: Partial<GameState> = {}, who = me) => <LastMoney card={question} state={table(patch, who)} me={who} act={() => {}} busy={false} backing={backing} />

it('shows what the money counts as, and what it would come to in each of the four', () => {
  const said = words(page(has))
  for (const part of [
    'You have £2,000,000 left. It counts as £200,000 a payday in one quarter, and each is worth 10 points. Which one?',
    'The Harbour. Bea runs it, £120,000 a payday. You: £90,000, or £290,000 with your money.',
    'The Market. You run it, £80,000 a payday, or £280,000 with your money.',
    'The Gardens. Nobody runs it: Bea and you are level on £50,000. You: £250,000 with your money.',
    'The Old Town. Nobody runs it. You: £200,000 with your money.',
    'What becomes of all you built changes nothing here.',
  ]) expect(said).toContain(part)
})

it('takes off what their things there lose, as the count will', () => {
  const losing = (cashflow: number, arrived?: number) => ({ ...me, holdings: [holding({ quarter: 4, cashflow, arrived })] })
  const said = (who: Player, backing = has) => words(page(backing, {}, who))
  expect(said(losing(-40_000), { amount: 1_000_000, strength: 100_000 })).toContain('The Old Town. Nobody runs it. You: £60,000 with your money, as your things there lose £40,000.')
  expect(said(losing(-240_000))).toContain('You: £0 with your money, as your things there lose £240,000.')
  const fallen = said(losing(300_000, 400_000))
  expect(fallen).toContain('The Old Town. Nobody runs it. You: £200,000 with your money.')
  expect(fallen).toContain('counts only for what you have added to it since')
  expect(said(me)).not.toContain('out of The Grind')
})

it('gives everybody the four answers whoever has the turn, and never one that would be taken for silence', () => {
  for (const turnId of ['me', 'bea']) {
    const html = renderToStaticMarkup(page(has, { turnId }))
    expect(html.match(/<button/g)).toHaveLength(4)
    expect(html).not.toMatch(/Carry on|button-primary/)
    expect(cardMoves(question, table({ turnId }), me)).toEqual({ accept: 'answer', sells: [], finish: null })
  }
})

it('says afterwards where it stands, to them alone, and who is still choosing', () => {
  const said = words(page({ ...has, quarter: 4 }, { waiting: ['bea'] }))
  expect(said).toContain('Your money stands behind the Old Town. Only you know.')
  expect(said).not.toContain('with your money')
  const panel = words(<ActionPanel state={table({ waiting: ['bea'] })} me={me} moving={false} />)
  expect(panel).toContain('Waiting for Bea')
  expect(panel).not.toContain('Bea\'s card')
})

it('says why somebody was not asked', () => {
  expect(words(page(undefined, { waiting: ['bea'] }))).toContain('You have no money left to put behind a quarter.')
  expect(words(page(undefined, { waiting: ['bea'] }, player()))).toContain('This is only for whoever has reached The Good Life.')
  expect(words(page(has, { waiting: ['bea'] }))).toContain('so the rules choose a quarter for you.')
})

it('never leaves the table waiting for somebody who cannot be shown their money', () => {
  expect(words(page())).toContain('Let the rules choose')
})

it('is called what it is wherever the page says what it waits for', () => {
  expect(callFor(table(), 'me', false)).toMatchObject({ title: 'Your last money', action: 'Go and choose' })
  expect(announcement(table(), 'me')).toBe('Your last money. Which quarter does the money you have left stand behind? Waiting for you.')
  expect(announcement(table({ waiting: ['bea'] }), 'me')).toContain('Everybody is choosing')
  expect(renderToStaticMarkup(<Flag state={table()} me={me} open={() => {}} />)).toMatch(/Last question.*One last question for everybody, and then the count\./)
})

it('gives nobody another turn while it is open', () => {
  expect(turnsLeft(table({ turnId: 'me' }), me)).toBe(0)
  expect(lastTurn(table({ turnId: 'me' }), me)).toBe('Everybody has had their last turn.')
})
