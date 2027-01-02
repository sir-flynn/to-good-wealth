import { expect, it } from 'vitest'
import type { Holding, Mine, Player } from '../../net/protocol'
import game from './botGame.json'
import { describeTown } from './describe'
import { residentsOf, type Resident } from './residents'
import { characterOn } from './seed'

/**
 * backend/internal/game/towns_test.go writes it: a whole game between bots, round by round, with what only each player may see beside what everybody
 * may. It has only what those bots met with; the rest is made up below.
 */
type Round = { players: Record<string, Partial<Player>>; mine: Record<string, object>; letters: Record<string, object> }
const rounds = game as unknown as Round[]

/** Everybody as they were in each round, put together from what had changed. */
function* everyRound() {
  const players = new Map<string, Player>()
  for (const round of rounds) {
    for (const [id, news] of Object.entries(round.players)) players.set(id, { ...players.get(id), ...news } as Player)
    yield { ...round, players: [...players.values()] }
  }
}

/** All that a town may be drawn from. A holding's snag counts only as being there or not. The whole table is told what it is, but no town shows it. */
const OF_A_PLAYER = ['id', 'street', 'colour', 'piece', 'ring', 'children']
const OF_A_HOLDING = ['kind', 'plot', 'name', 'class', 'stage', 'level', 'runDown', 'garden', 'placeId']
const only = (from: object, keys: string[]) => Object.fromEntries(Object.entries(from).filter(([key]) => keys.includes(key)))
const bare = (player: Player) => ({
  ...only(player, OF_A_PLAYER),
  holdings: player.holdings.map((holding) => ({
    ...only(holding, OF_A_HOLDING), ...(holding.snag && { snag: 'x' }), ...(holding.works && { works: only(holding.works, ['cheap', 'stopped']) }),
  })),
}) as unknown as Player

/** Every other number made larger and every other word changed, so that anything a town took from them would show. */
function garbled(value: unknown): unknown {
  if (typeof value === 'number') return value * 3 + 7
  if (typeof value === 'string') return `${value}?`
  if (typeof value === 'boolean') return !value
  if (Array.isArray(value)) return [...value, ...value].map(garbled)
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, each]) => [key, garbled(each)])) : value
}
const falsified = (player: Player) => {
  const kept = bare(player)
  return { ...(garbled(player) as Player), ...kept, holdings: player.holdings.map((holding, i) => ({ ...(garbled(holding) as Holding), snag: undefined, works: undefined, ...kept.holdings[i] })) }
}

/** One of each kind of thing that only its owner may know. The bots of the recorded game met with few of them. A new kind in `Mine` is missed here by the type check. */
const MADE_UP: Required<Mine> = {
  evidence: { 'case-1': 'A photograph of the drains.' },
  hidden: { things: ['Studio flat'], tax: 900, interest: 40, penalty: 200, total: 1140, later: 2100, asking: true, named: true, points: 2, laterPoints: 6 },
  arrival: 'A suitcase that nobody has asked about.',
  sleeping: { home: 700, costs: 90, goHome: 1500, paydays: 3, left: 2, saved: 1800, cost: 60, inCar: true, news: 'The heater has gone.', question: { title: 'A knock', body: 'Somebody wants the space.', answers: ['Move', 'Stay'], costs: [0, 20] } },
  letters: 4,
  secrets: [{ kind: 'scheme', title: 'A film nobody has seen' }],
  backing: { amount: 900_000, strength: 90_000, quarter: 1 },
  chose: { id: 'a1b2', score: 71, judged: 14, enough: 10, kinds: [], best: [], worst: [], luck: 'The dice were kind.' },
  reasons: [{ change: -300, why: 'The roof' }],
  honours: { letter: { title: 'A plain envelope', body: 'Would you be content?', answers: ['Yes', 'No'] }, near: 'People are talking.', reply: 'You said no.' },
  dinner: { invitation: { id: 'dinner-4', title: 'A card with a gold edge', body: 'Dinner for ten.', answers: ['Yes', 'No'] }, table: { id: 'dinner-4', title: 'Three chairs', body: 'The soup is hot.', seats: [{ label: 'By the rail', cost: 900 }] }, reply: { id: 'dinner-4', kind: 'dined', text: 'It was windy.', cash: -900, name: 1 } },
}
const SNAG = 'The loft belongs to next door.'
const KINDS = [...Object.keys(MADE_UP), 'sealed', 'snag'] as const
type Known = Player & Partial<Mine> & { sealed?: object }

/** Everybody as only somebody who knew everything would see them: what the game recorded, and one of each kind where it has none. */
const knowingAll = ({ players, mine, letters }: { players: Player[]; mine: Record<string, object>; letters: Record<string, object> }) => players.map((player): Known => ({
  ...player, ...MADE_UP, ...mine[player.id], sealed: letters[player.id] ?? { letters: [{ no: 1, round: 2, title: 'About your tax', body: 'You owe us.' }] },
  holdings: player.holdings.map((holding) => (holding.plot === undefined ? holding : { ...holding, snag: holding.snag ?? SNAG })),
}))

const SEED = 77
type Draw = (player: Known, resident: Resident) => object
const honest: Draw = (_, { id, street, colour, piece, town }) => ({ id, street, colour, piece, town: describeTown(SEED, characterOn(street, SEED), town) })
/** A town with as many children more as there are letters in a secret. */
const telling = (kind: string): Draw => (player, resident) => {
  const secret = kind === 'snag' ? player.holdings.map(({ snag }) => snag) : player[kind as keyof Known]
  return honest(player, { ...resident, town: { ...resident.town, children: resident.town.children + JSON.stringify(secret ?? '').length } })
}
const towns = (players: Known[], draw: Draw) => residentsOf({ players }).map((resident) => draw(players.find(({ id }) => id === resident.id)!, resident))

/** The towns of the whole game, and whether they are the same with every secret there, with none, and with others in their place. */
function play(draw: Draw) {
  const [present, seen] = [new Set<string>(), new Set<string>()]
  for (const round of everyRound()) {
    const known = knowingAll(round)
    for (const player of known) for (const kind of KINDS) if (kind === 'snag' ? player.holdings.some(({ snag }) => snag) : player[kind as keyof Known]) present.add(kind)
    const full = JSON.stringify(towns(known, draw))
    if ([known.map(bare), known.map(falsified)].some((others) => JSON.stringify(towns(others, draw)) !== full)) return { same: false, present, seen }
    seen.add(full)
  }
  return { same: true, present, seen }
}

it('describes the same towns through a whole game with a secret of every kind present, with none, and with others in their place', () => {
  const { same, present, seen } = play(honest)
  expect(same).toBe(true)
  expect([...present].sort()).toEqual([...KINDS].sort()) // there was one of each to give away
  expect(seen.size).toBeGreaterThan(20) // and something to be seen
})

it.each(KINDS)('would notice a town that showed what is in "%s"', (kind) => { expect(play(telling(kind)).same).toBe(false) })
