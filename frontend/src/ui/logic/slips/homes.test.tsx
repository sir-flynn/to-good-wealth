import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { GameState, Mine, Player } from '../../../net/protocol'
import { useGame } from '../../../net/store'
import { fetchWords } from '../../dinner/later'
import { TheMove } from '../../turn/testMove'
import { ground, gift, heard, suit } from '../testLife'
import { holding, player, race, stamps, state } from '../testState'
import { type HomeName, HOMES, piecesOf } from './homes'
import { onTop, slipsFor } from '.'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})
const begun = useGame.getInitialState()
afterEach(() => { vi.unstubAllGlobals(); Object.assign(begun, { mine: null }) })

const bea = player({ id: 'bea', name: 'Bea' })
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,:;])/g, '$1')
const out = (patch: Partial<Player> = {}) => player({ ring: 'outer', fame: { reputation: 50, style: 'builder', name: 'Known', about: '', why: 'They have heard of you.', since: 1, past: [{} as never] }, ...patch })
const quote = { plan: '', name: 'Payslip Protector', about: '', print: '', for: 'losing your job', premium: 120, months: 6, excess: 300, limit: 9000, loss: 12_000, typical: 7000, claims: 12, customers: 200 }
const rates = { base: 50, fix: 55, offer: true, decisionIn: 2, dealsIn: 12, last: null, forecast: { title: '', body: '', prices: 2, jobs: 1, tone: 1 as const } }
const home = { id: 'home', name: 'Mortgage', balance: 88_000, payment: 440 }
const place = { id: 'grove', name: 'The Grove', category: 'hotel' as const } as never
const stay = { place, nightly: 400, nights: 4, cost: 1600, longest: 6, months: [], spent: 1600, brought: 0 }
const partner = { name: 'Kit', job: 'vet', status: 'seeing' as const, since: 1, clues: ['Kit mends coats.'], wedding: 0 }
const late = { tax: 1400, fines: 300, interest: 60, monthly: 300, next: 120, left: 2 }
const letter = { title: 'Your return has gone', body: 'It was sent and paid.' }
const ministry = (patch: object) => ({ untaxed: 1380, free: 1000, rate: 40, toCome: 152, pot: 60, saving: true, dueIn: 3, ...patch }) as Player['ministry']
const hidden = { things: ['A loft'], tax: 4000, interest: 200, penalty: 800, total: 5000, later: 9000, laterPoints: 4 }
const jam = { id: 'JAM', name: 'Jam', about: '', price: 21, reports: [] }
const happened = (kind: string, ref: string) => [{ seq: 4, kind, playerId: 'bea', otherId: 'me', ref, shot: 1 }] as unknown as GameState['happenings']

beforeAll(async () => { await fetchWords() }) // which a game does as somebody is asked

/** A turn on which each has something to say, and a few words of it. */
const TURNS: Record<HomeName, [me: Player, said: RegExp, game?: Partial<GameState>, mine?: Partial<Mine>]> = {
  suit: [out(), /Bea is taking you to court/, { suits: [suit()] }],
  gift: [out({ gifts: [gift()] }), /A present from Bea/],
  grounds: [out({ grounds: [ground()] }), /Bea to court/],
  tax: [player({ ministry: ministry({ late }) }), /Your tax return is late/],
  vat: [player({ vat: { turnover: 9, line: 9, trades: [], late: { owed: 2400, penalty: 240, monthly: 500, next: 300, left: 2 } } as unknown as Player['vat'] }), /You have yet to register for VAT/],
  dream: [out({ cash: 9_000_000, stamps: stamps(8), reserved: 100 }), /Buy Starbonne\?/],
  cover: [player({ insurance: { quote, policies: [], past: [] } }), /Insurance offer: Payslip Protector/],
  rate: [player({ loans: [home] }), /5\.5%/, { rates }],
  stay: [player({ residency: { ...stay, months: [{ text: 'Lovely towels.' }] } }), /The Grove/],
  hobby: [player({ hobby: { id: 'bees', name: 'Beekeeping', monthly: 90, spent: 450, paydays: 5, done: true, gives: '' } as Player['hobby'] }), /Beekeeping/],
  partner: [player({ partner }), /You are seeing Kit, a vet/],
  asked: [player(), /The Ministry has a question|would like to know about £4,000/, {}, { hidden: { ...hidden, asking: true } }],
  honour: [out(), /A very plain envelope/, {}, { honours: { letter: { title: 'A very plain envelope', body: '', answers: [] } } }],
  invitation: [out(), /A card too thick to bend/, {}, { dinner: { invitation: { id: 'dinner-9', title: 'A card too thick to bend', body: '', answers: ['Accept', 'Decline'] } } }],
  dinner: [out(), /Three chairs are free/, {}, { dinner: { table: { id: 'dinner-9', title: 'Three chairs are free', body: '', seats: [{ label: 'By the rail' }, { label: 'By the door', cost: 9000 }, { label: 'At the end' }] } } }],
  sleeping: [player(), /You are sleeping in the car/, {}, { sleeping: { inCar: true, home: 900, costs: 1, goHome: 1, paydays: 1, left: 2, saved: 9, cost: 0 } }],
  part: [out({ cash: 3_000_000, building: { cost: 2_000_000 } as Player['building'] }), /a part of a landmark|The Ferry/, { race: race(), landmarks: [{ id: 'ferry', name: 'The Ferry', does: 'Visits cost half.', parts: [], of: 4, open: true }] as unknown as GameState['landmarks'] }],
  ministry: [player({ ministry: ministry({ news: letter }) }), /Your return has gone/],
  registered: [player({ vat: { turnover: 9, line: 90, trades: [], registered: true, news: letter } as unknown as Player['vat'] }), /Your return has gone/],
  verdict: [out(), /You lost in court to Bea, over cheap building work next door\. You pay Bea £162,500\. Your name goes down by 3\./, { suits: [suit({ phase: 'over', outcome: heard })] }],
  world: [player(), /The sea is rising\. It has not said why\. It arrives next round and lasts three\./, { world: { id: 'sea', title: 'The sea', body: 'The sea is rising. It has not said why.', phase: 'coming', left: 1, dreamOff: 0, lines: [] } }],
  quarters: [out(), /Bea has taken the Harbour from you, by £5,000 a payday\./, { quarters: [{ id: 1, name: 'The Harbour', runnerId: 'bea', strengths: [{ playerId: 'bea', pays: 5000 }] }] as unknown as GameState['quarters'], happenings: happened('quarter-taken', '1') }],
  landmark: [out(), /Bea paid for the last part of the Ferry\./, { landmarks: [{ id: 'ferry', name: 'The Ferry', does: 'Visits cost half.', parts: [], of: 4 }] as unknown as GameState['landmarks'], happenings: happened('landmark-done', 'ferry') }],
  row: [player(), /In the papers\. Nobody may have a lock\./, { row: { id: 'r', story: 'permits', here: 'Quorrow', other: 'Perrimund', phase: 'papers', title: 'Quiet locks', body: 'Nobody may have a lock.', left: 2, lines: [] } }],
  dreamLife: [out({ dreamLife: { news: 'A horse has won a rosette.' } as Player['dreamLife'] }), /A horse has won a rosette\./],
  hobbyNews: [player({ hobbyNews: 'The bees have left.' }), /The bees have left\./],
  famous: [out({ craze: { name: 'The toast', minutes: 30, in: 2 } as unknown as Player['craze'] }), /People will reach you before anything/],
  stage: [player(), /The last lap\./, { closing: { left: 2 } }],
  rates: [player({ loans: [home] }), /The bank's rate went up to 5%\./, { rates: { ...rates, offer: false, decisionIn: 4, last: { id: 'd', from: 40, to: 50, title: '', body: '' } } }],
  ending: [player(), /Pop went bust\. You held on/, { endings: [{ id: 'e', name: 'Pop', kind: 'bust', title: '', body: '', price: 0, turn: 9, stakes: [{ playerId: 'me', kept: 10, paid: 300, sold: 0, takings: 0 }] }] }],
  papers: [out({ fame: { ...out().fame!, news: { change: -3, text: 'A cousin has talked.' } as never } }), /A cousin has talked\. Reputation -3\. That was your family's doing, not yours\./],
  credit: [player({ credit: { score: 430, saved: 0, proven: false, cooling: 0, marks: [{ turn: 9, change: -40, why: 'You missed a payment.' }] } as unknown as Player['credit'] }), /Your credit score is down 40 to 430\. You missed a payment\./],
  known: [out({ fame: { ...out().fame!, past: [], since: 9 } }), /People out here have heard of you\. Your reputation starts at 50\. Known: they have heard of you\./],
  wedding: [player({ partner: { ...partner, status: 'married', since: 9, truths: ['Kit is careful.'] } }), /You are married to Kit\. Kit is careful\./],
  case: [out(), /Your case against Bea: Bea has to answer/, { suits: [suit({ fromId: 'me', toId: 'bea' })] }],
  hotel: [player({ residency: stay }), /You are staying at The Grove\. Your first month is paid for\./],
  borrowed: [player({ dear: { limit: 1, room: 1, price: 1, past: [{ lent: 2000, cost: 400, paydays: 2, bought: ['Flat'], brought: 300, ended: 'repaid', turn: 9 }] } as unknown as Player['dear'] }), /£2,000 from .* cost you £400 in 2 paydays\./],
  coverEnded: [player({ insurance: { quote: null, policies: [], past: [{ id: 'p', name: 'Payslip Protector', for: 'losing your job', taken: true, paid: 600, claimed: 0, turn: 9 }] } }), /You paid £600 for Payslip Protector and never claimed\./],
  deal: [player({ lastDeal: { fixed: true, rate: 45, saved: 210, paydays: 6 } }), /You fixed at 4\.5% and saved £210/, { rates }],
  reply: [out(), /The Cabinet Office thanks you\./, {}, { honours: { reply: 'The Cabinet Office thanks you.' } }],
  evening: [out(), /You had paid\. You pay £9,000\. Your reputation goes up by 1\./, {}, { dinner: { reply: { id: 'dinner-9', kind: 'dined', text: 'You had paid.', cash: -9000, name: 1 } } }],
  near: [out(), /People are saying good things\./, {}, { honours: { near: 'People are saying good things.' } }],
  again: [player(), /You go again: this is your second turn of the round\./, { race: { ...race(), second: true } }],
  dice: [player({ boostTurns: 1 }), /Extra dice this turn.* Choose how many to roll\./],
  lesson: [player({ car: { lesson: 'You got away with it.' } as Player['car'] }), /You got away with it\./],
  car: [player({ car: { ticking: true } as Player['car'] }), /The engine is ticking\./],
  hobbyCosts: [player({ hobby: { id: 'bees', name: 'Beekeeping', monthly: 90, spent: 270, paydays: 3, gives: '' } }), /Beekeeping: £90 a payday\. 3 of 5 so far\./],
  taxToCome: [player({ ministry: ministry({}) }), /Tax to come: £152, .*You have set £60 aside\./],
  turnover: [player({ vat: { turnover: 70_000, line: 90_000, trades: [] } as unknown as Player['vat'] }), /Turnover: £70,000 a year\./],
  hidden: [player(), /The Ministry does not know about £4,000 of tax\./, {}, { hidden }],
  holds: [player({ holdings: [holding({ kind: 'shares', class: 'JAM', name: 'Jam' })] }), /You hold shares in Jam at £21/, { companies: [jam] }],
  contract: [player({ contract: { rowId: 'r', title: 'Breakfast for two', each: 4000, base: 90_000, had: 0 } }), /Breakfast for two: pays nothing more/],
  rowBill: [player({ rowBill: { title: 'Quiet locks', dues: [500, 400] } }), /Quiet locks\. Still to pay: £900 over 2 paydays, £500 at the next\./],
  runway: [player({ finances: { passive: 0, income: 1000, expenses: 1500, cashflow: -500 } }), /You lose £500 a month\. Your savings last 6 paydays\./],
  aim: [player(), /Roll to move\. Buy things that pay you every month/],
  loans: [player({ credit: { score: 500, saved: 0, proven: false, cooling: 0, marks: [] } }), /The bank lends up to £8,000/],
  market: [player(), /There is a stock market here too\./, { companies: [jam] }],
  repay: [player({ cash: 3500, loans: [{ id: 'card', name: 'Credit card', balance: 1500, payment: 45 }] }), /Repaying your credit card would cut/],
  pension: [player({ pension: { rate: 0, pot: 0, own: 0, employer: 0, years: 1 } as Player['pension'] }), /Your job comes with a pension/],
}
const ELSEWHERE: Partial<Record<HomeName, string>> = { dream: 'the frame has a slip for it on everybody\'s turn' }

const turnOf = (name: HomeName) => {
  const [me, said, more = {}, mine] = TURNS[name]
  return { me, said, mine: (mine ?? null) as Mine | null, game: state([me, bea], { phase: 'roll', turnNo: 9, ...more }) }
}

describe.each(Object.keys(HOMES) as HomeName[])('%s', (name) => {
  const { me, said, mine, game } = turnOf(name)
  it('is said on the table', () => {
    Object.assign(begun, { mine })
    expect(words(renderToStaticMarkup(<TheMove state={game} me={me} />))).toMatch(said)
    const piece = piecesOf(game, me, mine).find((each) => each.name === name)
    if (ELSEWHERE[name]) return expect(piece).toBeUndefined()
    expect(piece?.words).toMatch(HOMES[name].mark && !HOMES[name].inside ? /\w/ : said)
  })
  it('fits on a slip, and is only on a thing that this player has', () => {
    for (const piece of piecesOf(game, me, mine)) {
      expect(piece.laptop.length).toBeGreaterThan(0)
      expect(piece.laptop.length).toBeLessThanOrEqual(56)
      expect(piece.phone.length).toBeGreaterThan(0)
      expect(piece.phone.length).toBeLessThanOrEqual(14)
      expect(me.ring === 'inner' ? 'plate' : 'keys').not.toBe(piece.on)
    }
  })
})

it('has nothing on a calm turn that sticks out, and nothing at all when it is not this player who rolls', () => {
  const me = player({ loans: [], stamps: stamps(1) })
  const game = state([me, bea], { phase: 'roll', turnNo: 1 })
  expect(piecesOf(game, me, null).every(({ quiet }) => quiet)).toBe(true)
  expect(onTop(slipsFor(game, me, null).keys)).toBeNull()
  const { me: loser, game: busy, mine } = turnOf('runway')
  expect(piecesOf({ ...busy, turnId: 'bea' }, loser, mine)).toEqual([])
  expect(piecesOf({ ...busy, phase: 'card' }, loser, mine)).toEqual([])
})

it('says that they leave The Grind next, which is the only aim that sticks out', () => {
  const me = player({ finances: { passive: 2000, income: 4000, expenses: 1000, cashflow: 3000 } })
  expect(onTop(slipsFor(state([me], { phase: 'roll' }), me, null).keys)?.slip.laptop).toBe('You leave next turn')
})

it('gives one piece of advice, and none beside something to settle', () => {
  const me = player({ cash: 3500, loans: [{ id: 'card', name: 'Credit card', balance: 1500, payment: 45 }], pension: { rate: 0, pot: 0, own: 0, employer: 0, years: 1 } as Player['pension'] })
  const advice = (patch: Partial<Player> = {}) => piecesOf(state([{ ...me, ...patch }], { phase: 'roll', companies: [jam], turnNo: 9 }), { ...me, ...patch }, null).filter(({ rank, quiet }) => rank === 'advice' && !quiet).map(({ name }) => name)
  expect(advice()).toEqual(['market'])
  vi.stubGlobal('sessionStorage', { getItem: () => JSON.stringify({ code: 'ABCD', turnNo: 4 }), setItem() {} })
  expect(advice()).toEqual(['repay'])
  expect(advice({ partner })).toEqual([])
})

it('tells once what is told once, and again in a rematch', () => {
  const { me, game } = turnOf('world')
  const tells = (told: unknown) => {
    vi.stubGlobal('sessionStorage', { getItem: () => JSON.stringify(told), setItem() {} })
    return piecesOf(game, me, null).some(({ name }) => name === 'world')
  }
  expect(tells(null)).toBe(true)
  expect(tells({ code: 'ABCD', turnNo: 9 })).toBe(true) // the page was reloaded
  expect(tells({ code: 'ABCD', turnNo: 8 })).toBe(false)
  expect(tells({ code: 'ABCD', turnNo: 40 })).toBe(true)
})

it('shows on a place card what became of somebody, for a round and to everybody alike', () => {
  const ada = player({ id: 'ada', name: 'Ada', ring: 'outer', escapedTurn: 8 })
  const seats = (patch: Partial<GameState>) => slipsFor(state([ada, bea], patch), bea, null).seats.map(({ words }) => words)
  expect(seats({ turnNo: 9 })).toEqual(['Ada has escaped The Grind'])
  expect(seats({ turnNo: 10 })).toEqual([])
  expect(seats({ turnNo: 20, passed: [{ playerId: 'bea', why: 'redundancy', left: 1 }] as GameState['passed'] })).toEqual(['Bea missed a turn'])
  expect(seats({ turnNo: 20, turnId: 'bea', phase: 'roll', race: { ...race(), second: true } })).toEqual(['Bea has a second turn'])
})
