import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Pension, Player } from '../../net/protocol'
import { player } from '../logic/testState'
import { PensionSection } from './PensionSection'

const pension = (patch: Partial<Pension> = {}): Pension => ({ rate: 0, pot: 0, own: 0, employer: 0, years: 0, growth: 0, ...patch })
const read = (me: Player, open: boolean) =>
  renderToStaticMarkup(<PensionSection me={me} open={open} act={() => {}} busy={false} />).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

it('offers the choices on your own turn only', () => {
  const me = player({ pension: pension() })
  expect(read(me, true)).toContain('2%: £40 from you, £120 from your employer')
  expect(read(me, false)).toContain('You are not paying in. You can change this on your own turn.')
})

it('shows where the pot came from, and how its latest year went', () => {
  const page = read(player({ pension: pension({ rate: 2, pot: 900, own: 200, employer: 600, years: 5, growth: -12, news: 'A wobble.' }) }), true)
  for (const words of ['£200', '£600', 'Growth', '£100', 'down 12%', 'A wobble.', 'nothing is going in for now']) expect(page).toContain(words)
})

it('stays out of the way of an older server', () => {
  expect(read(player(), true)).toBe('')
})