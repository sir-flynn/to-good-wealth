import type { CardKind, Craze, CrazeCard, CrazeMinutes, GameState, Player } from '../../net/protocol'
import { isAffair } from './cardMoney'
import { rolled } from './dice'

/** What the clock says, in the middle of a sentence. */
const CLOCK: Record<CrazeMinutes, string> = { 15: '15 minutes', 30: '30 minutes', 60: 'an hour', 120: 'for good' }
const TURNS = ['no turns', 'one turn', 'two turns', 'three turns']
const ENDED: Partial<Record<NonNullable<Craze['ended']>, string>> = {
  kept: 'kept it', sold: 'sold it', given: 'gave it to everybody', righted: 'put it right', silent: 'said nothing',
}

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** "The Plain Bill" as it stands in the middle of a sentence. */
export const inSentence = (name: string) => name.replace(/^The /, 'the ')

/** "had an hour of fame", "is famous for good" */
export function fameFor(minutes: CrazeMinutes, [has, is]: ['have' | 'has' | 'had', 'are' | 'is' | 'were' | 'was']): string {
  return minutes === 120 ? `${is} famous for good` : `${has} ${CLOCK[minutes]} of fame`
}

const isFamous = (craze?: Craze): craze is Craze => Boolean(craze && !craze.ended)

/** The gift has just been made, and is being celebrated on the board. */
export const isBeingGiven = ({ card, legacy }: Pick<GameState, 'card' | 'legacy'>) => Boolean(legacy && card?.craze?.outcome)

const MOST_IN_BRIEF = 3 // answers to a question from the press, before they leave no room for the question

/** A turn of fame, a problem, a question with a fourth answer, a big deal, something to mend, the last money and an evening at the casino have more to read than any other card, so the panel makes room for them. Once it is a gift, the board needs the room more. */
export const isLongRead = (state: GameState, moving: boolean) => state.phase === 'card' && Boolean(state.card && (state.card.craze || state.card.kind === 'problem' || state.card.kind === 'caller' || (state.card.publicity?.answers.length ?? 0) > MOST_IN_BRIEF || state.card.sayso || state.card.kind === 'backing' || isAffair(state.card))) && !moving && !isBeingGiven(state)

/** They have facts to weigh up beside their words. */
const OFFERS = new Set<CardKind | undefined>(['approach', 'meeting'])

/** Whether a card that is out has the whole width of a phone on its side, where it needs that to be read. */
export const needsWidth = (state: GameState) => isLongRead(state, false) || OFFERS.has(state.card?.kind) || Boolean(state.card?.publicity && !state.card.publicity.outcome)

/** The one rule on the first card, then the hint that goes with each question. */
export function ruleFor({ step, how, ladder }: CrazeCard, mine: boolean) {
  if (mine || step > 1) return how
  const most = ladder[ladder.length - 1]
  return `Each turn, one answer doubles their time. The longer it lasts, the more it is worth${most ? `. ${most.name}: ${most.worth}` : ''}.`
}

/** For the line under a player's name, while it lasts. */
export function fameStatus({ craze }: Player): string | null {
  if (!isFamous(craze) || craze.spoiled) return null
  return craze.minutes === 120 ? 'Famous for good' : capital(`${CLOCK[craze.minutes]} of fame`)
}

/** How long somebody has, and what they still have to use it, said to them or about them. */
export function timeInHand({ name, craze }: Player, mine: boolean): string | null {
  if (!isFamous(craze)) return null
  const who = mine ? 'You' : name
  if (craze.spoiled) return `${who} signed a bad offer, and ${mine ? 'have' : 'has'} yet to answer for it.`
  const fame = `${who} ${fameFor(craze.minutes, mine ? ['have', 'are'] : ['has', 'is'])}`
  return craze.left > 0 ? `${fame}, and ${TURNS[craze.left]} left to use it.` : `${fame}, and ${mine ? 'have' : 'has'} to decide whose it is now.`
}

/** Before a roll, for somebody whose space will not matter this turn. */
export function crazeHint(me: Player): string | null {
  const time = timeInHand(me, true)
  return time && `${time} People will reach you before anything on the board does.`
}

/** What stopping here would bring, if anything, and what one more doubling would. */
export function worthLine({ ladder }: CrazeCard, minutes: CrazeMinutes): string {
  const at = ladder.findIndex((rung) => rung.minutes === minutes)
  const [now, then] = [ladder[at], ladder[at + 1]]
  return [
    now && minutes > 15 && `Worth ${now.worth}.`,
    then && `${then.minutes === 120 ? 'For good' : `At ${CLOCK[then.minutes]}`}: ${then.worth}.`,
  ].filter(Boolean).join(' ')
}

export const allWorths = ({ ladder }: CrazeCard) => ladder.map(({ name, worth }) => `${name}: ${worth}.`).join(' ')

/** What an answer did to the clock, or how it ended. */
export function crazeResult({ outcome }: CrazeCard, player: Player, mine: boolean): string {
  if (!outcome) return ''
  const { chosen, doubled, spoiled, minutes } = outcome
  const whose = mine ? 'Your' : `${player.name}'s`
  if (doubled) return `${whose} time doubles: ${CLOCK[minutes]}.`
  const ended = player.craze?.ended
  if (chosen >= 0 && ended && ENDED[ended]) return `${mine ? 'You' : player.name} ${ENDED[ended]}.`
  if (spoiled) return `It ends here, but ${mine ? 'you' : player.name} will hear about it next turn.`
  if (chosen < 0 || ended === 'home') return 'It ends here.'
  return `${whose} time stays at ${CLOCK[minutes]}.`
}

/** "Set it up, doubled. Take every one, stayed." */
export function turnsSoFar({ past, spoiled }: Craze): string {
  return past.map(({ chose, doubled }, i) => `${chose}, ${doubled ? 'doubled' : spoiled && i === past.length - 1 ? 'ended it' : 'stayed'}.`).join(' ')
}

/** For a screen reader, as a turn of fame begins and once it has been used. */
export function crazeAnnouncement(state: GameState, myId: string): string {
  const { card, lastRoll, turnId, waiting } = state
  const player = state.players.find(({ id }) => id === turnId)
  if (!card?.craze || !player) return ''
  const mine = turnId === myId
  const { outcome } = card.craze
  if (outcome) {
    const result = crazeResult(card.craze, player, mine)
    if (!mine && player.craze?.ended === 'given') return `${result} Every bill is halved for everybody, and so is putting a letter right, for the rest of the game.`
    return mine ? [result, outcome.text, outcome.ending].filter(Boolean).join(' ') : result
  }
  const roll = lastRoll?.playerId === turnId ? `${mine ? 'You' : player.name} rolled ${rolled(lastRoll)}. ` : ''
  return `${roll}${timeInHand(player, mine)} ${card.title}.${waiting.includes(myId) ? ' Waiting for you.' : ''}`
}
