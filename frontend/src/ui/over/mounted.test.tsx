import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useGame } from '../../net/store'
import { openPage } from '../logic/testPage'
import { player, score, state } from '../logic/testState'
import { publicPlayer } from '../table/public'
import { EndSeats } from './EndSeats'
import { WinScreen } from './WinScreen'

vi.hoisted(() => {
  globalThis.matchMedia = ((query: string) => ({ matches: /landscape|960/.test(query), addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})
vi.mock('../../audio', () => ({ audio: { play: () => {} } }))
vi.mock('../../settings/WorldChoice', () => ({ WorldChoice: () => null })) // asks whether the build has maps
vi.mock('../../settings/NowPlaying', () => ({ NowPlaying: () => null }))

let open: ReturnType<typeof openPage>
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('innerWidth', 1366)
  vi.stubGlobal('innerHeight', 768)
  open = openPage()
})
afterEach(() => {
  open.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const me = player({ ring: 'outer' })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const scores = [score('bea', 'Bea', { total: 45 }), score('me', 'Marlowe', { total: 20 })]
const over = (watching: string[]) => state([me, bea], {
  phase: 'over', winnerId: 'bea', winner: { name: 'Bea', stamps: [], points: 45 } as never, scores, closing: { left: 0 } as never,
  result: { winnerIds: ['bea'], scores, decided: 'dream', loose: [], places: [{ playerId: 'bea', place: 1, by: 'dream', moments: [] }, { playerId: 'me', place: 2, by: 'kept', moments: [] }], epilogues: [], watching } as never,
})

it('opens whoever stands on the podium from the outline of their card on a laptop', () => {
  const show = vi.fn()
  open.render(<EndSeats open={show} seated={[{ player: publicPlayer(me), me: true, points: 20 }, { player: publicPlayer(bea), me: false, points: 45, onSteps: true }]} />)
  open.button(/^\u2068Bea\u2069, 45 points, on the podium\. Look at their dream and money$/)!.press()
  expect(show).toHaveBeenCalledWith('table')
})

it('keeps the settings that were opened in the finale when the results come, and the keyboard after them', () => {
  const game = over(['me'])
  useGame.setState({ state: game, myId: 'me', status: 'open' })
  open.render(<WinScreen state={game} myId="me" />)
  const skip = open.button('Skip to the results')!
  const settings = open.button('Settings')!
  settings.focus()
  settings.press()
  const sheet = open.find('dialog')
  expect(sheet).toBeTruthy()
  skip.press() // as the last page does by itself
  expect(open.button('Play again together') ?? open.button('Leave')).toBeTruthy()
  expect(open.find('dialog')).toBe(sheet)
  open.button('Close')!.press()
  vi.advanceTimersByTime(1)
  expect(open.find('dialog')).toBeNull()
  expect(open.page.activeElement.localName).toBe('h1')
})
