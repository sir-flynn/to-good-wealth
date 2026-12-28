import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Credit } from '../../net/protocol'
import { player } from '../logic/testState'
import { CreditScore } from './CreditScore'

it('shows the score, its price, its worth and the latest reason first', () => {
  const credit: Credit = {
    score: 390, saved: -60, proven: true, cooling: 2,
    marks: [{ turn: 3, change: 20, why: 'Paid.' }, { turn: 7, change: -40, why: 'Forced.' }, { turn: 9, change: 0, why: 'Cleared early.' }],
  }
  const page = renderToStaticMarkup(<CreditScore me={player({ credit })} credit={credit} />).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  for (const words of ['Shaky', '390', '£120 a month for each £1,000', 'cost you £60', 'Fair']) expect(page).toContain(words)
  expect(page).toMatch(/Cleared early No change Forced -40 Paid \+20/)
})
