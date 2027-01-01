import { useState } from 'react'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import type { GameState, Letter, Listing, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { OpenedPanel } from '../OpenedPanel'
import { gamesIn, useRead } from '../logic/slips/read'
import { openPage } from '../logic/testPage'
import { card, player, state } from '../logic/testState'
import type { PanelName } from '../panels'
import { TableLayout } from './Layout'
import { Cards } from './stages/dealt'

vi.mock('../../audio', () => ({ audio: { play: () => {} } }))
vi.hoisted(() => {
  globalThis.matchMedia = ((query: string) => ({ get matches() { return /portrait/.test(query) ? innerWidth < innerHeight : innerWidth >= 960 && innerHeight >= 560 }, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})
beforeAll(Cards.fetch)

let open: ReturnType<typeof openPage>
let browser: Map<string, string>
const sent = vi.fn()
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('innerWidth', 1368)
  vi.stubGlobal('innerHeight', 912)
  browser = new Map()
  vi.stubGlobal('localStorage', { getItem: (key: string) => browser.get(key) ?? null, setItem: (key: string, value: string) => browser.set(key, value) })
  useRead.setState({ games: {} })
  useGame.setState({ mine: null, letters: null, send: sent })
  sent.mockClear()
  open = openPage()
})
afterEach(() => { open.unmount(); vi.useRealTimers(); vi.unstubAllGlobals() })

const report = (title = 'A good year') => ({ title, body: '', price: 20, sales: 1, runway: 9, bosses: 0 as const })
const company = (id: string, count = 1): Listing => ({ id, name: `Company ${id}`, about: '', price: 20, reports: Array.from({ length: count }, () => report()) })
const companies = [company('a'), company('b')]
const poor = player({ cash: 0, hobbyNews: 'The bees have left.' }) // who can buy no share, so nothing is said of that
const bea = player({ id: 'bea', name: 'Bea', colour: '#9fbcae' })
const game = (me: Player, patch: Partial<GameState> = {}) => state([me, bea], { phase: 'roll', turnNo: 5, townSeed: 11, companies, ...patch })

/** The whole table with the sheets over it, as in a game. */
function All({ now, me, moving }: { now: GameState; me: Player; moving: boolean }) {
  const [panel, setPanel] = useState<PanelName | null>(null)
  return <><TableLayout state={now} me={me} moving={moving} open={setPanel} />{panel && <OpenedPanel name={panel} state={now} me={me} onClose={() => setPanel(null)} />}</>
}
const play = (now: GameState, me = poor, moving = false) => { useGame.setState({ state: now, myId: me.id, status: 'open' }); open.render(<All now={now} me={me} moving={moving} />) }
const slipOn = (thing: string) => open.find(`[data-thing="${thing}"] [data-slip]`)?.textContent ?? null
const markOn = (thing: string) => Boolean(open.find(`[data-thing="${thing}"] i[aria-hidden]`))
const press = (name: string | RegExp) => { open.button(name)!.press(); vi.advanceTimersByTime(0) }
const readShares = () => { press(/^Shares/); press('Close the folder') }
/** A new page in the same browser knows only what was kept. */
const reload = (now: GameState) => { open.unmount(); useRead.setState({ games: gamesIn(browser.get('tgw-read') ?? null) }); open = openPage(); play(now) }

it('has no more of a report once the folder has been open, also after a reload, and again when another comes', () => {
  play(game(poor))
  expect(slipOn('shares')).toBe('2 new reports')
  readShares()
  expect([slipOn('shares'), markOn('shares')]).toEqual([null, false])
  expect(open.button(/^Shares/)!.getAttribute('aria-label')).not.toContain('report')
  reload(game(poor))
  expect([slipOn('shares'), markOn('shares')]).toEqual([null, false])
  play(game(poor, { companies: [company('a', 2), company('b')] }))
  expect(slipOn('shares')).toBe('New report')
  expect(open.button(/^Shares/)!.getAttribute('aria-label')).toContain('a new report from Company a')
})

it('begins a rematch with its reports unread, though it has the same code and companies, and they go as well', () => {
  play(game(poor))
  readShares()
  play(game(poor, { townSeed: 12 }))
  expect(slipOn('shares')).toBe('2 new reports')
  readShares()
  expect(slipOn('shares')).toBeNull()
})

it('takes the mark from a company as its page is opened, and leaves the other', () => {
  play(game(poor))
  press(/^Shares/)
  const names = () => open.find('dialog')!.querySelectorAll('[data-choice]').map((one) => /new report/.test(one.getAttribute('aria-label')!))
  expect(names()).toEqual([false, true])
  press(/^Company b/)
  expect(names()).toEqual([false, false])
})

it('counts nothing in the news that the folder has said', () => {
  const rich = { ...poor, cash: 5000 }
  const ended = { endings: [{ id: 'e', name: 'Pop', kind: 'bust' as const, title: '', body: '', price: 0, turn: 9, stakes: [{ playerId: 'me', kept: 10, paid: 300, sold: 0, takings: 0 }] }] }
  play(game(rich), rich)
  expect(open.button(/^Read the news/)!.textContent).toContain('2 pieces') // that there is a market, too
  readShares()
  expect(open.button(/^Read the news/)!.textContent).toContain('1 piece')
  play(game(rich, ended), rich)
  readShares()
  expect(slipOn('shares')).toBeNull()
})

it('puts the news away with its slips once it has been read, and keeps the keyboard', () => {
  play(game(poor))
  expect(slipOn('book')).toContain('News of your old hobby')
  press(/^Read the news/)
  expect(open.find('dialog')!.textContent).toContain('The bees have left.')
  press('Close')
  expect(open.button(/^Read the news/)).toBeNull()
  expect(slipOn('book')).toBeNull()
  expect(open.page.activeElement.getAttribute('id')).toBe('current-move')
  reload(game(poor))
  expect(open.button(/^Read the news/)).toBeNull()
})

it('comes back with only what is new, and with the same words once they are about something else', () => {
  play(game(poor))
  press(/^Read the news/)
  press('Close')
  const both = { ...poor, car: { lesson: 'You got away with it.' } as Player['car'] }
  play(game(both), both)
  expect(open.button(/^Read the news/)!.textContent).toContain('1 piece')
  press(/^Read the news/)
  expect(open.find('dialog')!.textContent).not.toContain('bees')
  press('Close')
  const calm = { ...poor, hobbyNews: undefined }
  play(game(calm, { turnNo: 7 }), calm)
  play(game(poor, { turnNo: 9 }))
  expect(open.button(/^Read the news/)).toBeTruthy()
})

it('leaves what is due on its thing, and never calls it news', () => {
  const due = { ...poor, hobbyNews: undefined, ministry: { untaxed: 1380, free: 1000, rate: 40, toCome: 152, pot: 60, saving: true, dueIn: 1 } as Player['ministry'] }
  play(game(due), due)
  expect(slipOn('book')).toContain('Tax due next payday')
  expect(open.button(/^Read the news/)).toBeNull()
})

const letter = (no: number): Letter => ({ no, round: no, title: `Letter ${no}`, body: `It is number ${no}.` })
const post = (letters: Letter[]) => useGame.setState({ mine: { letters: letters.length } as Mine, letters: { letters } })
const envelope = () => open.button(/^What has happened, and your letters/)!

it('says on the envelope how many letters nobody has read, until each has been open', () => {
  play(game(poor))
  expect(envelope().getAttribute('aria-label')).toBe('What has happened, and your letters')
  post([letter(2), letter(1)])
  play(game(poor))
  expect(envelope().getAttribute('aria-label')).toContain('2 letters unread')
  expect(envelope().textContent).toBe('2')
  const same = envelope()
  press(/^What has happened, and/)
  const tab = () => open.find('dialog')!.querySelectorAll('[role=tab]').at(-1)!.textContent
  expect(tab()).toBe('Your letters1 unread') // the newest lies open beside the list
  press(/^Letter 1/)
  expect(tab()).toBe('Your letters')
  press('Close')
  expect(envelope().textContent).toBe('')
  expect(envelope()).toBe(same) // or the keyboard would have nowhere to go back to
  reload(game(poor))
  expect(envelope().textContent).toBe('')
})

it('has read a letter that came as a card, and says nothing of one while a piece moves', () => {
  post([])
  play(game(poor))
  post([letter(1)])
  const dealt = game(poor, { phase: 'card', card: card({ kind: 'tax', from: 'ministry', title: 'Letter 1', body: 'It is number 1.', tax: { answers: ['Yes'], costs: [1] } }) })
  play(dealt, poor, true)
  expect(envelope().textContent).toBe('')
  play(dealt)
  play(game(poor, { turnNo: 7 }))
  expect(envelope().textContent).toBe('')
  play(game(poor, { turnNo: 7, turnId: 'bea' }), poor, true)
  post([letter(2), letter(1)])
  play(game(poor, { turnNo: 7, turnId: 'bea' }), poor, true)
  expect(envelope().textContent).toBe('')
  play(game(poor, { turnNo: 7, turnId: 'bea' }))
  expect(envelope().textContent).toBe('1')
})

it('reads each of two letters with the same words, and not one on the page that is not open', () => {
  const twins = [{ ...letter(1), no: 2 }, letter(1)]
  play(game(poor))
  press(/^What has happened, and/) // there are none yet, so it opens at what has happened
  const dialog = () => open.find('dialog')!
  const tab = () => dialog().querySelectorAll('[role=tab]').at(-1)!
  post(twins)
  play(game(poor))
  expect(tab().textContent).toBe('Your letters2 unread')
  tab().press()
  expect(tab().textContent).toBe('Your letters1 unread')
  dialog().querySelector('[data-no="1"]')!.press()
  expect(tab().textContent).toBe('Your letters')
  post([twins[0], { ...twins[1], body: 'It is number 1. There is more.' }])
  play(game(poor))
  dialog().querySelector('[data-no="2"]')!.press()
  play(game(poor))
  expect(tab().textContent).toBe('Your letters')
})

it('keeps advice that has been read away through a turn with more to do, and tells the same words of another turn', () => {
  const owing = { ...poor, hobbyNews: undefined, cash: 3500, loans: [{ id: 'card', name: 'Credit card', balance: 1500, payment: 45 }] }
  const quiet = (patch: Partial<GameState> = {}) => game(owing, { companies: [], ...patch })
  play(quiet(), owing)
  press(/^Read the news/)
  press('Close')
  const busy = { ...owing, partner: { name: 'Kit', job: 'vet', status: 'seeing' as const, since: 1, clues: [], wedding: 0 } }
  play(game(busy, { companies: [], turnNo: 7 }), busy)
  play(quiet({ turnNo: 9 }), owing)
  expect(open.button(/^Read the news/)).toBeNull()
  play(game(poor, { turnNo: 9 }))
  press(/^Read the news/)
  press('Close')
  play(game(poor, { turnNo: 11 })) // another month that the hobby has to wait, in the same words
  expect(open.button(/^Read the news/)).toBeTruthy()
})

it('lays the cover under the tabs of a sheet, and under no place card', () => {
  play(game(poor))
  const sides = () => open.find('dialog')!.querySelectorAll('i').filter((one) => /side/.test(one.getAttribute('class') ?? '')).length
  press(/^What has happened, and/)
  expect([sides(), open.find('dialog h1')!.textContent]).toEqual([1, 'Your post'])
  press('Close')
  press(/Bea.*Look at/)
  expect(sides()).toBe(0)
})

it('keeps no words of any news in the browser, and only a few games', () => {
  for (let seed = 1; seed < 10; seed++) { play(game(poor, { townSeed: seed })); press(/^Read the news/); press('Close') }
  expect(browser.get('tgw-read')).not.toMatch(/bees/)
  expect(Object.keys(JSON.parse(browser.get('tgw-read')!))).toHaveLength(6)
})

it('bears with whatever the browser has kept', () => {
  expect(gamesIn(null)).toEqual({})
  expect(gamesIn('[1]')).toEqual({ 0: { reports: [], news: [], letters: [] } })
  expect(gamesIn('{"a":{"reports":[1,"b"],"letters":"no"},"c":null}')).toEqual({ a: { reports: ['b'], news: [], letters: [] }, c: { reports: [], news: [], letters: [] } })
})

it('asks again for a letter that came while the server would not answer, and no longer once it has', () => {
  const asked = () => sent.mock.calls.filter(([message]) => message.type === 'letters').length
  post([{ no: 1, title: 'One', body: 'x' } as Letter])
  play(game(poor))
  vi.advanceTimersByTime(10_000)
  useGame.setState({ letters: { letters: [{ no: 1, title: 'One', body: 'x' } as Letter] } })
  play(game(poor))
  sent.mockClear()
  useGame.setState({ mine: { letters: 2 } as Mine }) // and nothing comes back
  play(game(poor))
  vi.advanceTimersByTime(7000)
  expect(asked()).toBeGreaterThan(1)
  useGame.setState({ letters: { letters: [{ no: 2, title: 'Two', body: 'y' } as Letter] } })
  play(game(poor))
  sent.mockClear()
  vi.advanceTimersByTime(10_000)
  expect(asked()).toBe(0)
})
