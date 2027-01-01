import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Player } from '../../net/protocol'
import { holding, player, race, score, stamps, state } from '../logic/testState'
import { EndSeats } from '../over/EndSeats'
import type { SeatSlip } from '../logic/slips'
import { PlaceCard } from '../players/PlaceCard'
import { PlayerRow } from '../players/PlayerRow'
import { BoardOutline } from './BoardOutline'
import { placesFor } from './places'
import { publicPlayer } from './public'
import { Crew, Seat } from './Seat'
import { Seats } from './Seats'
import { card } from '../logic/testState'
import { FORMS } from './forms'
import { PlacesContext } from './usePlaces'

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

/** All of wave 0 that shows one player to another. Whoever adds to that adds it here. */
const SEEN: Record<string, (them: ReturnType<typeof publicPlayer>) => ReactNode> = {
  Seat: (them) => <Seat player={them} seat={1} points={60} playing me={false} slip={slip} onOpen={() => {}} />,
  Crew: (them) => <Crew seats={[{ player: them, seat: 1, points: 60, playing: true, me: false }]} onOpen={() => {}} />,
  Seats: () => <Seats state={state([player(), marked], { turnId: 'rafe', scores: [score('rafe', 'Rafe', { total: 60 })] })} me={player()} slips={[slip]} onOpen={() => {}} />,
  PlaceCard: (them) => <PlaceCard them={them} state={table} me={false} />,
  PlayerRow: (them) => <PlayerRow them={them} state={table} me={false} open onToggle={() => {}} />,
  'EndSeats while the points are counted': (them) => <EndSeats seated={[{ player: them, me: false, points: 60 }]} />,
  'EndSeats with the results': (them) => <EndSeats seated={[{ player: them, me: false, points: 60 }]} open={() => {}} />,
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

it('gives the others a copy with nothing in it but what they may read', () => {
  const copy = JSON.stringify(publicPlayer(marked))
  expect(copy).not.toContain(SECRET)
  expect(copy).not.toContain(`${FIGURE}`)
  expect(copy).toContain('4310000')
})

/** Every file whose work is to show a player to the others. */
const SOURCES = import.meta.glob<string>(['./Seat.tsx', './BoardOutline.tsx', './Strip.tsx', './public.ts', '../logic/slips/{seats,flag}.ts', '../players/{PlaceCard,PlayerRow,them}.{ts,tsx}'], { query: '?raw', import: 'default', eager: true })

it.each(Object.entries(SOURCES))('%s never reads what only one player knows, nor a whole player', (path, text) => {
  const code = text.replace(/\/\*[^]*?\*\/|\/\/.*/g, '')
  expect(code).not.toMatch(/\bmine\b|\bMine\b|useGame|useMe\b/)
  if (!path.endsWith('public.ts')) expect(code).not.toMatch(/\bPlayer\b(?!\[)/)
})

it('looks at all nine of them', () => { expect(Object.keys(SOURCES)).toHaveLength(9) })
