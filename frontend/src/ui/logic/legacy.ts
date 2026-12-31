import { money } from '../../net/money'
import type { Craze, GameState, Legacy, Player } from '../../net/protocol'
import { turnsInRound } from './closing'
import { fameFor, inSentence } from './craze'
import type { Fact } from './dreamNews'

const ENDINGS: Record<NonNullable<Craze['ended']>, string> = {
  home: 'got home by six',
  faded: 'kept a very good story about it',
  kept: 'kept it',
  sold: 'sold it',
  given: 'gave it to everybody',
  righted: 'put right what went wrong',
  silent: 'said nothing about how it ended',
}

/** What the gift took off a bill or a letter, for whoever had to pay it. */
export const savedBy = ({ name }: Legacy, saved: number, who = 'you') => `${name} saved ${who} ${money(saved)}.`

/**
 * A gift this player has yet to be told about. Like a dream, it waits for a round. Whoever made it sees how that went first.
 */
export function newLegacy({ legacy, players, turnNo, card }: GameState, me: Player, read: boolean): Legacy | null {
  if (!legacy || read || turnNo - legacy.turn > turnsInRound({ players })) return null
  return legacy.byId === me.id && card?.craze ? null : legacy
}

/** What was given, and what whoever made it could have had instead. */
export const legacyStory = ({ line, by, byId, worth }: Legacy, me: Player) => `${line} ${byId === me.id ? 'You' : by} could have sold it for ${money(worth)}.`

/** What changes for the table, and what the giver gets for it. */
export const legacyFacts = ({ by, byId }: Legacy, me: Player): Fact[] => [
  { figure: 'Half', words: 'is all anybody pays on a bill, or to put a letter right, for the rest of the game.' },
  { figure: '5', words: `points go to ${byId === me.id ? 'you' : by}, for good.` },
]

/** How the fifteen minutes went, for the final screen. A gift outlives whoever made it. */
export function fameStory({ legacy, players }: GameState, myId: string): string | null {
  if (legacy) {
    const saved = legacy.saved > 0 ? `, and it saved this table ${money(legacy.saved)}` : ''
    return `This was the game that gave the world ${inSentence(legacy.name)}. ${legacy.byId === myId ? 'You' : legacy.by} started it${saved}.`
  }
  const famous = players.find(({ craze }) => craze)
  if (!famous?.craze) return null
  const { minutes, ended } = famous.craze
  const who = famous.id === myId ? 'You' : famous.name
  const ending = ended ? ENDINGS[ended] : 'the game ended first'
  return `${who} ${fameFor(minutes, ['had', who === 'You' ? 'were' : 'was'])}, and ${ending}.`
}
