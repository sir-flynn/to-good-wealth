import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Player, Row, RowCard } from '../../net/protocol'
import { rowCues } from '../../audio/director/rows'
import { announcement } from '../logic/announcement'
import { answerPrice, billWords, rowClock } from '../logic/rows'
import { card, player, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { PENNANTS } from './pennants'
import { RowDialog } from './RowDialog'
import { RowLine } from './RowLine'
import { RowMoney } from './RowMoney'
import { RowNews } from './RowNews'
import { Cards } from '../table/stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const markup = (node: ReactNode) => renderToStaticMarkup(node)
const row = (patch: Partial<Row> = {}): Row => ({
  id: 'row-9', story: 'breakfast', here: 'Quorrow', other: 'Perrimund', phase: 'papers', title: 'Marmalade for Quorrow', body: 'The makers have marched.', left: 2, lines: [], ...patch,
})
const contract = { rowId: 'row-9', title: 'Marmalade for Quorrow', each: 50_000, base: 500_000, had: 150_000 }
const notice: RowCard = {
  rowId: 'row-9', step: 'notice', most: 800_000, more: ['Quorrow has jars to sell too.'],
  answers: [{ label: 'Find other buyers now', now: 400_000, if: 0 }, { label: 'Fill a warehouse there first', now: 160_000, if: 400_000 }, { label: 'Carry on as you are', now: 0, if: 800_000 }],
}
const offer: RowCard = { rowId: 'row-9', step: 'contract', answers: [{ label: 'Sign it', now: -150_000, each: 50_000, if: 0 }, { label: 'No, thank you', now: 0, if: 0 }] }
const me = player({ ring: 'outer', cash: 90, contract })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const panel = (face: RowCard, patch = {}, who: Player = me) =>
  markup(<ActionPanel state={state([who, bea], { row: row(), card: card({ kind: 'row', title: 'A matter', body: 'The form is printed.', taken: Boolean(face.outcome), row: face }), ...patch })} me={who} moving={false} />)

describe('the line that is always in view', () => {
  it('names the row and says when there will be news', () => {
    expect([row({ phase: 'open' }), row(), row({ left: 1 }), row({ phase: 'over' }), row({ phase: 'over', came: true }), row({ phase: 'over', came: false })].map(rowClock))
      .toEqual(['On offer', 'News in 2 rounds', 'News next round', 'Over', 'It happened', 'It came to nothing'])
    const line = markup(<RowLine state={state([me], { row: row() })} open={() => {}} />)
    expect(words(line)).toBe('Marmalade for Quorrow News in 2 rounds')
    expect(line).toContain('aria-label="The pennant of Quorrow: a raised hand."')
  })
  it('keeps its polite box when there is nothing in it', () => {
    expect(markup(<RowLine state={state([me])} open={() => {}} />)).toBe('<div aria-live="polite"></div>')
  })
  it('has a picture for each country, and not only a colour', () => {
    expect(new Set(Object.values(PENNANTS).map(({ about }) => about)).size).toBe(2)
    expect(new Set(Object.values(PENNANTS).map(({ mark }) => mark)).size).toBe(2)
  })
})

describe('a contract', () => {
  it('says what it pays now and each payday, and that no is an answer', () => {
    const page = words(panel(offer, {}, player({ ring: 'outer' })))
    expect(page).toContain('Sign it. £150,000 today, and £50,000 each payday')
    expect(page).toContain('No, thank you. Nothing changes')
    expect(page).not.toMatch(/Taken from|Continue/)
  })
})

describe('a notice', () => {
  it('shows every answer with its price, how it is paid and the most it could cost', () => {
    const page = words(panel(notice))
    for (const part of [
      'The form is printed.', 'Find other buyers now. £400,000 for certain', 'Fill a warehouse there first. £160,000, and £400,000 more if it happens', 'Carry on as you are. £800,000 if it happens',
      'Taken from your next four paydays. If the race ends first, this is settled then. The most any of these could cost is £800,000. Saying nothing costs more.', 'Quorrow has jars to sell too.',
    ]) expect(page).toContain(part)
  })
  it('never puts an answer out of reach, since it is paid for later', () => {
    expect(panel(notice)).not.toMatch(/aria-disabled|short</)
    expect(words(panel(notice))).not.toMatch(/Borrow|short/)
  })
  it('says what was chosen, when there will be news and what there was to learn', () => {
    const page = words(panel({ ...notice, outcome: { chosen: 0, text: 'You will hear in 2 rounds.', lesson: 'One customer is not a business.' } }))
    expect(page).toContain('You chose: find other buyers now. You will hear in 2 rounds. One customer is not a business.')
    expect(page).toContain('Continue')
    expect(page).not.toContain('£400,000 for certain')
    expect(words(panel({ ...notice, outcome: { chosen: -1, text: 'You will hear.' } }))).toContain('You did not answer.')
  })
  it('shows everybody else whose it is, and keeps what could be answered', () => {
    const page = panel(notice, { turnId: 'bea', waiting: ['bea'] })
    expect(words(page)).toContain('Bea has a notice from Quorrow.')
    expect(page).not.toMatch(/Carry on as you are|£800,000|<button/)
  })
  it('says nothing of the space beneath it, which comes afterwards', () => {
    expect(words(panel(notice, {}, { ...me, pos: 4 }))).not.toContain('Starbonne')
  })
  it('is read out', () => {
    const now = state([me, bea], { row: row(), card: card({ kind: 'row', title: 'A matter', row: notice }) })
    expect(announcement(now, 'me')).toContain('Waiting for you.')
    expect(announcement({ ...now, waiting: ['me'], card: { ...now.card!, taken: true, row: { ...notice, outcome: { chosen: 0, text: 'You will hear in 2 rounds.' } } } }, 'me')).toContain('You will hear in 2 rounds.')
  })
})

it('gives each answer the same words whatever it is worth', () => {
  expect(answerPrice({ label: '', now: -100, each: 10, if: 0 })).toBe('£100 today, and £10 each payday')
  expect(answerPrice({ label: '', now: 0, if: 0 })).toBe('Nothing changes')
})

it('says what is still to pay', () => {
  expect(billWords({ title: '', dues: [100] })).toBe('Still to pay: £100 at the next payday')
  expect(billWords({ title: '', dues: [100, 100, 100] })).toBe('Still to pay: £100 at each of the next 3 paydays')
  expect(billWords({ title: '', dues: [300, 100] })).toBe('Still to pay: £400 over 2 paydays, £300 at the next')
})

it('stands beside the money, and stops promising a payment once the papers have spoken', () => {
  const money = (phase: Row['phase'], who = me) => words(markup(<RowMoney state={state([who], { row: row({ phase }) })} me={who} />))
  expect(money('open')).toBe('Marmalade for Quorrow: +£50,000 a payday')
  expect(money('papers')).toBe('Marmalade for Quorrow: pays nothing more')
  expect(money('over', player({ rowBill: { title: 'The row over marmalade', dues: [100] } }))).toBe('The row over marmalade. Still to pay: £100 at the next payday.')
  expect(money('open', player())).toBe('')
})

it('tells a player what came of it for them, and nobody else', () => {
  const over = row({ phase: 'over', came: true, body: 'There is a tax.', lines: [{ playerId: 'me', answer: 'Carry on', text: 'The tax lasted a year.', cost: 800_000 }] })
  const now = state([me, bea], { row: over })
  expect(words(markup(<RowNews state={now} me={me} row={over} />))).toBe('In the papers. There is a tax. The tax lasted a year. It cost £800,000 in all.')
  expect(words(markup(<RowNews state={now} me={bea} row={over} />))).toBe('In the papers. There is a tax.')
  expect(words(markup(<RowNews state={state([me], { row: row() })} me={me} row={row()} />))).toContain('You signed, so expect a notice.')
})

it('tells whoever signed that the last lap has ended it, though nothing was in the papers', () => {
  const over = row({ phase: 'over', body: 'The last lap came before Quorrow had anything to say.', lines: [{ playerId: 'me', cost: 0 }] })
  const roll = (who: Player) => words(markup(<ActionPanel state={state([me, bea], { phase: 'roll', turnId: who.id, row: over, closing: { left: 1, total: 2 } })} me={who} moving={false} />))
  expect(roll(me)).toContain('The last lap came before Quorrow had anything to say. Marmalade for Quorrow is over, and you keep what it paid.')
  expect(roll(bea)).not.toContain('Quorrow')
})

it('opens to who signed, what they answered and what came of it', () => {
  const lines = [{ playerId: 'bea', answer: 'Carry on as you are', text: 'It blew over.', cost: 0 }]
  const page = (patch: Partial<Row>) => words(markup(<RowDialog state={state([me, bea], { row: row(patch) })} onClose={() => {}} />))
  expect(page({})).toContain('Nobody, so far.')
  expect(page({ lines })).not.toContain('It blew over')
  expect(page({ phase: 'over', came: false, lines })).toContain('Bea was told: “It blew over. It cost nothing.”')
  expect(page({ phase: 'over', came: false, lines })).toContain('Britain does too, and calls it something longer.')
  expect(page({ phase: 'over' })).not.toContain('Britain')
})

it('is heard when it changes and at no other time', () => {
  const at = (it?: Row) => state([me], { row: it })
  const cues = (before?: Row, after?: Row) => rowCues({ before: at(before), after: at(after) } as Parameters<typeof rowCues>[0], 0).length
  expect([cues(undefined, row({ phase: 'open' })), cues(row({ phase: 'open' }), row()), cues(row(), row({ left: 1 })), cues(row({ phase: 'over' }), undefined)]).toEqual([1, 1, 0, 0])
})
