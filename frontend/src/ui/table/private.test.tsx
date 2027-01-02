import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Card, CardKind, GameState, Player } from '../../net/protocol'
import { OnTable } from './stages/testCard'
import { announcement } from '../logic/announcement'
import { card, holding, player, race, score, stamps, state } from '../logic/testState'
import { EndSeats } from '../over/EndSeats'
import type { SeatSlip } from '../logic/slips'
import { PlaceCard } from '../players/PlaceCard'
import { PlayerRow } from '../players/PlayerRow'
import { BoardOutline } from './BoardOutline'
import { placesFor } from './places'
import { publicPlayer } from './public'
import { Crew, Seat } from './Seat'
import { Seats } from './Seats'
import { FORMS } from './forms'
import { PlacesContext } from './usePlaces'
import { TheMove } from '../turn/testMove'
import { WatchCard } from '../turn/WatchCard'
import { WatchStage } from '../turn/WatchStage'
import { Cards } from './stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const SECRET = 'NOBODY-ELSE'
const FIGURE = 987_654_321

/** What a player has, as far as a seat may say. Everything else about them is marked, whatever its shape. */
const shown = player({ id: 'rafe', name: 'Rafe', ring: 'outer', cash: 4_310_000, stamps: stamps(6), fame: { reputation: 71, style: 'builder', name: 'The builder', about: SECRET, why: SECRET, since: 1, past: [{ turn: 1, title: SECRET, change: -1, lesson: SECRET }], news: { text: SECRET, change: -3, about: SECRET } } })
const marked = {
  ...shown,
  profession: SECRET, salary: FIGURE, tax: FIGURE, living: FIGURE, home: FIGURE,
  loans: [{ id: SECRET, name: SECRET, balance: FIGURE, payment: FIGURE }], holdings: [holding({ name: SECRET, price: FIGURE })], cashMoves: [{ change: FIGURE, why: SECRET }],
  missed: { turns: FIGURE, offers: [SECRET], before: FIGURE, after: FIGURE }, dear: { limit: FIGURE, room: FIGURE, price: FIGURE, past: [] }, hobbyNews: SECRET, partner: { name: SECRET },
  ministry: { news: { title: SECRET, body: SECRET } }, taxes: { news: { title: SECRET, body: SECRET } }, vat: { news: { title: SECRET, body: SECRET } }, insurance: SECRET, credit: SECRET, pension: SECRET, relying: [{ name: SECRET, why: SECRET }],
  finances: { passive: 10, income: FIGURE, expenses: 20, cashflow: FIGURE, pension: FIGURE }, letters: SECRET, secrets: [SECRET],
} as unknown as Player

const SIZES = [[1366, 768], [1024, 768], [390, 844], [390, 664], [844, 390], [667, 375]] as const
const slip: SeatSlip = { key: 'a', rank: 'brought', words: 'Gave something back', laptop: 'Gave something back', phone: 'Gave', until: 'round', playerId: 'rafe', turn: 4 }

const table = state([marked], { race: race(), scores: [score('rafe', 'Rafe', { freedom: 10, total: 10, pays: 64_000 })] })

/** What only the player of a card reads on it: its words, what somebody else thinks of it, and what is known only once it is settled. */
const told = { body: SECRET, help: SECRET, aside: SECRET, snag: SECRET, seller: SECRET, floor: FIGURE, return: { tax: FIGURE }, partner: { name: SECRET }, approach: { pays: FIGURE, fee: FIGURE, clues: [{ key: 'contact', text: SECRET }], check: { clean: true, title: SECRET, body: SECRET }, reveal: { kind: 'scam', title: SECRET, body: SECRET, back: FIGURE, signs: [] } } }
const KINDS: CardKind[] = ['property', 'business', 'shares', 'market', 'splurge', 'bill', 'giving', 'baby', 'redundancy', 'company', 'payday', 'venture', 'visit', 'dream', 'approach', 'residency', 'meeting', 'publicity', 'letter', 'problem', 'craze', 'hobby', 'favour', 'row', 'repair', 'casino', 'car', 'last', 'backing', 'tax']
const WATCHED = [
  ...KINDS.map((kind) => card({ ...told, kind, title: kind === 'meeting' ? SECRET : 'A card' } as unknown as Partial<Card>)),
  card({ ...told, kind: 'caller', title: SECRET, cost: FIGURE } as unknown as Partial<Card>),
  ...(['tax', 'approach'] as const).map((kind) => card({ ...told, kind, from: 'ministry', title: SECRET, cost: FIGURE } as unknown as Partial<Card>)),
  card({ kind: 'sealed', title: '' }),
  card({ ...told, kind: 'repair', vat: 'squeeze', title: SECRET, cost: FIGURE } as unknown as Partial<Card>),
]

/** All of wave 0 that shows one player to another. Whoever adds to that adds it here. */
const SEEN: Record<string, (them: ReturnType<typeof publicPlayer>) => ReactNode> = {
  Seat: (them) => <Seat player={them} seat={1} points={60} playing me={false} slip={slip} onOpen={() => {}} />,
  Crew: (them) => <Crew seats={[{ player: them, seat: 1, points: 60, playing: true, me: false }]} onOpen={() => {}} />,
  Seats: () => <Seats state={state([player(), marked], { turnId: 'rafe', scores: [score('rafe', 'Rafe', { total: 60 })] })} me={player()} slips={[slip]} onOpen={() => {}} />,
  PlaceCard: (them) => <PlaceCard them={them} state={table} me={false} />,
  PlayerRow: (them) => <PlayerRow them={them} state={table} me={false} open onToggle={() => {}} />,
  'EndSeats while the points are counted': (them) => <EndSeats seated={[{ player: them, me: false, points: 60 }]} />,
  'EndSeats with the results': (them) => <EndSeats seated={[{ player: them, me: false, points: 60 }]} open={() => {}} />,
  'WatchStage before a roll': () => <WatchStage state={{ ...table, turnId: 'rafe', phase: 'roll' }} me={player()} />,
  ...Object.fromEntries(WATCHED.map((shown) => [`WatchCard of a ${shown.kind}${shown.from ? ' from the Ministry' : ''}`, () => <WatchCard card={shown} state={{ ...table, turnId: 'rafe' }} />])),
  ...Object.fromEntries((['dream', 'stay', 'outing', 'giving'] as const).flatMap((form) => [false, true].map((taken) => [`the card of ${form}${taken ? ', once settled' : ''}`, () => {
    const Form = FORMS[form]
    const it = card({ kind: ({ dream: 'dream', stay: 'residency', outing: 'visit', giving: 'giving' } as const)[form], title: 'Starbonne', cost: 1000, taken })
    return <Form card={it} state={state([player(), marked], { card: it, turnId: 'rafe', waiting: ['rafe'] })} me={player()} act={() => {}} busy={false} />
  }]))),
  BoardOutline: (them) => <BoardOutline players={[them]} />,
}

it.each(Object.entries(SEEN))('%s tells nothing that only its player knows, on any size', (_, show) => {
  for (const [width, height] of SIZES) {
    const html = renderToStaticMarkup(<PlacesContext value={{ width, height, places: placesFor(width, height, { ring: 'outer' }) }}>{show(publicPlayer(marked))}</PlacesContext>)
    expect(html).not.toContain(SECRET)
    expect(html).not.toMatch(/987[,.]?654|988m/)
  }
})

/** In The Grind, half way out and as near as the others are told. */
const inside = [10, 18].map((passive) => ({ ...marked, ring: 'inner', finances: { ...marked.finances, passive, expenses: 20 } }) as Player)
it.each(inside.map((them) => [them.finances.passive, them] as const))('tells no more than the two sums of somebody in The Grind, and not those once they are near the way out, at %d of 20', (_, them) => {
  const seen = publicPlayer(them)
  const game = state([player(), them], { turnId: 'rafe', race: race(), scores: [score('rafe', 'Rafe', { total: 0 })] })
  for (const [width, height] of SIZES) for (const show of [
    <Seat player={seen} seat={1} points={0} flag={75} playing me={false} onOpen={() => {}} />,
    <Crew seats={[{ player: seen, seat: 1, points: 0, flag: 75, playing: true, me: false }]} onOpen={() => {}} />,
    <Seats state={game} me={player()} slips={[]} onOpen={() => {}} />,
    <PlayerRow them={seen} state={game} me={false} open onToggle={() => {}} />,
  ]) {
    const html = renderToStaticMarkup(<PlacesContext value={{ width, height, places: placesFor(width, height, { ring: 'outer' }) }}>{show}</PlacesContext>)
    if (html === '') continue // a laptop has no row of everybody in one
    expect(html).not.toContain(SECRET)
    expect(html).not.toMatch(/987[,.]?654|988m/)
    const near = them.finances.passive === 18
    expect(html.includes(`£${them.finances.passive} of £20`)).toBe(!near) // which would not be their real expenses
    expect(/90%[^<"]* or more|90%\+/.test(html)).toBe(near)
  }
})

it('gives the others a copy with nothing in it but what they may read', () => {
  const copy = JSON.stringify(publicPlayer(marked))
  expect(copy).not.toContain(SECRET)
  expect(copy).not.toContain(`${FIGURE}`)
  expect(copy).toContain('4310000')
})

/** Somebody else's turn, with a letter that the server should never have sent here. */
const letterOf = (patch: Partial<Card>) => state([player(), marked], {
  turnId: 'rafe', waiting: ['rafe'],
  card: card({
    kind: 'tax', from: 'ministry', title: SECRET, body: SECRET, aside: SECRET, stamp: 'late', cost: FIGURE, gain: FIGURE, help: SECRET, return: { untaxed: FIGURE, free: FIGURE, rate: 40, tax: FIGURE, pot: FIGURE, monthly: FIGURE, fine: FIGURE },
    approach: { pays: FIGURE, fee: FIGURE, clues: [], check: { clean: false, title: SECRET, body: SECRET, wrong: SECRET } as never }, tax: { answers: [SECRET], costs: [FIGURE], notes: [SECRET] }, ...patch,
  }),
})
const LETTERS = {
  'as it comes': letterOf({}), 'once answered': letterOf({ tax: { answers: [SECRET], costs: [FIGURE], outcome: { chosen: 0, result: 'kept', text: SECRET, paid: FIGURE } } }),
  'found out': letterOf({ approach: { pays: 0, fee: 0, clues: [], reveal: { kind: 'scam', title: SECRET, body: SECRET, back: 0, signs: [{ key: 'deadline', text: SECRET, note: SECRET }] } } }),
}
const nothing = { act: () => {}, busy: false }
/** Everywhere that a card of somebody else's can be drawn, by the door that the game takes to it. */
const DOORS: Record<string, (now: GameState) => ReactNode> = {
  'the card itself': (now) => <OnTable card={now.card!} state={now} me={player()} {...nothing} />,
  WatchStage: (now) => <WatchStage state={{ ...now, phase: 'roll' }} me={player()} />,
  'the move': (now) => <TheMove state={now} me={player()} />,
}

it.each([false, true].flatMap((here) => Object.entries(DOORS).map(([name, show]) => [name, here, show] as const)))('%s says of a letter of somebody else only that it came, with the cards here: %s', async (_, here, show) => {
  if (here) await Cards.fetch()
  for (const now of Object.values(LETTERS)) {
    const html = renderToStaticMarkup(show(now))
    expect(html).not.toContain(SECRET)
    expect(html).not.toMatch(/987[,.]?654|988m/)
  }
})

it('announces the same line, whatever the letter', () => {
  for (const now of Object.values(LETTERS)) expect(announcement(now, 'me')).toBe('A letter from the Ministry of Brown Envelopes came for Rafe.')
})

it('says nothing on a card of somebody else of how they stand with the Ministry', () => {
  const cafe = card({ kind: 'business', class: 'cafe', title: 'Concept cafe', cost: 10, trade: { turnover: 9000, customers: 'public', total: FIGURE, takes: FIGURE }, sale: { gain: FIGURE, free: FIGURE, tax: FIGURE, net: FIGURE }, days: FIGURE })
  const html = renderToStaticMarkup(<OnTable card={cafe} state={state([player(), marked], { turnId: 'rafe', waiting: ['rafe'], card: cafe })} me={player()} {...nothing} />)
  expect(html).toContain('Concept cafe')
  expect(html).not.toMatch(/987[,.]?654|988m/)
})

/** Every file whose work is to show a player to the others. */
const SOURCES = import.meta.glob<string>(['./Seat.tsx', './BoardOutline.tsx', './Strip.tsx', './public.ts', '../logic/slips/{seats,flag}.ts', '../players/{PlaceCard,PlayerRow,them}.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })

it.each(Object.entries(SOURCES))('%s never reads what only one player knows, nor a whole player', (path, text) => {
  const code = text.replace(/\/\*[^]*?\*\/|\/\/.*/g, '')
  expect(code).not.toMatch(/\bmine\b|\bMine\b|useGame|useMe\b/)
  if (!path.endsWith('public.ts')) expect(code).not.toMatch(/\bPlayer\b(?!\[)/)
})

it('looks at all nine of them', () => { expect(Object.keys(SOURCES)).toHaveLength(9) })
