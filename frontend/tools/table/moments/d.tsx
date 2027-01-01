import { type ReactNode, useEffect, useState } from 'react'
import type { Ending, GameState, Listing, Player, Report, Taxes } from '../../../src/net/protocol'
import { InvestorSheet } from '../../../src/ui/table/sheets/investor'
import { card, holding } from '../../../src/ui/logic/testState'
import { CallContext } from '../../../src/ui/turn/CallContext'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'
import { Whole } from '../Whole'

const nothing = () => {}
const report = (price: number, patch: Partial<Report> = {}): Report => ({ title: 'A quiet meeting with shareholders', body: 'The biscuits were plain and so were the questions.', price, sales: -4, runway: 5, bosses: 0, ...patch })
const listing = (id: string, name: string, about: string, prices: number[], last: Partial<Report> = {}): Listing => ({ id, name, about, price: prices.at(-1)!, reports: prices.map((price, i) => report(price, i === prices.length - 1 ? last : {})) })

/** As B-Shares has them. In the game there is always one report at least, so Borrowed Ladder has one here. */
const JAM = listing('JAM', 'Municipal Jam', 'Picks the fruit in public parks and turns it into jam. The town hall takes strawberry.', [15, 16, 18, 21], { title: 'A big order from overseas', body: 'Signed on a napkin, and the napkin has been framed.', sales: 12, runway: 7, bosses: -1 })
const COMPANIES = [JAM, listing('ROCK', 'Sensible Rockets', 'Rockets that leave at a reasonable hour.', [40, 34]), listing('LADD', 'Borrowed Ladder', 'Lends ladders, and would like some of them back.', [9])]
const taxes: Taxes = { free: 3000, rate: 24, lowerRate: 18 }
const jam = holding({ id: 'jam', kind: 'shares', class: 'JAM', name: 'Municipal Jam', price: 15, paid: 18_000, mortgage: 0, cashflow: 0, qty: 1200, worth: 21, quick: 24_192, quickTax: 1008, base: 18_000 })
const energy = holding({ id: 'energy', kind: 'shares', class: 'THRP', name: 'Thruppenny Energy', price: 25, mortgage: 0, cashflow: 324_000, qty: 64_800, worth: 25, quick: 1_620_000, base: 1_620_000 })
const crumpet = holding({ id: 'crumpet', kind: 'shares', class: 'CRMP', name: 'Crumpet Logic', price: 12, mortgage: 0, cashflow: 0, qty: 4600, worth: 12, quick: 55_200, base: 55_200 })
const ending = (id: string, name: string, patch: Partial<Ending>): Ending => ({ id, name, kind: 'bust', title: 'The last of the post', body: 'Nobody came to collect it.', price: 0, turn: 180, stakes: [], ...patch })
const ENDINGS = [
  ending('e1', 'Polite Parking', { stakes: [{ playerId: 'me', kept: 0, paid: 0, sold: 300, takings: 7200 }] }),
  ending('e2', 'Second Sock', { kind: 'buyout', price: 41 }),
  ending('e3', 'The Reluctant Mattress', { kind: 'boom', price: 96, title: 'The queue goes round the world', body: 'Orders arrive faster than anybody can open them. A bigger firm buys the lot, post and all.', stakes: [{ playerId: 'me', kept: 1_000_000, paid: 31_000_000, sold: 200_000, takings: 4_100_000, extra: 1000 }] }),
]

const good = goodLife({ holdings: [jam, energy, crumpet], taxes }, { companies: COMPANIES })
const calm = goodLife({ holdings: [jam], taxes }, { companies: COMPANIES, endings: ENDINGS })
const rolled = goodLife({ holdings: [jam, crumpet], taxes }, { companies: COMPANIES, phase: 'card', card: card({ title: 'A bill' }) })
const theirs = goodLife({ holdings: [jam, crumpet], taxes }, { companies: COMPANIES, endings: ENDINGS, turnId: 'rafe', waiting: ['rafe'] })
const richest = goodLife(
  {
    cash: 123_456_789, outerIncome: 223_456_789, taxes: { ...taxes, abroad: { place: 'Andorra', costs: 1, brings: 1, days: 1, limit: 90, left: 3, due: 0, year: 4 } },
    holdings: [
      holding({ ...jam, class: 'CHIP', name: 'Turnip Semiconductors', qty: 1_000_000, paid: 400_000, worth: 193, quick: 193_000_000, quickTax: 0, quickAway: 46_223_280, base: 400_000 }),
      ...['Thruppenny Energy', 'The Reluctant Mattress'].map((name, i) => holding({ ...energy, id: `card ${i}`, class: `C${i}`, name, qty: 987_654, cashflow: i ? 12_345_678 : -12_345_678, quick: 24_691_350, base: 90_000_000 })),
    ],
  },
  {
    endings: ENDINGS,
    companies: [
      listing('CHIP', 'Turnip Semiconductors', 'Computer chips made on a farm. The clean room is next to the other room.', [40, 52, 67, 87, 113, 147, 193], { title: 'A quiet meeting with shareholders', body: 'It lasted one afternoon, and was about the kettle. The kettle has been replaced.', sales: -15, runway: 24, bosses: -1 }),
      listing('HADD', 'Haddock Satellites', 'Small satellites that tell fishing boats where the fish were.', [24, 18]), listing('MATT', 'The Reluctant Mattress', 'A mattress that tips you out at the time you chose. Refunds are slept on.', [9]),
    ],
  },
)
const grind = evening({}, { companies: COMPANIES })
const poor = evening({ cash: 5, holdings: [] }, { companies: COMPANIES })
const nobody = evening({ cash: 0, holdings: [] }, { companies: [] })

const Folder = ({ state }: { state: GameState }) => <InvestorSheet state={state} me={state.players.find(({ id }) => id === 'me') as Player} onClose={nothing} />
const onTable = (state: GameState) => <Whole state={state} opened={<Folder state={state} />} />

/** Opens a page of the folder as a player would. On a phone the shares from cards are one page. */
function Turned({ to, children }: { to: RegExp; children: ReactNode }) {
  useEffect(() => { [...document.querySelectorAll<HTMLButtonElement>('dialog [data-choice]')].find(({ ariaLabel }) => to.test(ariaLabel ?? ''))?.click() }, [to])
  return children
}

/** The game begins to wait for this player once the folder is open. */
function Called({ children }: { children: ReactNode }) {
  const [called, setCalled] = useState(false)
  useEffect(() => setCalled(true), [])
  return <CallContext value={called ? { key: 'a', words: 'Wilhelmina of Wapping needs your answer', action: 'See the card', deadline: 0, title: '' } : null}>{children}</CallContext>
}

export const moments: Drawn[] = [
  { name: 'shares', state: good, show: () => onTable(good), drawing: { '1366x768': 'B-Money' } }, // which has its sheet and its seats where B-Shares has them
  { name: 'shares from cards', state: good, show: () => <Turned to={/^(Crumpet Logic|From cards)/}>{onTable(good)}</Turned> },
  { name: 'shares without any from cards', state: calm, show: () => onTable(calm) },
  { name: 'shares longest', state: richest, show: () => onTable(richest) },
  { name: 'shares longest from cards', state: richest, show: () => <Turned to={/^(Thruppenny Energy|From cards)/}>{onTable(richest)}</Turned> },
  { name: 'shares after a roll', state: rolled, show: () => onTable(rolled) },
  { name: 'shares in the turn of another', state: theirs, show: () => <Called>{onTable(theirs)}</Called> },
  { name: 'shares of a company that has gone', state: theirs, show: () => <Turned to={/^The Reluctant Mattress/}>{onTable(theirs)}</Turned> },
  { name: 'shares in The Grind', state: grind, show: () => onTable(grind) },
  { name: 'shares from cards in The Grind', state: grind, show: () => <Turned to={/^(Crumpet Logic|From cards)/}>{onTable(grind)}</Turned> },
  { name: 'shares out of reach', state: poor, show: () => onTable(poor) },
  { name: 'shares and nobody selling', state: nobody, show: () => onTable(nobody) },
  { name: 'shares in the old frame', state: good, show: () => <Folder state={good} /> },
]
