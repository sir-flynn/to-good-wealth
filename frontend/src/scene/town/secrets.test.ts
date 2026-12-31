import { expect, it } from 'vitest'
import type { Holding, Player } from '../../net/protocol'
import game from './botGame.json'
import { describeTown } from './describe'
import { residentsOf, type Resident } from './residents'
import { characterOn } from './seed'

/** backend/internal/game/towns_test.go writes it: a whole game between bots, round by round, with what only each player may see beside what everybody may. */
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

/** All that a town may be drawn from. A holding's snag counts only as being there or not: what it is stays between the owner and the builder. */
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

const SEED = 77
const towns = (residents: Resident[]) => residents.map(({ id, street, colour, piece, town }) => ({ id, street, colour, piece, town: describeTown(SEED, characterOn(street, SEED), town) }))

it('describes the same towns through a whole game with every secret present, with none, and with others in their place', () => {
  let secrets = 0
  const seen = new Set<string>()
  for (const { players, mine, letters } of everyRound()) {
    const known = players.map((player) => ({ ...player, ...mine[player.id], ...letters[player.id], mine: mine[player.id] }))
    secrets += Object.keys(mine).length + Object.keys(letters).length
    const full = towns(residentsOf({ players: known }))
    expect(full).toEqual(towns(residentsOf({ players: players.map(bare) })))
    expect(full).toEqual(towns(residentsOf({ players: players.map(falsified) })))
    seen.add(JSON.stringify(full))
  }
  expect(secrets).toBeGreaterThan(20) // there was something to give away
  expect(seen.size).toBeGreaterThan(20) // and something to be seen
})
