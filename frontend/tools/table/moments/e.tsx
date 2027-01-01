import { type ReactNode, useEffect, useState } from 'react'
import { ornaments } from '../../../../backend/internal/game/content/gifts.json'
import type { GameState, Letter, Mine, Player } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useGuide } from '../../../src/scene/town/guide'
import { LandmarksDialog } from '../../../src/ui/landmarks/LandmarksDialog'
import { LettersPanel } from '../../../src/ui/letter/LettersPanel'
import { landmarks, quarter } from '../../../src/ui/logic/testEmpire'
import { race, score } from '../../../src/ui/logic/testState'
import { useAt } from '../../../src/ui/players/at'
import { TableDialog } from '../../../src/ui/players/TableDialog'
import { Reputation } from '../../../src/ui/fame/Reputation'
import { RaceDialog } from '../../../src/ui/race/RaceDialog'
import type { Call } from '../../../src/ui/logic/call'
import { CallContext } from '../../../src/ui/turn/CallContext'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'
import { Whole } from '../Whole'

const nothing = () => {}

const FARM = { id: 'city-farm' as const, name: 'The city farm', location: '', blurb: '', value: 6_000_000, price: 5_000_000, stamps: 12, lat: 0, lng: 0 }
const HOUSE = { id: 'grandvenor-house' as const, name: 'Grandvenor House', location: '', blurb: '', value: 9_000_000, price: 6_500_000, stamps: 9, lat: 0, lng: 0 }
const ESTATE = { ...goodLife().dreams[0], name: 'The equestrian estate' }
const known = (reputation: number) => ({ reputation, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 1, past: [] })
const FAME = {
  ...known(58), why: 'You bought two things that were falling down and put both of them right.', about: 'People expect you to finish what you start, and remember for longer when you do not.',
  past: [{ turn: 12, title: 'The scaffolding on the corner', change: 3, lesson: 'You said when it would go, and it went.' }, { turn: 30, title: 'A story about your family', change: -3, lesson: 'Saying nothing let others say it.' }, { turn: 41, title: 'The library roof', change: 2, lesson: 'You paid, and did not ask for a plaque.' }],
}
const STANDING = { name: 'known' as const, lines: ['Sellers treat you like anybody else.', 'In court, your name helps neither side.'] }
const RELYING = [
  { group: 'guests' as const, name: 'Guests', size: 1, why: 'you own 2 hotels', advice: 'It would have been smaller if you had looked at the backups.' },
  { group: 'staff' as const, name: 'Staff', size: 2, why: 'you bought three businesses', left: true },
  { group: 'family' as const, name: 'Family', size: 0, why: 'you have a child', settled: true },
]
const MARKED = {
  rafe: { dreamId: HOUSE.id, cash: 4_310_000, fame: known(71) },
  clem: { dreamId: FARM.id, cash: 212_000, fame: known(47) },
  otti: { cash: 96_000, fame: known(41) },
  bart: { finances: { passive: 3827, income: 9000, expenses: 6173, cashflow: 2827 }, cash: 8200 },
  marl: { finances: { passive: 2531, income: 9000, expenses: 6173, cashflow: 2827 }, cash: 3100, connected: false },
} satisfies Record<string, Partial<Player>>
const SCORES = [
  score('rafe', 'Rafe', { freedom: 10, kept: 35, reputation: 15, total: 60, pays: 1_480_000, inHand: 10 }), score('me', 'Maximilian', { freedom: 10, kept: 10, reputation: 5, total: 25, pays: 286_000, inHand: 10 }),
  score('clem', 'Clementine', { freedom: 10, kept: 5, total: 15, pays: 196_000, inHand: 10 }), score('otti', 'Ottilie', { freedom: 10, kept: 5, total: 15, pays: 190_000 }), score('bart', 'Bartholomew'), score('marl', 'Marlowe'),
]
const QUARTERS = [quarter(1, { rafe: 640_000, me: 22_000 }), quarter(2, { clem: 96_000 }), quarter(3, { me: 118_000, otti: 48_000 }), quarter(4)]
const BUILT = landmarks().map((landmark) => ({ ...landmark, parts: landmark.parts.map((part) => (part.playerId === 'me' ? { ...part, colour: '#F4E9EF' } : { ...part, playerId: 'rafe', name: 'Rafe', colour: '#D9B36C' })) }))

const LOG = ['Maximilian went for dinner at a place with one table.', 'Rafe sold a block of flats for £2,400,000.', 'Clementine gave £4,000 to a children’s library.', 'Ottilie has escaped The Grind.', 'Marlowe lost their connection. We play for them until they are back.']
const log = (times: number) => Array.from({ length: LOG.length * times }, (_, i) => ({ seq: i, playerId: ['me', 'rafe', 'clem', 'otti', 'marl'][i % 5], text: LOG[i % 5] }))

/** The Good Life of the drawings, with what everybody may know of the others. */
const good = (patch: Partial<Player> = {}, more: Partial<GameState> = {}): GameState => {
  const giving = ['rafe', 'clem'].flatMap((toId) => [{ toId, kind: 'weekend' as const, cost: 120_000 }, { toId, kind: 'builder' as const, cost: 90_000 }, { toId, kind: 'garden' as const, cost: 5000 }])
  const now = goodLife({ fame: FAME, standing: STANDING, relying: RELYING, next: { ...RELYING[1], in: 2, cost: 670_000 }, building: { cost: 2_680_000, bought: 1, most: 5 }, giving, stamps: Array.from({ length: 5 }, (_, i) => ({ name: `Place ${i}`, placeId: `place-${i}` })), ...patch })
  const players = now.players.map((player) => ({ ...player, ...MARKED[player.id as keyof typeof MARKED] }))
  return { ...now, players, dreams: [ESTATE, FARM, HOUSE], scores: SCORES, quarters: QUARTERS, landmarks: BUILT, race: race({ planted: 80, flag: 75, round: 62 }), log: log(6), ...more }
}
const LONGEST = ['Maximilian-Alexander', 'Dame Wilhelmina Featherst', 'Sir Montgomery-Fitzwarren', 'Abcdefghijklmnopqrst', 'Wilhelmina of Wapping', 'Ottoline von Ottersby']
const named = (state: GameState): GameState => {
  const players = state.players.map((player, i) => ({ ...player, name: LONGEST[i], cash: 123_456_789, ...(i === 1 && { honour: { title: 'Dame' as const, turn: 3 }, skipTurns: 2, skipWhy: 'freshStart' as const, comebacks: [{ kind: 'business' as const, points: 10 }, { kind: 'case' as const, points: 5 }] }) }))
  const called = (id: string) => players.find((player) => player.id === id)?.name ?? ''
  return {
    ...state, players, dreams: state.dreams.map((dream) => ({ ...dream, name: 'The park with your name on it', price: 223_456_789 })),
    scores: state.scores?.map((each) => ({ ...each, name: called(each.playerId), ...(each.playerId === 'rafe' && { dream: 20, comebacks: 15, lasting: 10, total: 105, pays: 123_456_789, inHand: 40 }) })),
    quarters: [1, 2, 3, 4].map((id) => quarter(id as 1, { rafe: 123_456_789, me: 98_765_432 })),
    log: state.log.map((entry, i) => ({ ...entry, text: `${LONGEST[i % 6]} bought ${ornaments[0].name.toLowerCase()} for ${LONGEST[(i + 1) % 6]}, who has yet to open it.` })),
  }
}

const me = (state: GameState) => state.players.find(({ id }) => id === 'me')!
const towns = () => useGuide.setState({ open: true })

const SECRETS: Mine = { letters: 3, secrets: [{ kind: 'tax', title: 'What the flat abroad paid' }, { kind: 'scheme', title: 'A quiet island' }], evidence: { w1: 'The builder wrote down what you paid him, and why.' } } as Mine
const BODY = 'Tax comes off your wages before you see them. Nobody takes it off the rest, so the Ministry of Brown Envelopes asks. It has enclosed a form, and a smaller form about the form.'
const LETTERS: Letter[] = [
  { no: 3, round: 41, title: 'Your return is due', body: BODY, cost: 152 },
  { no: 2, round: 30, title: 'A refund that only needs your card number', body: BODY, false: true },
  { no: 1, round: 7, title: 'A year you had forgotten', body: BODY, cost: 210, stamp: 'paid' },
]
const SUITS = {
  grounds: [{ id: 'w1', kind: 'works' as const, byId: 'rafe', what: 'Rafe had cheap building work done next door, and your ceiling came down.', harm: 240_000, left: 2, seen: 'The ceiling was down for a month.', fee: 40_000, win: 240_000, lose: 80_000 }],
}

/** On the table, where the old sheets have given up what moved. */
const on = (state: GameState, opened: ReactNode) => <Whole state={state} opened={opened} />
const props = (state: GameState) => ({ state, me: me(state), onClose: nothing })
const seat = (state: GameState, id: string) => { towns(); useAt.setState({ seat: id }); return on(state, <TableDialog {...props(state)} />) }
const list = (state: GameState) => { towns(); useAt.setState({ seat: null }); return on(state, <TableDialog {...props(state)} />) }
const post = (state: GameState, part: 'log' | 'letters', letters = LETTERS) => { useGame.setState({ mine: { letters: part === 'letters' ? 1 : 0 } as Mine, letters: { letters, older: letters.length ? 2 : 0 } }); return on(state, <LettersPanel {...props(state)} />) }

/** The same after one press. */
function Pressed({ name, children }: { name: RegExp; children: ReactNode }) {
  useEffect(() => { [...document.querySelectorAll<HTMLElement>('dialog button')].find(({ innerText }) => name.test(innerText))?.click() }, [name])
  return children
}

/** The game begins to wait for this player while they read. */
function Needed({ children }: { children: ReactNode }) {
  const [call, setCall] = useState<Call | null>(null)
  useEffect(() => setCall({ key: 'asked', words: 'Wilhelmina of Wapping needs your answer', action: 'See the card', deadline: 0 } as Call), [])
  return <CallContext value={call}>{children}</CallContext>
}

const now = good()
const worst = named(good())
const first = evening({ relying: RELYING.slice(0, 1) })
const suing = good({ ...SUITS })
const honours = good({}, { race: race({ planted: 80, flag: 80, round: 20, worth: { ...race().worth, honourFrom: 60 } }) })
const early = { ...now, log: now.log.slice(0, 2) }
const ending = good({}, { closing: { left: 2, total: 2 } })

/** People, the race, the plate and the post. */
export const moments: Drawn[] = [
  { name: 'e place', state: now, show: () => seat(now, 'clem') },
  { name: 'e place of the last seat', state: now, show: () => seat(now, 'otti') },
  { name: 'e place in The Grind', state: now, show: () => seat(now, 'marl') },
  { name: 'e place of your own', state: suing, show: () => seat(suing, 'me') },
  { name: 'e place, longest', state: worst, show: () => seat(worst, 'rafe') },
  { name: 'e standings', state: now, show: () => list(now) },
  { name: 'e standings, longest', state: worst, show: () => list(worst) },
  { name: 'e race', state: now, mine: SECRETS, show: () => on(now, <RaceDialog {...props(now)} />) },
  { name: 'e race, longest', state: worst, mine: SECRETS, show: () => on(worst, <RaceDialog {...props(worst)} />) },
  { name: 'e race at its start', state: first, show: () => on(first, <RaceDialog {...props(first)} />) },
  { name: 'e race on the last lap', state: ending, show: () => on(ending, <RaceDialog {...props(ending)} />) },
  { name: 'e landmarks', state: now, show: () => on(now, <LandmarksDialog {...props(now)} />) },
  { name: 'e landmarks, longest', state: { ...worst, turnId: 'rafe' }, show: () => on(worst, <LandmarksDialog {...props({ ...worst, turnId: 'rafe' })} />) },
  { name: 'e plate', state: honours, show: () => on(honours, <Reputation {...props(honours)} />) },
  { name: 'e plate at who counts on you', state: now, show: () => on(now, <Reputation {...props(now)} at="counting" />) },
  { name: 'e plate in court', state: suing, mine: SECRETS, show: () => on(suing, <Reputation {...props(suing)} at="court" />) },
  { name: 'e post', state: now, mine: SECRETS, show: () => post(now, 'log') },
  { name: 'e post, longest', state: worst, mine: SECRETS, show: () => post(worst, 'log') },
  { name: 'e letters', state: now, mine: SECRETS, show: () => post(now, 'letters') },
  { name: 'e letter read', pressed: true, state: now, mine: SECRETS, show: () => <Pressed name={/only needs your card/}>{post(now, 'letters')}</Pressed> },
  { name: 'e present', pressed: true, state: now, show: () => <Pressed name={/^Send .* a present/}>{seat(now, 'clem')}</Pressed> },
  { name: 'e needed in the race', state: now, show: () => <Needed>{on(now, <RaceDialog {...props(now)} />)}</Needed> },
  { name: 'e needed among everybody', state: now, show: () => <Needed>{list(now)}</Needed> },
  { name: 'e needed at a place card', state: now, show: () => <Needed>{seat(now, 'clem')}</Needed> },
  { name: 'e post at its start', state: early, show: () => post(early, 'log', []) },
  { name: 'e no letters', state: now, show: () => post(now, 'letters', []) },
]
