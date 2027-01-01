import { useEffect, useState } from 'react'
import type { Dream, DreamLife, GameState, Player, Residency, Stamp } from '../../../src/net/protocol'
import { useAway } from '../../../src/scene/world/away'
import { DreamSheet } from '../../../src/ui/table/sheets/dream'
import { PassportSheet } from '../../../src/ui/table/sheets/passport'
import { CallContext } from '../../../src/ui/turn/CallContext'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'
import { Whole } from '../Whole'

const nothing = () => {}

const DRAWN: Stamp[] = [
  { name: 'Hawksmoor Air Street', category: 'restaurant' }, { name: 'Corinthia London', category: 'hotel' }, { name: 'Brocket Hall', category: 'club' }, { name: 'Gave back' }, { name: 'Fifteen minutes' },
]
/** The longest names there are, and one of every mark. */
const LONG: Stamp[] = [
  { name: 'Bread Street Kitchen & Bar - Edinburgh', category: 'restaurant' }, { name: 'Four Seasons Resort Dubai at Jumeirah Beach', category: 'hotel' }, { name: "Arnold Palmer's Bay Hill Club & Lodge", category: 'club' },
  { name: 'B. at Byblos Lounge Bar Saint-Tropez', category: 'bar' }, { name: 'Los Angeles International Airport', category: 'airfield' }, { name: 'Torrey Pines Golf Course: South Course', category: 'landmark' },
  { name: 'Carmel-by-the-Sea', category: 'store' }, { name: 'Port Hercule', category: 'harbour' }, { name: 'Founded a good cause' }, { name: 'A small silver brooch' }, { name: 'Rang the bell' }, { name: 'Fifteen minutes' },
]
const TWENTY = Array.from({ length: 20 }, (_, i): Stamp => ({ ...LONG[i % LONG.length], name: i < LONG.length ? LONG[i].name : `Place ${i}` }))

const ESTATE: Partial<Dream> = {
  name: 'The equestrian estate', location: 'The Cotswolds, England', blurb: 'Honey stone stables, a proper arena and a horse who has opinions about the time you call breakfast.',
  brings: 'Every payday there is one chance in five of a rosette, which does your name good. Hay costs a little.',
}
const PARK: Partial<Dream> = {
  id: 'namesake-park', name: 'The park with your name on it', location: 'The Berkshire Downs, England', price: 4_500_000, stamps: 12, value: 200_000, yearly: true, now: 4_050_000,
  blurb: 'Eight bedrooms, tall chimneys and racehorses past the window at seven every morning. Not one of them has asked how you slept.',
  day: 'You swim before anybody rings. When you give the address, there is a small pause, and then they find you a table.',
  brings: 'Whatever the press or a problem does, your name never falls more than 5 below where it stood that day. A class comes to walk, too.',
}
const wanting = (state: GameState, dream: Partial<Dream>): GameState => ({ ...state, dreams: [{ ...state.dreams[0], ...dream }], players: state.players.map((player) => ({ ...player, dreamId: dream.id ?? player.dreamId })) })

const LIFE: DreamLife = {
  paydays: 14, money: 1_266_000, points: 3, pays: -4000, paysFor: 'Hay',
  did: [
    { turn: 210, text: 'The friend with the terrible swing knows somebody who is selling. He has been all over it, and there is nothing wrong with it. His swing, he says, is another matter.', money: 1_200_000 },
    { turn: 214, text: 'A rosette, for turning up.', points: 1 }, { turn: 220, text: 'They cut your line in the film, and sent a cheque.', money: 66_000 }, { turn: 226, text: 'Another rosette.', points: 1 },
    { turn: 231, text: 'A postcard you had forgotten sending has reached everybody you know. It says “Nothing to report.” They are at work, in the rain, and have read it twice.' }, { turn: 238, text: 'A bench has your name on it.', points: 1 },
  ],
  soon: [{ text: 'A wrong answer, crossed out for you', left: 2 }, { in: 1, text: 'The film opens' }, { in: 4, text: 'A buyer, offering a fifth more than something of yours is worth' }],
}

const STAY: Residency = {
  place: { id: 'dubai', name: 'Four Seasons Resort Dubai at Jumeirah Beach', category: 'hotel' } as Residency['place'], nightly: 1200, nights: 30, cost: 36_000, longest: 6, spent: 108_000, brought: 0,
  months: [{ text: 'A quiet month.' }, { text: 'The hotel runs a small club for its residents. There is a list on the wall of where they are going next, and there are spaces on it.', stamp: 'Carmel-by-the-Sea' }],
}

/** The table begins to wait for them while something is open. */
function Needed({ state }: { state: GameState }) {
  const [call, setCall] = useState<Parameters<typeof CallContext>[0]['value']>(null)
  useEffect(() => setCall({ key: 'asked', words: 'Wilhelmina of Wapping needs your answer', action: 'See the card', deadline: 0 } as never), [])
  return <CallContext value={call}><Whole state={state} opened={<PassportSheet state={state} me={state.players[0]} onClose={nothing} />} /></CallContext>
}

const passport = (name: string, me: Partial<Player>, more: Partial<Drawn> & { state?: GameState } = {}): Drawn => {
  const state = more.state ?? wanting(goodLife(me), ESTATE)
  return { name: `c passport ${name}`, ...more, state, show: () => <Whole state={state} opened={<PassportSheet state={state} me={state.players[0]} onClose={nothing} />} /> }
}
/** With the way to where it really is, which takes the most room. */
const picture = (name: string, state: GameState, more: Partial<Drawn> = {}): Drawn => ({
  name: `c picture ${name}`, ...more, state,
  show: () => {
    useAway.setState({ destinations: state.dreams.map(({ id, name: called }) => ({ id, name: called })) as never })
    return <Whole state={state} opened={<DreamSheet state={state} me={state.players[0]} onClose={nothing} />} />
  },
})

export const moments: Drawn[] = [
  passport('some', { stamps: DRAWN }, { drawing: { '1366x768': 'B-Money' } }),
  passport('none', { stamps: [] }),
  passport('none of twelve', {}, { state: wanting(evening({ stamps: [] }), PARK) }),
  passport('all twelve', {}, { state: wanting(goodLife({ stamps: LONG, cash: 123_456 }), PARK) }),
  passport('eleven of twelve', {}, { state: wanting(goodLife({ stamps: LONG.slice(0, 11) }), PARK) }),
  passport('seven', { stamps: LONG.slice(0, 7), residency: { ...STAY, months: [] } }),
  passport('hotel', { stamps: DRAWN, residency: STAY, taxes: { abroad: { days: 45, limit: 90, left: 6, due: 96_000, year: 3, suite: 30 } } as Player['taxes'] }),
  passport('hotel, on the turn of another', {}, { state: wanting(goodLife({ stamps: DRAWN, residency: STAY }, { turnId: 'rafe', waiting: ['rafe'] }), ESTATE) }),
  passport('left a hotel', { stamps: DRAWN, pastStay: { ...STAY, ended: 'full', turn: 198 } }),
  passport('bought, and twenty', { stamps: TWENTY, dreamTurn: 150, dreamLife: LIFE }),
  { name: 'c passport while somebody waits', state: wanting(goodLife({ stamps: DRAWN }), ESTATE), show: () => <Needed state={wanting(goodLife({ stamps: DRAWN }), ESTATE)} /> },
  picture('wanted', wanting(goodLife({ stamps: DRAWN }), ESTATE)),
  picture('wanted in The Grind', wanting(evening(), ESTATE)),
  picture('longest, reserved and ready', wanting(goodLife({ stamps: TWENTY, cash: 123_456_789, reserved: 405_000 }), PARK)),
  picture('yours', wanting(goodLife({ stamps: LONG, dreamTurn: 150, dreamLife: LIFE }), PARK)),
  picture('yours today', wanting(goodLife({ stamps: LONG, dreamTurn: 200, dreamLife: { paydays: 0, did: [], soon: [] } }), ESTATE)),
  picture('none', { ...evening({ dreamId: '' as never }) }),
]
