import { useState } from 'react'
import type { Card, Dream, DreamId, GameState, Mine, Place, PlaceCategory, Player } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { useGuide } from '../../../src/scene/town/guide'
import { setTips } from '../../../src/ui/guide/tips'
import { Hud } from '../../../src/ui/Hud'
import { quarter } from '../../../src/ui/logic/testEmpire'
import { card, holding, score, stamps } from '../../../src/ui/logic/testState'
import { Emblem } from '../../../src/ui/table/emblems/Emblem'
import type { EmblemName } from '../../../src/ui/table/emblems/names'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'

function InGame() {
  useState(() => {
    setTips(true)
    useGame.setState({ status: 'open', letters: null })
    useBoard.setState({ wide: false, looking: false, picture: 'drawn' })
    useGuide.setState({ open: false, at: null, asked: false })
  })
  return <Hud />
}

const moment = (name: string, state: GameState, more: Partial<Drawn> = {}): Drawn => ({ name: `l ${name}`, state, show: () => <InGame />, ...more })
const dealt = (it: Partial<Card>, patch: Partial<Player> = {}, make = evening, more: Partial<GameState> = {}) => make(patch, { phase: 'card', card: card({ id: 'l', ...it }), ...more })
/** The same for whoever looks on while Rafe has it. */
const watched = (it: Partial<Card>, more: Partial<GameState> = {}) => dealt(it, {}, goodLife, { turnId: 'rafe', waiting: ['rafe'], ...more })

const place = (name: string, category: PlaceCategory): Place => ({ id: name, name, category, lat: 0, lng: 0 })
const going = (name: string, category: PlaceCategory, cost: number, body: string, kind: Card['kind'] = 'splurge'): Partial<Card> => ({ kind, title: name, body, cost, place: place(name, category) })
const LONGEST_PLACE = 'Four Seasons Resort Dubai at Jumeirah Beach'
const dinner = going('Hawksmoor Air Street', 'restaurant', 180, 'Phone away, napkin on, order the thing you cannot pronounce.')
const trip = going(LONGEST_PLACE, 'hotel', 85_000, 'Nobody here needs anything from you except a decision about pudding.', 'visit')

const hotel = place('The Grove', 'hotel')
const residency = { place: hotel, nightly: 190, nights: 28, cost: 5320, fee: 9310, longest: 6, months: [], spent: 0, brought: 0 }
const stay: Partial<Card> = { kind: 'residency', title: 'The Grove', cost: 5320, place: hotel, residency, body: 'Three firms in your line of work hold their away days here, one after another. A friend has given you the dates and the name of whoever books the help.' }
const grand = { ...residency, place: place(LONGEST_PLACE, 'hotel'), nightly: 9500, cost: 266_000, fee: undefined, longest: 4 }

const giving: Partial<Card> = { kind: 'giving', title: 'Give a little back', body: 'A tenth of a month’s salary, to people who will notice it.', cost: 680, gift: 850 }
const founding: Partial<Card> = { kind: 'giving', title: 'Found a good cause', body: 'Half a payday, doing something useful with your name nowhere on the building.', cost: 335_000, gift: 560_000 }

const ESTATE: Dream = { ...goodLife().dreams[0], name: 'The equestrian estate', brings: 'Every payday there is one chance in five of a rosette, which does your name good. Hay costs a little.' }
const PARK: Dream = { ...ESTATE, id: 'namesake-park' as DreamId, name: 'The park with your name on it', price: 9_000_000, stamps: 12 }
const FOREST: Dream = { ...ESTATE, id: 'ancient-forest' as DreamId, name: 'The forest you saved', price: 7_500_000, stamps: 9, brings: 'Whatever the press or a problem does, your name never falls more than 5 below where it stood that day. A class comes to walk, too.' }
const on = (dream: Dream) => ({ dreams: [dream], outer: goodLife().outer.map((space, i) => (i === 4 ? { ...space, label: dream.name, dreamId: dream.id } : space)) })
const atDream = (dream: Dream, it: Partial<Card>, patch: Partial<Player>, more: Partial<GameState> = {}) =>
  dealt({ kind: 'dream', title: dream.name, cost: dream.price, ...it }, { pos: 4, dreamId: dream.id, ...patch }, goodLife, { ...on(dream), ...more })
const READY = 'You have the money and you have the stories. All that is left is to say yes.'
const WAITING = 'Not yet. Stand at the gate for a minute. They will hold it for a tenth of the price, and you need not come back to buy it.'

const fame = { ...goodLife().players[0].fame!, reputation: 40 }
const OTHERS = [score('clem', 'Clementine', { freedom: 10, total: 15 }), score('otti', 'Ottilie', { freedom: 10, total: 15 }), score('bart', 'Bartholomew'), score('marl', 'Marlowe')]
const SCORES = [score('rafe', 'Rafe', { freedom: 10, dream: 30, total: 75, kept: 20, pays: 1_480_000, dreamTurn: 199 }), score('me', 'Maximilian', { freedom: 10, kept: 10, total: 25, pays: 286_000 }), ...OTHERS]
/** With Rafe's dream just bought. */
const rafeWon = (me: Partial<Player> = {}) => {
  const now = dealt({ kind: 'dream', title: FOREST.name, taken: true }, me, goodLife, { turnId: 'rafe', waiting: ['rafe'], dreams: [ESTATE, FOREST], scores: SCORES, closing: { left: 11 } })
  return { ...now, players: now.players.map((player) => (player.id === 'rafe' ? { ...player, dreamId: FOREST.id, dreamTurn: 199, fame, pos: 4 } : player)) }
}
const won = atDream(FOREST, { body: READY, taken: true }, { dreamTurn: 200, fame, stamps: stamps(9) }, { scores: [score('me', 'Maximilian', { freedom: 10, dream: 30, total: 60, kept: 10, pays: 286_000, dreamTurn: 200 }), score('rafe', 'Rafe', { total: 75 }), ...OTHERS], closing: { left: 11 } })

const QUARTERS = [quarter(1, { rafe: 650_000 }), quarter(2, { clem: 540_000, me: 420_000 }), quarter(3, { me: 794_000, otti: 48_000 }), quarter(4, { otti: 48_000 })]
const LAST = { kind: 'backing' as const, title: 'Your last money', body: 'Everybody has had their last turn. Which quarter does the money you have left stand behind? You choose in secret, all at once, and nothing is spent.' }
const lastMoney = (waiting: string[], patch: Partial<Player> = {}) =>
  dealt(LAST, { cash: 1_240_000, holdings: [holding({ id: 'a', quarter: 2, cashflow: 420_000, arrived: 100 }), holding({ id: 'b', quarter: 3, cashflow: 794_000 })], ...patch }, goodLife, { quarters: QUARTERS, turnId: 'otti', waiting, closing: { left: 0 } })
const has: Mine = { backing: { amount: 1_240_000, strength: 124_000 } } as Mine

const LONG_NAMES = ['Maximilian-Alexander', 'Wilhelmina of Wapping']
const long = (state: GameState): GameState => ({ ...state, players: state.players.map((player, i) => ({ ...player, name: LONG_NAMES[i % 2].slice(0, 20) })) })

const GIFT = { name: 'The Plain Bill', line: 'One page, one sum, and the date it is due. It fits on a fridge.', by: 'Rafe', byId: 'rafe', colour: '#D9B36C', turn: 199, worth: 7000, saved: 0 }

const ALL: EmblemName[] = ['plate', 'bell', 'glass', 'mask', 'anchor', 'plane', 'bag', 'arch', 'jar', 'picture', 'roofs']
const Emblems = () => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, padding: 8 }}>
    {ALL.map((name) => <div key={name} style={{ display: 'flex', gap: 4, height: 110 }}><Emblem name={name} /><span style={{ width: 96, height: 96, flex: 'none' }}><Emblem name={name} square /></span></div>)}
  </div>
)

/** A dream, a stay, an evening out, a cause, the last money, and the news that everybody is told. */
export const moments: Drawn[] = [
  { name: 'l emblems', state: evening(), show: () => <Emblems />, at: ['1366x768'] },
  moment('outing', dealt(dinner)),
  moment('outing out of reach', dealt(dinner, { cash: 40 })),
  moment('outing once more', dealt(trip, { stamps: [{ name: LONGEST_PLACE }] }, goodLife)),
  moment('outing helped', dealt({ ...trip, help: 'Your friends on the boat have a cabin spare, so the fare is paid.' }, {}, goodLife)),
  moment('outing done', dealt({ ...dinner, taken: true })),
  moment('stay', dealt(stay)),
  moment('stay out of reach', dealt(stay, { cash: 900 })),
  moment('stay in The Good Life', dealt({ ...stay, title: LONGEST_PLACE, cost: 266_000, residency: grand, body: 'The concierge has been here for thirty years and knows somebody everywhere. Guests who stay a while get taken along to things.' }, {}, goodLife)),
  moment('stay begun', dealt({ ...stay, taken: true })),
  moment('giving', dealt(giving)),
  moment('giving in The Good Life', dealt(founding, { goodwill: 2 }, goodLife)),
  moment('giving with nothing to spare', dealt(giving, { cash: 0 })),
  moment('giving done', dealt({ ...giving, taken: true })),
  moment('dream', atDream(ESTATE, { body: READY }, { cash: 6_400_000, stamps: stamps(11) })),
  moment('dream too early', atDream(PARK, { body: WAITING, reserve: 900_000 }, { cash: 1_640_000 })),
  moment('dream put down', atDream(ESTATE, { body: 'There is a small card in the window with your name on it. They have spelt it right, which is a good sign.', cost: 5_400_000 }, { reserved: 600_000 })),
  moment('dream won', won),
  moment('dream of another', rafeWon()),
  moment('dream of another with long names', long(rafeWon())),
  moment('last lap', goodLife({}, { closing: { left: 2, total: 2, why: 'flag', firstId: 'rafe' } as GameState['closing'], scores: SCORES, quarters: QUARTERS })),
  moment('last turn', goodLife({ holdings: [holding({ kind: 'business', name: 'The bakery on the corner', ways: [{ cost: 90_000, adds: 20_000, risk: 0 }] } as never)] }, { closing: { left: 1, total: 2 } as GameState['closing'], scores: SCORES })),
  moment('gift to everybody', goodLife({}, { legacy: GIFT })),
  moment('last money', lastMoney(['me', 'rafe', 'clem']), { mine: has }),
  moment('last money at most', long(lastMoney(['me'], { cash: 123_456_789 })), { mine: { backing: { amount: 123_456_789, strength: 12_345_678 } } as Mine }),
  moment('last money said', lastMoney(['rafe', 'clem']), { mine: { backing: { ...has.backing!, quarter: 3 } } as Mine }),
  moment('last money not known', lastMoney(['me'])),
  moment('others out', watched(dinner)),
  moment('others out and back', watched({ ...trip, taken: true })),
  moment('others with a stay', watched(stay)),
  moment('others giving', long(watched({ ...founding, taken: true }))),
  moment('others at a dream', { ...watched({ kind: 'dream', title: ESTATE.name, body: WAITING, cost: 6_000_000, reserve: 600_000 }), dreams: [ESTATE] }),
]
