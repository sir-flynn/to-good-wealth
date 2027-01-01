import { useEffect, useState } from 'react'
import type { GameState, Holding, Insurance, Loan, Mine, Pension, Player, Rates } from '../../../src/net/protocol'
import { holding } from '../../../src/ui/logic/testState'
import type { Call } from '../../../src/ui/logic/call'
import { CallContext } from '../../../src/ui/turn/CallContext'
import { OpenedPanel } from '../../../src/ui/OpenedPanel'
import type { PageName } from '../../../src/ui/money/pages'
import { Statement } from '../../../src/ui/money/Statement'
import { OnTable } from '../../../src/ui/table/onTable'
import { HoldingSheet } from '../../../src/ui/works/HoldingSheet'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'
import { Whole } from '../Whole'

const nothing = () => {}
const mine = (state: GameState) => state.players.find(({ id }) => id === 'me')!

/** The book open at a page, as the table will have it or, on its own, as the old frame does. */
const book = (state: GameState, at?: PageName) => () => <OnTable value><Whole state={state} opened={<Statement state={state} me={mine(state)} at={at} onClose={nothing} />} /></OnTable>
const alone = (state: GameState) => () => <OpenedPanel name="statement" state={state} me={mine(state)} onClose={nothing} />

const crumpet = holding({ id: 's', kind: 'shares', class: 'CRMP', name: 'Crumpet Logic', price: 12, mortgage: 0, cashflow: 0, qty: 230 })
const stall = holding({ id: 'stall', kind: 'business', class: 'food truck', name: 'Market stall', price: 4000, worth: 4000, mortgage: 0, cashflow: 230 })
const student: Loan = { id: 'student', name: 'Student loan', balance: 27_000, payment: 270 }
const credit = { score: 500, saved: 0, proven: true, cooling: 0, marks: [] }

/** The evening of the drawings, as the game itself adds it up: rent and the car are part of living costs. */
const evenings: Partial<Player> = { profession: 'Designer', salary: 8400, tax: 2100, living: 3803, loans: [student], holdings: [crumpet, stall], cash: 30_741 }
const drawn = evening({ ...evenings, cash: 10_741 })
const able = evening(evenings)

const loans: Loan[] = [
  { id: 'dear', name: 'One Question Loans', balance: 12_000, payment: 2400 }, { id: 'home', name: 'Mortgage', balance: 1_234_567, payment: 6173 }, student, { id: 'car', name: 'Car finance', balance: 14_300, payment: 310 },
  { id: 'card', name: 'Credit card', balance: 4100, payment: 123 }, { id: 'bank', name: 'Bank loan', balance: 48_000, payment: 4800 }, { id: 'tax', name: 'Owed to the Ministry', balance: 2310, payment: 205 },
]
const NAMES = ['Second-hand washing machines by the seafront', 'Flat above a chippy', 'Storage for other people’s regrets', 'The garage nobody can find', 'Concept cafe', 'Three student houses', 'Car wash', 'A share of a laundrette', 'Holiday let', 'Block of flats']
const KINDS = ['business', 'property', 'business', 'property', 'business', 'property', 'shares', 'business', 'property', 'hotel'] as const
const ten = (patch: (i: number) => Partial<Holding> = () => ({})): Holding[] =>
  NAMES.map((name, i) => holding({ id: `h${i}`, kind: KINDS[i], class: 'flat', name, price: 12_345_678, worth: 23_456_789, mortgage: i % 3 ? 9_876_543 : 0, cashflow: i % 4 === 3 ? -1250 : 1234 * (i + 1), qty: KINDS[i] === 'shares' ? 4600 : 1, ...patch(i) }))

const partner = { name: 'Wilhelmina', job: 'Marine biologist', status: 'seeing' as const, since: 1, clues: ['Counts the change, twice.', 'Told the whole table what you said on Tuesday, and then told it again to the waiter.'], wedding: 12_000 }
const pension: Pension = { rate: 2, pot: 9000, own: 2000, employer: 6000, years: 5, growth: -12, news: 'A wobble.' }
const quote = { plan: 'job', name: 'Steady On', about: 'Pays you if the job goes and you do not.', print: 'Not if you resign, or say something at the party.', for: 'losing your job', premium: 210, months: 12, excess: 400, limit: 9000, loss: 12_600, typical: 6000, claims: 3, customers: 50 }
const policy = { id: 'p', plan: 'car', name: 'Bonnet and Boot', print: 'Everything but the radio.', premium: 90, excess: 100, limit: 3000, live: true, months: 7, left: 7, paid: 450, claimed: 540 }
const insurance: Insurance = { quote, policies: [policy], past: [{ id: 'o', name: 'Home and Dry', for: 'a burst pipe', taken: false, paid: 600, claimed: 2400, turn: 9 }] }
const rates: Rates = { base: 40, fix: 45, offer: true, decisionIn: 2, dealsIn: 6, forecast: { title: 'Prices are climbing', body: 'The governor was seen buying a smaller loaf.', prices: 6, jobs: 4, tone: 1 }, last: { id: 'l', from: 30, to: 40, title: 'Up a point', body: 'Nobody was surprised, apart from those who were.' } }
const ministry = { untaxed: 2380, free: 1000, rate: 40, toCome: 552, pot: 300, saving: true, dueIn: 3 }
const dear = { limit: 25_200, room: 13_200, price: 200, now: { id: 'd', turn: 3, lent: 12_000, cost: 4800, paydays: 2, bought: ['Concept cafe'], brought: -500 }, past: [] }
const remortgages = [{ id: 'home', name: 'Your home', worth: 1_500_000, owed: 1_234_567, limit: 90, quotes: [{ amount: 50_000, fee: 51_382, cash: 48_618, monthly: 250, owed: 1_284_567 }, { amount: 100_000, fee: 53_382, cash: 96_618, monthly: 500, owed: 1_334_567 }] }]
const cashMoves = [{ change: 2457, why: 'Payday' }, { change: -540, why: 'Failed its MOT' }, { change: 123_456_789, why: 'Sold second-hand washing machines by the seafront' }, { change: -22_000, why: 'Concept cafe' }]

/** Everything that somebody in The Grind can have at once, with sums as long as they get. */
const heaped: Partial<Player> = {
  profession: 'Air traffic controller', salary: 24_123, tax: 7236, living: 11_803, children: 3, perChild: 1090, home: 1_500_000, loans, holdings: ten(), cash: 123_456_789,
  finances: { passive: 12_045, income: 36_168, expenses: 37_189, cashflow: -1021 }, credit: { ...credit, cooling: 2, saved: -600, marks: [{ turn: 3, change: 20, why: 'Paid on time.' }, { turn: 7, change: -40, why: 'Forced to borrow. The bank noticed.' }] },
  pension, insurance, ministry, dear, remortgages, partner, cashMoves, rate: 40, vat: { turnover: 71_000, line: 90_000, trades: [] } as unknown as Player['vat'],
  hobby: { id: 'flying', name: 'Flying lessons', monthly: 600, spent: 765, paydays: 1, gives: 'Wings.' }, relying: [{ group: 'staff', name: 'Your staff', size: 2, why: 'you run 4 businesses' }],
}
const most = evening(heaped, { rates })
const losing = evening({ ...evenings, cash: 1100, finances: { passive: 230, income: 8630, expenses: 9130, cashflow: -500 }, living: 6760, credit })
const bare = evening({ holdings: [], loans: [], cash: 0, salary: 0, tax: 0, living: 0, finances: { passive: 0, income: 0, expenses: 0, cashflow: 0 } })
const free = evening({ ...evenings, finances: { passive: 7000, income: 15_400, expenses: 6173, cashflow: 9227 }, credit })
const shut = evening({ ...evenings, credit }, { turnId: 'rafe', waiting: ['rafe'] })

const ways = [{ cost: 31_200, adds: 7800, risk: 20 }, { cost: 18_200, adds: 7800, risk: 50, harms: { playerId: 'rafe', holdingId: 'x', what: 'Rafe’s hotel next door loses bookings.' } }]
const shop = holding({ id: 'shop', kind: 'property', name: 'Flat above a chippy', price: 90_000, worth: 130_000, mortgage: 0, cashflow: 26_000, quick: 91_000, quarter: 'harbour' as never, ways })
const hotel = holding({ id: 'hotel', kind: 'hotel', name: 'Corinthia London', price: 2_400_000, worth: 2_400_000, mortgage: 0, cashflow: 260_000, quick: 1_680_000 })
const jam = holding({ id: 's', kind: 'shares', class: 'JAM', name: 'Municipal Jam', price: 15, worth: 21, mortgage: 0, cashflow: 0, qty: 1200, quick: 25_200 })
const taxes = { free: 3000, rate: 24, lowerRate: 18, saves: 80_000 }
const out = goodLife({ holdings: [shop, hotel, jam], taxes, pension, cashMoves })
const outMost = goodLife({
  cash: 123_456_789, outerIncome: 23_456_789, finances: { passive: 23_456_789, income: 23_536_789, expenses: 120_000, cashflow: 23_416_789 }, home: 450_000, reserved: 600_000, owing: 90_000, cover: true, builder: true, partner, cashMoves,
  holdings: ten((i) => ({ quick: 9_000_000, ways, ...(i === 2 && { ways: undefined, works: { level: 1, started: 1, left: 2 } }), ...(i === 4 && { runDown: true, snag: 'The roof is held up by the ivy.' }), ...(i === 5 && { tied: true }) })),
  pension: { ...pension, sooner: 900, paid: 45_000, waited: 3, later: 30_000 }, insurance: { quote: null, policies: [], past: insurance.past }, dear: { ...dear, now: undefined, past: [{ ...dear.now, ended: 'left' as const }] },
  taxes: { ...taxes, losses: 50_000, lower: 1_000_000, abroad: { place: 'the Isle of Considerable Discretion', costs: 20_000, brings: 30_000, days: 45, limit: 90, left: 3, due: 96_000, year: 2 } },
  contract: { rowId: 'r', title: 'Umbrellas for the navy of Lower Saxony', each: 30_000, base: 1, had: 0 } as never, rowBill: { title: 'The umbrellas came back', dues: [20_000, 20_000] },
  dreamTurn: 150, dreamLife: { paydays: 4, pays: -12_000, paysFor: 'Hay', did: [{ turn: 1, text: 'A rosette.', points: 1 }], soon: [{ in: 1, text: 'The farrier.' }] }, relying: [{ group: 'guests', name: 'Guests', size: 2, why: 'you own 2 hotels' }],
  grounds: [{ id: 'g', kind: 'works', byId: 'rafe', what: 'Noise', harm: 1, left: 1, seen: '', fee: 1, win: 1, lose: 1 }],
})
const secrets: Mine = { letters: 3, hidden: { things: ['Nobody need know'], tax: 180_000, interest: 3600, penalty: 36_000, total: 219_600, later: 309_600, named: true, laterPoints: 12 } }
const outBare = goodLife({ cash: 0, holdings: [], outerIncome: 0, finances: { passive: 0, income: 0, expenses: 0, cashflow: 0 }, stamps: [], fame: undefined })

/** The table begins to wait for this player while they are reading. */
function Called({ state }: { state: GameState }) {
  const [call, setCall] = useState<Call | null>(null)
  useEffect(() => setCall({ key: 'card', title: 'Your answer', words: 'Wilhelmina of Wapping needs your answer', action: 'See the card', deadline: 0 }), [])
  return <CallContext value={call}>{book(state)()}</CallContext>
}

const card = (state: GameState, thing: Holding) => () => (
  <OnTable value><Whole state={state} opened={<><Statement state={state} me={mine(state)} at="What you own" onClose={nothing} /><HoldingSheet holding={thing} state={state} me={mine(state)} busy={false} onClose={nothing} onImprove={nothing} onSell={nothing} /></>} /></OnTable>
)

/** The bank book: as it is drawn, with everything in it, and with nothing at all. */
export const moments: Drawn[] = [
  { name: 'b book', state: drawn, show: book(drawn), drawing: { '1366x768': 'B-Money' } },
  { name: 'b what you own', state: able, show: book(able, 'What you own') },
  { name: 'b most', state: most, mine: secrets, show: book(most) },
  { name: 'b most owned', state: most, show: book(most, 'What you own') },
  { name: 'b losing money', state: losing, show: book(losing) },
  { name: 'b nothing at all', state: bare, show: book(bare) },
  { name: 'b nothing owned', state: bare, show: book(bare, 'What you own') },
  { name: 'b about to leave', state: free, show: book(free) },
  { name: 'b on another turn', state: shut, show: book(shut, 'What you own') },
  { name: 'b borrowing', state: most, show: book(most, 'Borrowing') },
  { name: 'b pension', state: most, show: book(most, 'Pension') },
  { name: 'b cover', state: most, show: book(most, 'Cover') },
  { name: 'b cash', state: most, show: book(most, 'Cash') },
  { name: 'b partner', state: most, show: book(most, 'Partner') },
  { name: 'b counting on you', state: most, show: book(most, 'Counting on you') },
  { name: 'b good life', state: out, show: book(out) },
  { name: 'b good life owned', state: out, show: book(out, 'What you own') },
  { name: 'b good life most', state: outMost, mine: secrets, show: book(outMost) },
  { name: 'b good life most owned', state: outMost, show: book(outMost, 'What you own') },
  { name: 'b looking back', state: outMost, show: book(outMost, 'Looking back') },
  { name: 'b good life nothing', state: outBare, show: book(outBare) },
  { name: 'b do it up', state: out, show: card(out, shop) },
  { name: 'b called away', state: able, show: () => <Called state={able} /> },
  { name: 'b old frame', state: able, show: alone(able) },
  { name: 'b old frame good life', state: outMost, show: alone(outMost) },
]
