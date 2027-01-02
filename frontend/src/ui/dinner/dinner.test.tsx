import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import type { DinnerNews, Mine } from '../../net/protocol'
import { useGame } from '../../net/store'
import { useEvening } from '../../scene/skyDinner/evening'
import { player, state } from '../logic/testState'
import { TheMove } from '../turn/testMove'
import { AtDinner } from './AtDinner'
import { InvitationCard } from './InvitationCard'
import { fetchWords } from './later'
import { OnTheWay } from './OnTheWay'
import { acceptedIn, mayLeave, stayHere, useOuting } from './outing'
import { PictureOfDinner } from './PictureOfDinner'
import { saidOnTheWay, seatsOf, shortOf, sumsOf } from './words'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const invitation = { id: 'dinner-41', title: 'A card too thick to bend', body: 'Dinner for ten, this evening.', answers: ['Accept', 'Decline'] }
const table = { id: 'dinner-41', title: 'Three chairs are free', body: 'The soup is still hot.', seats: [{ label: 'By the lady with the idea' }, { label: 'By the waiter, to see to the bill', cost: 9000 }, { label: 'By the man who reads small print' }] }
const reply = { id: 'dinner-41', kind: 'dined' as const, text: 'Nine people argued with you.', cash: -9000, name: 1 }
const me = player({ ring: 'outer', cash: 20_000 })
const bea = player({ id: 'bea', name: 'Bea' })
const mine = (dinner: DinnerNews): Mine => ({ dinner })
const quiet = { busy: false, reading: false, absent: false }
const buttons = (page: string) => [...page.matchAll(/<button[^>]*>/g)].map(([tag]) => tag)
const words = (page: string) => page.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

// A page rendered to a string sees only what a store began with.
const game = useGame.getInitialState()
const evening = useEvening.getInitialState()
const [asItWas, atHome] = [{ ...game }, { ...evening }]
beforeAll(fetchWords)
beforeEach(() => { Object.assign(game, { state: state([me, bea], { phase: 'roll' }), myId: 'me', status: 'open' }) })
afterEach(() => {
  Object.assign(game, asItWas)
  Object.assign(evening, atHome)
  useEvening.setState(atHome)
  useOuting.setState({ waits: null, picture: null, broken: false })
})
const turn = (dinner?: DinnerNews, patch = {}) => {
  game.mine = dinner ? mine(dinner) : null
  return renderToStaticMarkup(<TheMove state={state([me, bea], { phase: 'roll', ...patch })} me={me} />)
}

it('has the invitation wait by the dice, and then the three chairs', () => {
  expect(turn({ invitation })).toMatch(/An invitation that only you can see.*A card too thick to bend/)
  expect(turn({ invitation })).not.toContain('Dinner for ten') // until it is opened
  expect(turn({ table })).toMatch(/Your table in the sky.*Three chairs are free/)
  expect(turn({ reply })).toMatch(/Nine people argued with you\. You pay £9,000\. Your reputation goes up by 1\./)
  expect(turn()).not.toMatch(/invitation|table in the sky/i)
})

it('says on the card that it brings no points and is for nobody else', () => {
  const page = renderToStaticMarkup(<InvitationCard invitation={invitation} />)
  expect(words(page)).toMatch(/Dinner for ten, this evening\. It brings no points\. .*until you roll on your next turn\. Only you can see this\./)
  expect(page).not.toMatch(/<img|<svg/) // nothing to fetch
})

it('has every seat alike, with the price of the one that has one, and shuts it to whoever is short', () => {
  const sent: unknown[] = []
  const rich = seatsOf(table, 9000, (action) => sent.push(action))
  expect(rich.map(({ price, shut }) => [price, shut])).toEqual([[undefined, false], ['£9,000', false], [undefined, false]])
  rich[2].onPress()
  expect(sent).toEqual([{ type: 'answerDinner', option: 2 }])
  expect(shortOf(table, 9000)).toBeNull()
  expect(seatsOf(table, 8000, () => {})[1].shut).toBe(true)
  expect(shortOf(table, 8000)).toBe('To see to the bill you need £1,000 more in cash.')
  expect(seatsOf(table, -50, () => {}).map(({ shut }) => shut)).toEqual([false, true, false]) // what is free stays free
})

it('says what an evening came to, and nothing where that is nothing', () => {
  expect(sumsOf(reply)).toBe('You pay £9,000. Your reputation goes up by 1.')
  expect(sumsOf({ cash: 18_000 })).toBe('You gain £18,000.')
  expect(sumsOf({ name: -1 })).toBe('Your reputation goes down by 1.')
  expect(sumsOf({})).toBe('')
})

it('sets off only from a page that saw the invitation accepted', () => {
  expect(acceptedIn(mine({ invitation }), mine({ table }))).toBe('dinner-41')
  expect(acceptedIn(null, mine({ table }))).toBeNull() // opened since
  expect(acceptedIn(mine({ invitation }), mine({ reply: { ...reply, kind: 'declined' } }))).toBeNull()
  expect(acceptedIn(mine({ table }), mine({ table }))).toBeNull()
  expect(acceptedIn(mine({ invitation: { ...invitation, id: 'dinner-3' } }), mine({ table }))).toBeNull()
})

it('goes at once among bots, and otherwise when their own turn is over', () => {
  const bot = { ...bea, bot: true }
  const at = (other: typeof bea, turnId: string, around = quiet) => mayLeave(state([me, other], { phase: 'roll', turnId }), 'me', around, 0)
  expect(at(bot, 'me')).toBe(true)
  expect(at({ ...bea, connected: false }, 'me')).toBe(true) // nobody is there to wait
  expect(at(bea, 'me')).toBe(false)
  expect(at(bea, 'bea')).toBe(true)
  for (const key of ['busy', 'reading', 'absent'] as const) for (const other of [bot, bea]) expect(at(other, 'bea', { ...quiet, [key]: true })).toBe(false)
})

it('says when the car comes, offers to stay, and reads out what they missed', () => {
  const begun = useOuting.getInitialState()
  const line = () => words(renderToStaticMarkup(<OnTheWay />)).trim()
  expect(line()).toBe('')
  begun.waits = 'dinner-41'
  expect(line()).toBe('Your car comes when your turn is over. Stay here')
  begun.waits = null
  evening.stage = 'making'
  expect(line()).toBe('Your car is on its way. Stay here')
  evening.stage = null
  game.mine = mine({ reply: { id: 'dinner-41', kind: 'missed', text: 'You stood at the rail.' } })
  expect(line()).toBe('You stood at the rail. Close')
  game.mine = mine({ reply })
  expect(line()).toBe('')
})

it('forgets the car for somebody who would sooner stay', () => {
  useOuting.setState({ waits: 'dinner-41' })
  useEvening.setState({ stage: 'making', id: 'dinner-41' })
  stayHere()
  expect(useOuting.getState().waits).toBeNull()
  expect(useEvening.getState().stage).toBeNull()
})

it('has the way back first at every stage, and the chairs only at the table', () => {
  const at = (stage: typeof evening.stage, dinner: DinnerNews = { table }) => {
    Object.assign(evening, { stage, id: 'dinner-41' })
    useEvening.setState({ stage, id: 'dinner-41' })
    game.mine = mine(dinner)
    return renderToStaticMarkup(<AtDinner />)
  }
  for (const stage of ['up', 'table', 'after', 'home'] as const) expect(at(stage)).toMatch(/^<aside[^>]*aria-label="At dinner, away from the board".*?<button[^>]*>Back to the board</)
  expect(words(at('up'))).toMatch(/Straight to the table Going up\. It is your turn at the table\. You can still choose on your next turn\./)
  expect(at('up')).not.toContain('By the waiter')
  expect(at('table')).toMatch(/<section[^>]*aria-labelledby/)
  expect(words(at('table'))).toMatch(/At the table.*Three chairs are free The soup is still hot\..*By the lady with the idea.*£9,000.*You are at a table for ten on a glass balcony/)
  const answers = buttons(at('table')).slice(1)
  expect(new Set(answers).size).toBe(1) // all alike
  expect(at('table')).not.toContain('button-primary')
  expect(words(at('after', { reply }))).toMatch(/You pay £9,000\. Your reputation goes up by 1\. Nine people argued with you\./)
  expect(words(at('after', { reply }))).not.toContain('still choose')
  expect(saidOnTheWay('home')).toBe('Flying home to your game')
})

it('shows the same evening as a sheet to whoever cannot go, with why', () => {
  const begun = useOuting.getInitialState()
  game.mine = mine({ table })
  const sheet = () => words(renderToStaticMarkup(<PictureOfDinner id="dinner-41" />))
  expect(sheet()).toMatch(/Three chairs are free.*The soup is still hot\..*By the waiter/)
  expect(sheet()).not.toContain('The lift')
  begun.broken = true
  expect(sheet()).toContain('The lift is out of order, so here is a picture.')
  begun.broken = false
  game.mine = mine({ reply })
  expect(sheet()).toContain('You pay £9,000.')
})
