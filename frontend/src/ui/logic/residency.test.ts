import { expect, it } from 'vitest'
import type { Residency } from '../../net/protocol'
import { justLeft, monthNews, residencyFacts, stayHindsight, stayToDate } from './residency'
import { player, state } from './testState'

const place = { id: 'the-grove', name: 'The Grove', category: 'hotel' as const, lat: 0, lng: 0 }
const quiet = { text: 'Lovely towels.' }
const paid = { text: 'You met somebody.', brought: 2800 }
const stay = (patch: Partial<Residency> = {}): Residency => ({
  place, nightly: 400, nights: 4, cost: 1600, fee: 2800, longest: 6, months: [], spent: 1600, brought: 0, ...patch,
})

it('shows the whole monthly cost before anybody moves in', () => {
  expect(residencyFacts(stay()).map(({ label, value }) => `${label}: ${value}`)).toEqual([
    '4 nights at £400: £1,600', 'A useful introduction: £2,800',
  ])
  expect(residencyFacts(stay({ fee: undefined })).at(-1)?.value).toBe('A stamp')
})

it('tells a guest how it is going', () => {
  expect(monthNews(stay())).toContain('Your first month is paid for.')
  expect(monthNews(stay({ months: [paid] }))).toContain('It paid you £2,800.')
  expect(monthNews(stay({ months: [{ text: 'Out.', stamp: 'Hakkasan' }] }))).toContain('a stamp for Hakkasan')
  expect(stayToDate(stay({ months: [quiet, quiet], spent: 3200 }))).toBe('So far, over 2 months: £3,200 spent, and nothing to show for it.')
})

it('looks back on a stay honestly', () => {
  expect(stayHindsight(stay({ months: [paid], brought: 2800, ended: 'left' }))).toBe(
    'You checked out of The Grove. You spent £1,600, and got £2,800 out of it, which leaves you £1,200 up.')
  expect(stayHindsight(stay({ months: [paid, quiet, quiet], spent: 4800, brought: 2800, ended: 'full' }))).toMatch(
    /£2,000 down\. The last 2 months brought nothing: checking out sooner would have saved £3,200\./)
  // The first month was paid on arrival, so leaving could never have saved it.
  expect(stayHindsight(stay({ months: [quiet], ended: 'left' }))).not.toContain('sooner')
})

it('brings up a stay that has ended for one turn only', () => {
  const me = player({ pastStay: stay({ ended: 'full', turn: 10 }) })
  expect(justLeft(state([me], { turnNo: 11 }), me)).toBeTruthy()
  expect(justLeft(state([me], { turnNo: 12 }), me)).toBeNull()
})
