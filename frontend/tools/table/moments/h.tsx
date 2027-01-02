import { useEffect, useState } from 'react'
import type { GameState, Mine, Partner, Player, Quote, Rates, Residency } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { useGuide } from '../../../src/scene/town/guide'
import { setTips } from '../../../src/ui/guide/tips'
import { Hud } from '../../../src/ui/Hud'
import { gift, ground, heard, suit } from '../../../src/ui/logic/testLife'
import { stamps } from '../../../src/ui/logic/testState'
import { useSettled } from '../../../src/ui/turn/settled'
import { fetchDealt } from '../../../src/ui/table/stages/dealt'
import { LastBuys } from '../../../src/ui/turn/BeforeRoll'
import { Welcome } from '../../../src/ui/turn/First'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'

await Promise.all([fetchDealt(), Welcome.fetch(), LastBuys.fetch()]) // as a game has them by then

/** The whole game, with a slip by the dice pressed if there is a `press`, by the start of its words. */
export function InGame({ press }: { press?: string }) {
  useState(() => {
    sessionStorage.clear() // what is told once is told at every size
    setTips(true)
    useGame.setState({ status: 'open', letters: null, error: null })
    useSettled.setState({ missed: '', stay: '', landmarks: '', arrived: '' })
    useBoard.setState({ wide: false, looking: false, picture: 'drawn' })
    useGuide.setState({ open: false, at: null, asked: false })
  })
  useEffect(() => {
    if (press && !document.querySelector('dialog[open]')) [...document.querySelectorAll<HTMLElement>('#current-move button')].find(({ textContent }) => textContent?.trim().startsWith(press))?.click()
  }, [press])
  return <Hud />
}

const moment = (name: string, state: GameState, press?: string, mine?: Mine, more: Partial<Drawn> = {}): Drawn => ({ name: `h ${name}`, state, mine, show: () => <InGame press={press} />, ...more })

const LONGEST = 'Maximilian-Alexander'
/** With the longest names there may be. */
const long = (state: GameState): GameState => ({ ...state, players: state.players.map((player, i) => ({ ...player, name: i % 2 ? 'Dame Wilhelmina-Jane' : LONGEST })) })

const quote: Quote = { plan: 'pay', name: 'Payslip Protector', about: 'Pays your salary while you look for work.', print: 'Not if you saw it coming.', for: 'losing your job', premium: 120, months: 6, excess: 300, limit: 9000, loss: 12_000, typical: 7000, claims: 12, customers: 200 }
const rates: Rates = { base: 50, fix: 55, offer: true, decisionIn: 2, dealsIn: 12, last: null, forecast: { title: 'Prices are going up', body: 'The bank is thinking about it.', prices: 2, jobs: 1, tone: 1 } } as Rates
const moved = { ...rates, offer: false, decisionIn: 4, last: { id: 'd', from: 40, to: 50, title: '', body: '' } } as Rates
const partner: Partner = { name: 'Ada', job: 'vet', status: 'seeing', since: 1, clues: ['Ada mends coats that other people would throw away.', 'Ada told the whole table what the neighbours paid for their kitchen.'], wedding: 9000 }
const residency: Residency = { place: { id: 'bay', name: 'The Grove', category: 'hotel' } as Residency['place'], nightly: 400, nights: 4, cost: 1600, fee: 2800, longest: 6, months: [{ text: 'You met somebody at breakfast who knows somebody.', brought: 2800 }], spent: 1600, brought: 2800 }
const late = { tax: 1400, fines: 300, interest: 60, monthly: 300, next: 120, left: 2 }
const ministry = { untaxed: 1380, free: 1000, rate: 40, toCome: 152, pot: 60, saving: true, dueIn: 1, late } as Player['ministry']
const vat = { turnover: 95_000, line: 90_000, trades: [], late: { owed: 2400, penalty: 240, monthly: 500, next: 300, left: 2 } } as unknown as Player['vat']
const home = { id: 'home', name: 'Mortgage', balance: 88_000, payment: 440 }
const bees = { id: 'bees', name: 'Beekeeping', monthly: 90, spent: 450, paydays: 5, done: true, gives: 'You know a great deal about bees, and they know you.', sells: 400, kit: 300 } as Player['hobby']
const credit = { score: 500, saved: 0, proven: false, cooling: 0, marks: [] }

const settling: Partial<Player> = { ministry, vat, insurance: { quote, policies: [], past: [] }, partner, residency, hobby: bees, loans: [home], credit }
const letter = { title: 'A very plain envelope', body: 'The Cabinet Office is sorry to trouble you. People have been putting your name forward for some time, and one of them used both sides of the paper. Would you be content for it to go on to the King, for a knighthood? There are no wrong answers, as long as they are in writing.', answers: ['Accept, as Sir', 'Accept, as Dame', 'Accept, and use no title', 'Decline'] }
const papers = { reputation: 55, style: 'builder' as const, name: 'Known', about: '', why: 'People know your name.', since: 1, past: [{} as never], news: { change: -3, text: 'Your cousin has told a newspaper about the Christmas with the two turkeys, and has sold them the photographs.' } } as Player['fame']
const sea = { id: 'sea' as const, title: 'The sea', body: 'The sea is rising. It has not said why.', phase: 'coming' as const, left: 1, dreamOff: 0, lines: [] }
const bust = (name: string) => ({ id: name, name, kind: 'bust' as const, title: '', body: '', price: 0, turn: 200, stakes: [{ playerId: 'me', kept: 400, paid: 6000, sold: 0, takings: 0 }] })
const over = suit({ id: 'over', fromId: 'rafe', phase: 'over', outcome: { ...heard, changes: [{ playerId: 'rafe', change: 2 }, { playerId: 'me', change: -3 }] } })
const busy = (): GameState => goodLife({ fame: papers, dreamLife: { news: 'The horses have won a rosette, and one of them has eaten it.' } as Player['dreamLife'], dreamTurn: 150 }, { suits: [over], endings: [bust('Second Sock')], world: sea })

export const arrived = (patch: Partial<Player> = {}) => goodLife({
  escapedTurn: 200, outerIncome: 670_000, cash: 640_000, stamps: [], fame: undefined, credit: { ...credit, score: 640 },
  carried: { paid: 670_000, cleared: 30_000, loans: ['Student loan'] } as Player['carried'],
  holdings: [{ id: 'c', kind: 'business', class: 'cafe', name: 'Concept cafe', price: 9_000_000, mortgage: 0, cashflow: 286_000, qty: 1 }, { id: 's', kind: 'shares', class: 'CRMP', name: 'Crumpet Logic', price: 1200, mortgage: 0, cashflow: 324_000, qty: 230 }], ...patch,
})
const passed = { passed: [{ playerId: 'bart', why: 'redundancy', left: 1 }] } as Partial<GameState>
const missed = { turns: 2, offers: ['Concept cafe', 'A lock-up garage'], more: 3, before: 10_741, after: 8_200, settled: ['Rafe'], tax: 152 }

/** What a turn begins with: nothing but slips on the things, and by the dice what can be settled. */
export const moments: Drawn[] = [
  moment('calm', goodLife({ cashMoves: [{ change: -30_000, why: 'Student loan repaid' }], fame: { ...goodLife().players[0].fame!, name: 'Known', why: 'They have heard of you.', since: 200 } }), undefined, undefined, { drawing: { '1366x768': 'B-Turn', '390x844': 'B-PhoneTurn', '844x390': 'B-TurnSide' }, apart: { 'book 844x390': 'the drawing counts its slip with it' } }),
  moment('calm in The Grind', evening({}), undefined, undefined, { drawing: { '390x844': 'B-GrindPhone' } }),
  moment('about to leave The Grind', evening({ finances: { passive: 6400, income: 14_800, expenses: 6173, cashflow: 8627 } })),
  moment('one thing to settle', evening({ insurance: { quote, policies: [], past: [] }, loans: [home] })),
  moment('everything to settle', long(evening(settling, { rates })), undefined, { hidden: { things: ['A loft'], tax: 4000, interest: 200, penalty: 800, total: 5000, later: 9000, laterPoints: 4, asking: true } } as Mine),
  moment('a case to answer', long(goodLife({ boostTurns: 1 }, { suits: [suit({ fromId: 'rafe' })] }))),
  moment('a present', long(goodLife({ gifts: [gift({ fromId: 'rafe' })], grounds: [ground({ byId: 'rafe' })] }))),
  moment('much news', busy()),
  moment('a new rate', evening({ loans: [home] }, { rates: moved })),
  moment('a second turn and somebody passed', evening({}, { ...passed, race: { ...evening().race!, second: true } })),
  moment('welcome', arrived(), 'Welcome', { arrival: 'Nobody ever asked where the first deposit came from.' } as Mine),
  moment('away', long(goodLife({ missed })), 'While you'),
  moment('a letter in confidence', goodLife({}, {}), undefined, { honours: { letter } } as Mine),
  moment('letters from the Ministry', evening({ ministry: { ...ministry, late: undefined, news: { title: 'A brown envelope', body: 'It is the kind with a little window that nobody wants to open. The Ministry of Brown Envelopes writes: you have income that nobody has taxed. Tell us by 5 October. You have now told them, and that costs nothing.' } } as Player['ministry'], vat: { turnover: 95_000, line: 90_000, trades: [], registered: true, news: { title: 'You are registered', body: 'Your businesses charge VAT from today.' } } as unknown as Player['vat'] })),
  moment('sleeping in the car', evening(), undefined, { sleeping: { inCar: true, home: 900, costs: 120, goHome: 450, paydays: 1, left: 2, saved: 780, cost: 0, news: 'The windows had frost on the inside.' } } as Mine),
  moment('a part to build', goodLife({ cash: 3_000_000, building: { cost: 2_000_000 } as Player['building'] }, { landmarks: [{ id: 'ferry', name: 'The Ferry', does: 'Visits cost half.', parts: [], of: 4, open: true }] as unknown as GameState['landmarks'] })),
  moment('asked about tax', evening(), undefined, { hidden: { things: ['A loft'], tax: 4000, interest: 200, penalty: 800, total: 5000, later: 9000, laterPoints: 4, asking: true } } as Mine),
  moment('a last turn', goodLife({ cash: 6_500_000, stamps: stamps(3) }, { closing: { left: 1, total: 2 } as GameState['closing'] })),
  moment('a dream to reach', goodLife({ cash: 6_500_000, stamps: stamps(11), pos: 30 })),
  moment('wings', goodLife({ learnt: [{ kind: 'wings' }] as Player['learnt'] })),
  moment('card cover', evening({ insurance: { quote, policies: [], past: [] } }), 'Insurance offer'),
  moment('card rate', evening({ loans: [home] }, { rates }), 'Fix your rate'),
  moment('card late', evening({ ministry }), 'Your tax return'),
  moment('card VAT', evening({ vat }), 'You have yet'),
  moment('card hobby', evening({ hobby: bees }), 'Your hobby'),
  moment('card partner', evening({ partner }), 'You are seeing'),
  moment('card hotel', evening({ residency }), 'Your hotel'),
  moment('card case', long(goodLife({}, { suits: [suit({ fromId: 'rafe' })] })), 'Dame', { evidence: { w1: 'You have a letter that gave warning in March, and your reply, which says thank you.' } } as Mine),
  moment('card grounds', long(goodLife({ grounds: [ground({ byId: 'rafe' })] })), 'Take '),
  moment('card present', long(goodLife({ gifts: [gift({ fromId: 'rafe' })], grounds: [ground({ byId: 'rafe' })] })), 'A present'),
  moment('card dream', goodLife({ cash: 6_500_000, stamps: stamps(11), reserved: 600_000 }), 'Buy Equestrian'),
  moment('card letter', goodLife(), letter.title, { honours: { letter } } as Mine),
  moment('card news', busy(), 'Read the news'),
]
