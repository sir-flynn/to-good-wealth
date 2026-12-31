import type { GameState, Happening, HappeningKind, Player } from '../../net/protocol'
import { buildingFor } from './cards'
import { describeTown, type Town } from './describe'
import { townSeed } from './seed'
import { publicTown, type PublicHolding } from './publicTown'
import { BLOCKS, RANKS, type Rank } from './weights'

/** What is seen of a change. Nothing is ever boarded up: trouble dims a building and never kills it. */
export type What =
  | 'bought' | 'snag' | 'works' | 'overran' | 'stopped' | 'done' | 'grown' | 'floated' | 'run-down' | 'mended' | 'sold' | 'closed' | 'harmed'
  | 'rank-up' | 'rank-down'

/**
 * How a block gets from what stood there to what stands there now. `rises`: from the ground up. `stretches`: what is there goes on up.
 * `changes`: it is simply the new one. `leaves`: the same as rising, backwards, and then what grows there comes up. `stays`: nothing to draw.
 */
export type How = 'rises' | 'stretches' | 'changes' | 'leaves' | 'stays'

export interface Change {
  what: What
  how: How
  /** From 0 to 11, or null for the whole town. */
  block: number | null
  holdingId?: string
  /** Seconds from the start of the show to the start of this, and how long it takes. */
  wait: number
  seconds: number
  /** Whether the light from the sky falls on it. Only on something good. */
  beacon: boolean
}

/** All that has just happened in one town, to be seen in one go. */
export interface TownNews {
  playerId: string
  changes: Change[]
  /** From the first of them to the end of the last. */
  seconds: number
  rank: { was: Rank; now: Rank }
  /** The first thing they have bought in this game. What they were dealt at the start does not count. */
  first: boolean
  /** Something from the good deals of The Good Life. */
  good: boolean
  /** They have lost everything and begin again. */
  freshStart: boolean
  /** All that they own now, for telling when a drawing has caught up. */
  owned: readonly PublicHolding[]
}

interface Way { what: What; how: How; seconds: number; beacon?: boolean }

const WAYS: Partial<Record<HappeningKind, Way>> = {
  'deal-bought': { what: 'bought', how: 'rises', seconds: 3.2, beacon: true },
  'deal-snag': { what: 'snag', how: 'changes', seconds: 1 },
  'works-started': { what: 'works', how: 'changes', seconds: 1.5 },
  'works-overran': { what: 'overran', how: 'changes', seconds: 1 },
  'works-stopped': { what: 'stopped', how: 'changes', seconds: 1 },
  'works-done': { what: 'done', how: 'stretches', seconds: 2.8, beacon: true },
  grown: { what: 'grown', how: 'stretches', seconds: 2.8, beacon: true },
  floated: { what: 'floated', how: 'stretches', seconds: 3.5, beacon: true },
  'run-down': { what: 'run-down', how: 'changes', seconds: 1.2 },
  mended: { what: 'mended', how: 'changes', seconds: 1.2 },
  sold: { what: 'sold', how: 'leaves', seconds: 1.8 },
  closed: { what: 'closed', how: 'leaves', seconds: 2.2 },
  harmed: { what: 'harmed', how: 'stays', seconds: 1 },
}
/** The first building of all goes up slowly enough to be watched. */
const FIRST_SECONDS = 5.2
/** The public work that comes with a new rank is seen straight after what brought it. */
const RANK_SECONDS = 1.6
/** Two things on different blocks begin this far apart, so that each is noticed. */
const APART = 0.6
/** However much goes in a fresh start, it has all gone in this long. */
const FRESH_START_SECONDS = 2.6
/** What everybody is dealt before their first turn, when the race begins with a running start. */
const DEALT = 2

/** Who has bought something in this game, since they may have sold it again. It has to be told of every state, and begins again with a new game. */
export class Buyers {
  private readonly ids = new Set<string>()
  private game = ''
  private turnNo = 0

  has(playerId: string) { return this.ids.has(playerId) }

  /** Before the changes of this state are asked for. */
  meet(state: GameState) {
    const game = `${state.code} ${townSeed(state)}`
    if (game !== this.game || state.phase === 'lobby' || state.turnNo < this.turnNo) this.ids.clear()
    this.game = game
    this.turnNo = state.turnNo
  }
  /** And after them. A page that came late can only go by what they have. */
  note({ players, race }: GameState, happened: readonly Happening[]) {
    for (const { kind, playerId } of happened) if (kind === 'deal-bought') this.ids.add(playerId)
    for (const player of players) if (standing(player).length > dealtIn(race)) this.ids.add(player.id)
  }
}

export const blockOf = (plot: number) => plot % BLOCKS
const dealtIn = (race: GameState['race']) => (race?.headStart ? DEALT : 0)
const standing = ({ holdings }: Player) => holdings.filter(({ kind, plot }) => (kind === 'property' || kind === 'business') && plot !== undefined)

/** Blocks, weights and rank go by what somebody owns alone, so any seed and any kind of town will do to compare two of them. */
const townOf = (player: Player): Town => describeTown(0, 'harbour', publicTown(player))

/** Whose town it is about. What does harm next door happens to somebody else than whoever did it. */
const ownerOf = ({ kind, playerId, otherId }: Happening) => (kind === 'harmed' ? otherId : playerId)

/**
 * What there is to see in each town of what has just happened, in the order of the players. A town is always drawn from the state alone, and
 * this only says how it gets there: a page that has seen none of it, and so is told of nothing, has the same towns in front of it.
 */
export function changesIn(before: GameState, after: GameState, happened: readonly Happening[], bought?: Pick<Buyers, 'has'>): TownNews[] {
  if (before.code !== after.code || !happened.length) return []
  return after.players.flatMap((now) => {
    const was = before.players.find(({ id }) => id === now.id)
    const told = happened.filter((happening) => ownerOf(happening) === now.id)
    const news = was && told.length ? newsOf(was, now, told, after, bought?.has(now.id) ?? false) : null
    return news ? [news] : []
  })
}

function newsOf(was: Player, now: Player, told: Happening[], { race }: GameState, hasBought: boolean): TownNews | null {
  const [old, town] = [townOf(was), townOf(now)]
  const freshStart = told.some(({ kind }) => kind === 'fresh-start')
  const mine = new Map(standing(now).map((holding) => [holding.id, holding]))
  const bought = told.filter(({ kind, holdingId }) => kind === 'deal-bought' && mine.has(holdingId ?? ''))
  const first = !hasBought && bought.length > 0 && standing(was).length <= dealtIn(race)

  const changes: Change[] = []
  /** When each block is free again. */
  const free = new Map<number, number>()
  let next = 0
  for (const { kind, plot, holdingId } of told) {
    const way = WAYS[kind]
    if (!way || plot === undefined) continue
    // it has come and gone again before anybody could see it, or it had gone already
    if (way.how === 'leaves' ? !standing(was).some(({ id }) => id === holdingId) : !mine.has(holdingId ?? '')) continue
    const block = blockOf(plot)
    const grew = town.blocks[block].weight > old.blocks[block].weight
    const how = way.how === 'stretches' && !grew && way.what !== 'floated' ? 'changes' : way.how
    const wait = Math.max(next, free.get(block) ?? 0)
    const seconds = first && way.what === 'bought' ? FIRST_SECONDS : way.seconds
    changes.push({ what: way.what, how, block, holdingId, wait, seconds, beacon: way.beacon ?? false })
    free.set(block, wait + seconds)
    next = wait + APART
  }
  if (freshStart) together(changes)

  const rank = { was: old.rank, now: town.rank }
  const step = RANKS.indexOf(rank.now) - RANKS.indexOf(rank.was)
  // the last thing the town built for itself goes quietly, before anything else does
  if (step < 0) changes.unshift({ what: 'rank-down', how: 'changes', block: null, wait: 0, seconds: 0, beacon: false })
  if (step > 0) changes.push({ what: 'rank-up', how: 'changes', block: null, wait: endOf(changes), seconds: RANK_SECONDS, beacon: false })
  if (!changes.length && !freshStart) return null
  return {
    playerId: now.id, changes, seconds: freshStart ? FRESH_START_SECONDS : endOf(changes), rank, first, freshStart, owned: publicTown(now).holdings,
    good: bought.some(({ holdingId }) => { const { name, class: sort, kind } = mine.get(holdingId!)!; return buildingFor({ name, class: sort, kind: kind as 'property' | 'business' }).deal === 'good' }),
  }
}

const endOf = (changes: Change[]) => Math.max(0, ...changes.map(({ wait, seconds }) => wait + seconds))

/** The lamps go out along the streets in the order of the plots, and the buildings go together. The home and the old houses stay. */
function together(changes: Change[]) {
  const each = 1.4
  const leaving = changes.filter(({ how }) => how === 'leaves').sort((a, b) => a.block! - b.block!)
  leaving.forEach((change, i) => Object.assign(change, { wait: ((FRESH_START_SECONDS - each) * i) / Math.max(1, leaving.length - 1), seconds: each }))
}
