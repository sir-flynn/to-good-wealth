import { useRef } from 'react'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import type { Card, GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { lookWide, useBoard } from '../../scene/store'
import { useMoreBelow } from '../common/useMoreBelow'
import { openPage, type Part } from '../logic/testPage'
import { card, holding, player, state } from '../logic/testState'
import { sharesFace } from './faces/shares'
import { FORMS } from './forms'
import { TableLayout } from './Layout'
import { Opened } from './Opened'
import { PaperCard, ToldContext } from './PaperCard'
import { useStill } from './useStill'
import { Cards } from './stages/dealt'
import { CallContext } from '../turn/CallContext'
import { TurnBar } from '../turn/TurnBar'

vi.mock('../../audio', () => ({ audio: { play: () => {} } }))

// What only happens once something is really there: where the focus goes, and what is scrolled and measured.

vi.hoisted(() => {
  globalThis.matchMedia = ((query: string) => ({ matches: /portrait/.test(query), addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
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

it('reads a paper from its beginning when something new is told, and says that there is more of it', () => {
  const paper = (told: string, words = 'Once upon a time') => <ToldContext value={told}><PaperCard form="story" title="A story" words={words} /></ToldContext>
  open.render(paper('one'))
  const words = () => open.page.body.querySelectorAll('[data-part]').find(({ textContent }) => textContent.startsWith('Once'))!
  expect(words().hasAttribute('data-more')).toBe(false)
  Object.assign(words(), { scrollHeight: 400, clientHeight: 100, scrollTop: 120 })
  open.sizes.look()
  open.render(paper('one'))
  expect(words().hasAttribute('data-more')).toBe(true)
  expect(words().scrollTop).toBe(120)
  open.render(paper('two', 'Once more'))
  expect(words().scrollTop).toBe(0)
  words().scrollTop = 300
  open.sizes.look()
  open.render(paper('two', 'Once more'))
  expect(words().hasAttribute('data-more')).toBe(false)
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
    const more = useMoreBelow(ref)
    return <div key={id} ref={ref} data-more={more || undefined}>words</div>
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
