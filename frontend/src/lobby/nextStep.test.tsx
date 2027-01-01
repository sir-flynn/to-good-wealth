import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Player } from '../net/protocol'
import { useGame } from '../net/store'
import { openPage } from '../ui/logic/testPage'
import { player, state } from '../ui/logic/testState'
import { PlaceCards } from './PlaceCards'
import { PlayerList } from './PlayerList'
import { StartBar } from './StartBar'

vi.mock('../audio', () => ({ audio: { play: () => {} } }))

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const me = player()
const bot = player({ id: 'bot', name: 'Rafe', bot: true, ready: true })
const bea = player({ id: 'bea', name: 'Bea' })
const lobby = (...players: Player[]) => state(players, { phase: 'lobby' })

let open: ReturnType<typeof openPage>
let sent: unknown[]
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance'] })
  sent = []
  useGame.setState({ send: (action) => { sent.push(action) } })
  open = openPage()
})
afterEach(() => {
  open.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const bar = (as: Player, ...players: Player[]) => open.render(<StartBar state={lobby(...players)} me={as} />)
const buttons = () => open.page.body.querySelectorAll('button').map((one) => one.textContent)
const main = () => open.find('.button-primary')

it('offers a bot or the link where the game would be started, as long as nobody else is there', () => {
  bar(me, me)
  expect(buttons()).toEqual(['Copy invite link', 'Add a bot'])
  expect(main()?.textContent).toBe('Add a bot')
  main()!.press()
  expect(sent).toEqual([{ type: 'addBot' }])
})

it('follows whoever comes and goes', () => {
  bar(me, me, bot)
  expect(buttons()).toEqual(['Start the game'])
  expect(main()?.textContent).toBe('Start the game')
  bar(me, me, bea)
  expect(main()).toBeNull()
  expect(open.find('#start-hint')?.textContent).toBe('Waiting for Bea to be ready.')
  bar(me, me)
  expect(main()?.textContent).toBe('Add a bot')
})

it('keeps the keyboard on the one button, and does nothing more with the second half of a double press', () => {
  bar(me, me)
  main()!.focus()
  const press = () => {
    let stopped = false
    const row = main()!.parentElement!.props as { onClickCapture: (event: object) => void }
    row.onClickCapture({ stopPropagation: () => { stopped = true } })
    if (!stopped) main()!.press()
  }
  press()
  press() // before the server has answered
  bar(me, me, bot)
  expect(open.page.activeElement.textContent).toBe('Start the game')
  press()
  expect(sent).toEqual([{ type: 'addBot' }])
  vi.advanceTimersByTime(600)
  press()
  expect(sent).toEqual([{ type: 'addBot' }, { type: 'start' }])
})

it('lets only the host add one, and tells a guest who they are waiting for', () => {
  const host = { ...bea, id: 'me', name: 'Ada' }
  const guest = { ...me, id: 'guest', ready: true }
  bar(guest, host, guest)
  expect(buttons()).toEqual(['Not ready yet'])
  expect(open.page.body.textContent).toContain('Waiting for Ada to start the game.')
  for (const hosting of [true, false]) {
    open.render(<><PlaceCards state={lobby(host, guest)} me={hosting ? host : guest} hosting={hosting} /><PlayerList state={lobby(host, guest)} me={hosting ? host : guest} hosting={hosting} /></>)
    expect(open.page.body.querySelectorAll('button').filter((one) => /^Add a bot in a free seat/.test(one.getAttribute('aria-label') ?? ''))).toHaveLength(hosting ? 2 : 0)
  }
})

it('makes the free seat stand out while nobody else is there, on a laptop and on a phone', () => {
  for (const [players, next] of [[[me], true], [[me, bot], false]] as const) {
    open.render(<><PlaceCards state={lobby(...players)} me={me} hosting /><PlayerList state={lobby(...players)} me={me} hosting /></>)
    expect(open.page.body.querySelectorAll('[data-next]')).toHaveLength(next ? 2 : 0)
  }
})
