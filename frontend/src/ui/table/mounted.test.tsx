import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import type { Card, GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { lookWide, useBoard } from '../../scene/store'
import { useGuide } from '../../scene/town/guide'
import { useParts } from '../common/useParts'
import { openPage, type Part } from '../logic/testPage'
import { card, holding, player, state } from '../logic/testState'
import { sharesFace } from './faces/shares'
import { FORMS } from './forms'
import { TableLayout } from './Layout'
import { Opened } from './Opened'
import { PaperCard, ToldContext } from './PaperCard'
import { useStill } from './useStill'
import { Cards } from './stages/dealt'
import { STAGES } from './stages'
import { useSettled } from '../turn/settled'
import { placesFor } from './places'
import { PlacesContext } from './usePlaces'
import { Part as Element } from '../logic/testPage'
import { CallContext } from '../turn/CallContext'
import { TurnBar } from '../turn/TurnBar'

vi.mock('../../audio', () => ({ audio: { play: () => {} } }))

// What only happens once something is really there: where the focus goes, and what is scrolled and measured.

vi.hoisted(() => {
  globalThis.matchMedia = ((query: string) => ({ get matches() { return /portrait/.test(query) ? innerWidth < innerHeight : innerWidth >= 960 && innerHeight >= 560 }, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

let open: ReturnType<typeof openPage>
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 844)
  open = openPage()
  useBoard.setState({ wide: false, looking: false })
})
afterEach(() => {
  open.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const me = player()
const nothing = () => {}
const table = (game: GameState) => {
  useGame.setState({ state: game, myId: me.id, status: 'open' })
  open.render(<TableLayout state={game} me={me} moving={false} open={nothing} />)
  open.sizes.look()
}
const deal = (patch: Partial<Card> = {}) => state([me], { card: card({ title: 'A setback', ...patch }), waiting: [me.id] })
const on = () => { const at = open.page.activeElement; return at.getAttribute('aria-label') ?? at.textContent }

it('keeps the keyboard when a card on an upright phone is put away, and when it is back', () => {
  table(deal())
  const fold = open.button('See the board')!
  fold.focus()
  fold.press()
  vi.runOnlyPendingTimers()
  expect(on()).toBe('Show the card')
  open.button('Show the card')!.press()
  vi.runOnlyPendingTimers()
  expect(open.find('[aria-expanded="true"]')).toBeTruthy()
  expect(on()).toBe('Your move')
})

it('leaves the keyboard where it is when a card is put away from elsewhere', () => {
  table(deal())
  const settings = open.button('Settings, sound and help')!
  settings.focus()
  open.button('See the board')!.press()
  vi.runOnlyPendingTimers()
  expect(open.page.activeElement).toBe(settings)
})

it('opens a sheet with the focus on its title, and not on the first thing that can be pressed', () => {
  open.render(<Opened title="The race" onClose={nothing} tabs={{ label: 'Parts', list: [{ name: 'One', content: 'a' }, { name: 'Two', content: 'b' }] }} />)
  expect(open.page.activeElement.localName).toBe('h1')
  expect(on()).toBe('The race')
})

it('reads a paper from its beginning when something new is told', () => {
  const paper = (told: string, words = 'Once upon a time') => <ToldContext value={told}><PaperCard form="story" title="A story" words={words} /></ToldContext>
  open.render(paper('one'))
  const words = () => open.page.body.querySelectorAll('[data-part]').find(({ textContent }) => textContent.startsWith('Once'))!
  Object.assign(words(), { scrollHeight: 400, clientHeight: 100, scrollTop: 120 })
  open.sizes.look()
  open.render(paper('one'))
  expect(words().scrollTop).toBe(120)
  open.render(paper('two', 'Once more'))
  expect(words().scrollTop).toBe(0)
})

it('goes back to the beginning of a paper in the game when its news has come', () => {
  const was = FORMS.story
  FORMS.story = ({ card: { title, publicity } }) => <PaperCard form="story" title={title} words={publicity?.outcome?.text ?? 'Say something'} />
  try {
    const press = { answers: ['Say nothing', 'Say sorry'] }
    table(deal({ kind: 'publicity', publicity: press }))
    const words = () => open.page.body.querySelectorAll('[data-part]').find(({ textContent }) => /^(Say|They)/.test(textContent))!
    words().scrollTop = 120
    table(deal({ kind: 'publicity', publicity: press }))
    expect(words().scrollTop).toBe(120)
    table(deal({ kind: 'publicity', publicity: { ...press, outcome: { chosen: 0, change: 0, reputation: 40, notes: [], lesson: '', text: 'They wrote it down.' } } }))
    expect([words().textContent, words().scrollTop]).toEqual(['They wrote it down.', 0])
  } finally { FORMS.story = was }
})

it('builds nothing again and measures nothing for a message that changes nothing in view', () => {
  table(deal())
  const built = () => open.sizes.built + open.changes.built
  const before = built()
  let asked = 0
  const box = open.find('[data-card="dealt"]')!
  Object.defineProperty(box, 'offsetHeight', { get() { asked++; return 300 } })
  for (let turn = 0; turn < 5; turn++) table({ ...deal(), log: [] })
  expect(asked).toBeLessThanOrEqual(5) // once for each time that `table` itself has the sizes looked at
  expect(built()).toBe(before)
})

it('measures something else that has taken its place', () => {
  const Page = ({ id }: { id: number }) => {
    const ref = useRef<HTMLDivElement>(null)
    useParts(ref, (box) => [box], () => {})
    return <div key={id} ref={ref}>words</div>
  }
  open.render(<Page id={1} />)
  const built = open.sizes.built
  open.render(<Page id={2} />)
  expect(open.sizes.built).toBe(built + 1)
  expect([...open.sizes.all].filter(({ watched }) => watched.size > 0).every(({ watched }) => [...watched].every(({ isConnected }) => isConnected))).toBe(true)
})

it('draws the table once for each message, and holds back what the dice did while a piece moves', () => {
  let drawn = 0
  let told: GameState | undefined
  const Still = ({ game, moving }: { game: GameState; moving: boolean }) => { drawn++; told = useStill(game, moving); return null }
  const games = [0, 1, 2].map((turnNo) => state([me], { turnNo, scores: [] }))
  for (const game of games) open.render(<Still game={game} moving={false} />)
  expect(drawn).toBe(3)
  const next = state([me], { turnNo: 9, scores: [], turnId: 'bea' })
  open.render(<Still game={next} moving />)
  expect([told!.turnNo, told!.turnId, told!.scores === games[2].scores]).toEqual([9, games[2].turnId, true])
  open.render(<Still game={next} moving={false} />)
  expect(told).toBe(next)
})

it('lays the reports of companies side by side from the last one back', () => {
  const report = (price: number) => ({ title: '', body: '', price, sales: 0, runway: 7, bosses: 0 as const })
  const companies = [{ id: 'old', name: 'Old', about: '', price: 10, reports: [10, 10, 10, 10, 10].map(report) }, { id: 'new', name: 'New', about: '', price: 90, reports: [report(90)] }]
  const share = (id: string, price: number) => holding({ id, kind: 'shares', class: id as never, qty: 1, price })
  const mine = { ...me, holdings: [share('old', 10), share('new', 10)] }
  open.render(<sharesFace.Shown state={state([mine], { companies })} me={mine} lies="up" />)
  const bars = open.page.body.querySelectorAll('i').map(({ style }: Part) => style.height)
  expect(bars).toEqual(['20%', '20%', '20%', '20%', '100%'])
})

it('has the camera back at the table when a sheet says that it is their move, or the dice would roll out of sight', () => {
  lookWide(true)
  expect(useBoard.getState().wide).toBe(true)
  const call = (key: string) => ({ key, words: 'It is your turn', action: 'Go to your turn', deadline: 0 })
  const closed = vi.fn()
  const bar = (key: string) => open.render(<CallContext value={call(key) as never}><TurnBar onClose={closed} /></CallContext>)
  bar('a')
  bar('b')
  open.button('Go to your turn')!.press()
  expect(closed).toHaveBeenCalledOnce()
  expect(useBoard.getState().wide).toBe(false)
})

it.each([['a laptop', 1366, 768], ['a phone', 390, 844], ['a phone on its side', 844, 390]])('leaves the whole bay on %s when something is asked of this player, as it could not be seen from there', (_, width, height) => {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  const bea = player({ id: 'bea', name: 'Bea' })
  const game = state([me, bea], { phase: 'roll', turnId: 'bea' })
  const asked = (key: string | null, now: GameState = game) => {
    useGame.setState({ state: now, myId: me.id, status: 'open' })
    open.render(<CallContext value={key ? { key, title: '', words: '', action: '', deadline: 0 } : null}><TableLayout state={now} me={me} moving={false} open={nothing} /></CallContext>)
  }
  for (const [key, more] of [['pause-bea-1', { pause: { byId: 'bea', agreed: ['bea'], on: false, until: 1 } }], ['call-bea', { call: { byId: 'bea', yes: ['bea'], waiting: ['me'] } }]] as const) {
    asked(null)
    lookWide(true)
    asked(null)
    expect(useBoard.getState().wide).toBe(true)
    asked(key, { ...game, ...more } as unknown as GameState)
    expect(useBoard.getState().wide).toBe(false)
  }
})

it.each([['a laptop', 1366, 768], ['a phone', 390, 844], ['a phone on its side', 844, 390]])('takes a keyboard that goes to the whole bay on %s to the way back, and from there to the move', (_, width, height) => {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  const game = state([me], { phase: 'roll' })
  table(game)
  if (width < 960 || height < 560) open.button('Look round')!.press()
  const bay = open.button('Whole bay')!
  bay.focus()
  bay.press()
  table(game)
  vi.runOnlyPendingTimers()
  expect(useBoard.getState().wide).toBe(true)
  expect(on()).toBe('Back to the board')
  expect(open.button('Whole bay')!.getAttribute('aria-current')).toBe('true')
  open.button('Back to the board')!.press()
  table(game)
  vi.runOnlyPendingTimers()
  expect(useBoard.getState().wide).toBe(false)
  expect(on()).toBe('Your move')
})

it('opens the ways to look on a phone with one press, and closes them with Escape and with whatever is pressed beside them', () => {
  const told = new Map<string, (event: object) => void>()
  vi.stubGlobal('addEventListener', (name: string, listener: (event: object) => void) => told.set(name, listener))
  vi.stubGlobal('removeEventListener', () => {})
  table(state([me], { phase: 'roll' }))
  const look = () => open.button('Look round')!
  expect(look().getAttribute('aria-expanded')).toBe('false')
  for (const close of [() => (open.find('[aria-label="Ways to look"]')!.props.onKeyDown as (event: object) => void)({ key: 'Escape' }), () => told.get('pointerdown')!({ target: open.page.body })]) {
    look().press()
    expect(look().getAttribute('aria-expanded')).toBe('true')
    expect(open.button('Whole bay')).toBeTruthy()
    flushSync(close)
    expect(open.button('Whole bay')).toBeFalsy()
  }
})

const NO_TOWNS = { open: false, at: null, asked: false, toCome: false, wish: null, failed: null, refused: null, missed: null }
const shownWhy = () => { const why = open.find('#ways-why'); return why && !/hidden/.test(why.getAttribute('class') ?? '') ? why.textContent : null }

it('says on a phone what becomes of towns that are asked for, where they were asked for, and keeps the keyboard there', () => {
  useGuide.setState({ ...NO_TOWNS, toCome: true })
  try {
    const game = state([me], { phase: 'roll' })
    table(game)
    open.button('Look round')!.press()
    const town = open.button('Your town')!
    town.focus()
    town.press()
    table(game)
    expect(useGuide.getState().wish).toMatchObject({ playerId: 'me' })
    expect(on()).toBe('On its way')
    useGuide.setState({ wish: null, failed: { playerId: 'me', block: null } })
    table(game)
    expect(on()).toBe('Try again')
    expect(shownWhy()).toBe('The towns could not be fetched.')
    flushSync(() => (open.find('[aria-label="Ways to look"]')!.props.onKeyDown as (event: object) => void)({ key: 'Escape' }))
    expect(on()).toBe('Look round. The towns could not be fetched.')
  } finally { useGuide.setState(NO_TOWNS) }
})

it('keeps the reason on a phone when a way that is closed is pressed, in the bay as well', () => {
  useGuide.setState({ ...NO_TOWNS, open: true, refused: 'Answer your card first.' })
  try {
    const game = state([me], { phase: 'roll' })
    table(game)
    lookWide(true)
    table(game)
    expect(open.find('#ways-why')).toBeTruthy() // read out with the button, and seen once that is pressed
    expect(shownWhy()).toBeNull()
    open.button('Your town')!.press()
    expect(shownWhy()).toBe('Answer your card first.')
  } finally { lookWide(false); useGuide.setState(NO_TOWNS) }
})

it('can put a card away that leaves nothing of the board, when there is no picture of it too', () => {
  vi.stubGlobal('innerHeight', 568)
  vi.stubGlobal('innerWidth', 320)
  useBoard.setState({ picture: 'failed' })
  try {
    table(deal())
    const put = open.button('See the board')!
    put.focus()
    put.press()
    vi.runOnlyPendingTimers()
    expect(on()).toBe('Show the card')
  } finally { useBoard.setState({ picture: 'loading' }) }
})

const at = (width: number, height: number, node: React.ReactNode) => <PlacesContext value={{ width, height, places: placesFor(width, height, { dealt: true }) }}>{node}</PlacesContext>

it.each([['a story', 'story', 1366, 768], ['an offer', 'offer', 390, 844], ['a deal', 'deal', 1366, 768]] as const)('asks no part of %s how high it is for a message that changes nothing', (_, form, width, height) => {
  let asked = 0
  for (const size of ['offsetHeight', 'clientHeight', 'scrollHeight'] as const) {
    const values = new WeakMap<object, number>()
    Object.defineProperty(Element.prototype, size, { configurable: true, get() { asked++; return values.get(this) ?? 0 }, set(value: number) { values.set(this, value) } })
  }
  try {
    const paper = () => at(width, height, <PaperCard form={form} title="A tale" emblem={<i />} words={<p>Once upon a time</p>} figures={<p>£9</p>} answers={<button type="button">Yes</button>} />)
    open.render(paper())
    for (const part of open.page.body.querySelectorAll('*')) for (const size of ['offsetHeight', 'clientHeight', 'scrollHeight'] as const) delete (part as unknown as Record<string, unknown>)[size]
    open.sizes.look()
    expect(asked).toBeGreaterThan(0) // it is measured at all
    asked = 0
    for (let turn = 0; turn < 5; turn++) open.render(paper())
    expect(asked).toBe(0)
  } finally {
    for (const size of ['offsetHeight', 'clientHeight', 'scrollHeight']) delete (Element.prototype as unknown as Record<string, unknown>)[size]
  }
})

it('follows the parts of a deal again once a phone has been turned, as upright the table itself sees to its emblem', () => {
  const paper = <PaperCard form="deal" title="A cafe" emblem={<i />} words="Words" />
  const followed = () => [...open.sizes.all].some(({ watched }) => [...watched].some((part) => part.hasAttribute('data-words')))
  const words = () => [...open.sizes.all].filter(({ watched }) => [...watched].some((part) => part.getAttribute('data-paper') === 'deal')).length
  open.render(at(390, 844, paper))
  const before = words()
  open.render(at(844, 390, paper))
  expect(followed()).toBe(true)
  expect(words()).toBe(before + 1)
  open.render(at(390, 844, paper))
  expect(words()).toBe(before)
})

it('gives a card its chance after one that failed', () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  const was = FORMS.bill
  FORMS.bill = () => { throw new Error('broken') }
  const Card = STAGES.card
  const show = (id: string) => open.render(<Card state={state([me], { card: card({ id, kind: 'bill', title: 'The boiler', cost: 10 }), waiting: [me.id] })} me={me} act={nothing} busy={false} waiting moment={id} onCarryOn={nothing} buyer={null} legacy={null} question={undefined} />)
  try {
    show('a')
    expect(open.page.body.textContent).toContain('This card did not load')
    FORMS.bill = was
    show('a')
    expect(open.page.body.textContent).toContain('This card did not load')
    show('b')
    expect(open.page.body.textContent).toContain('The boiler')
  } finally {
    FORMS.bill = was
    quiet.mockRestore()
  }
})

it('deals the card that a thing has waiting, and opens the thing itself once that has been looked at', () => {
  const seeing = player({ partner: { name: 'Kit', job: 'vet', status: 'seeing', since: 1, clues: [], wedding: 0 } })
  const game = state([seeing], { phase: 'roll' })
  const opened = vi.fn()
  useGame.setState({ state: game, myId: seeing.id, status: 'open' })
  open.render(<TableLayout state={game} me={seeing} moving={false} open={opened} />)
  const book = () => open.button(/^Bank book/)!
  book().press()
  expect(opened).not.toHaveBeenCalled()
  expect(open.find('dialog')?.textContent).toContain('You and Kit')
  open.button('Close')!.press()
  expect(open.find('dialog')).toBeNull()
  book().press()
  expect(opened).toHaveBeenCalledExactlyOnceWith('statement')
  book().press()
  open.button(/^You are seeing Kit/)!.press() // the slip always deals it
  open.render(<TableLayout state={{ ...game, turnNo: 9, phase: 'choose' }} me={seeing} moving={false} open={opened} />)
  expect(useSettled.getState().deal).toBe('') // or the next of its kind would lie open
})

it('lays nothing by the dice on a calm turn, and so has nothing to put away', () => {
  const calm = player()
  const show = (game: GameState) => { useGame.setState({ state: game, myId: calm.id, status: 'open' }); open.render(<TableLayout state={game} me={calm} moving={false} open={nothing} />) }
  const game = state([calm], { phase: 'roll' })
  show(game)
  expect(open.find('[data-card="small"]')).toBeNull()
  expect(open.button('See the board')).toBeNull()
  expect(open.button(/^Roll/)).toBeTruthy()
  show({ ...game, call: { byId: 'bea', yes: [], waiting: ['me'] } })
  expect(open.find('[data-card="small"]')).toBeTruthy()
  expect(open.button('See the board')).toBeTruthy()
})

it('opens a thing at the first press where its slip has no card to deal, and uses no press up for nothing', () => {
  const seeing = player({ partner: { name: 'Kit', job: 'vet', status: 'seeing', since: 1, clues: [], wedding: 0 } })
  const game = state([seeing], { phase: 'roll' })
  const opened = vi.fn()
  useGame.setState({ state: game, myId: seeing.id, status: 'open' })
  const was = STAGES.roll
  STAGES.roll = () => null // as when the part by the dice has failed
  try {
    open.render(<TableLayout state={game} me={seeing} moving={false} open={opened} />)
    open.button(/^Bank book/)!.press()
    expect(opened).toHaveBeenCalledExactlyOnceWith('statement')
    expect(useSettled.getState().deal).toBe('')
  } finally {
    STAGES.roll = was
  }
})
