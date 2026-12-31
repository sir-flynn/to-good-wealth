import { money } from '../../net/money'
import type { CashReason, Missed, Player } from '../../net/protocol'
import { signedMoney } from './signedMoney'
import { listOf, plural } from './words'

const MOVING_ON = 5 // seconds; the server takes less than this between the moves it makes for somebody

export const isAway = ({ bot, connected }: Player) => !bot && !connected

/** What the others are told while the game waits for somebody who has dropped, and then plays for them. */
export const awayNews = ({ name, asleep }: Player, playedFor: boolean) =>
  asleep ? `${name} has gone to bed. Playing for them until they are back` : playedFor ? `Playing for ${name} until they are back` : `${name} has lost their connection. Playing on without them in`

/** What they are told while the game plays for somebody who is there but does not move. */
export const quietNews = ({ name }: Player) => `${name} has gone quiet. Playing for them until they are back`

/** The same when they are not the only one being waited for. */
export function waitingNews(others: Player[]): string {
  const gone = others.filter((player) => isAway(player) && !player.asleep).map(({ name }) => name)
  const lost = gone.length === 0 ? '' : ` ${listOf(gone)} ${gone.length === 1 ? 'has lost their connection' : 'have lost their connections'}.`
  return `Waiting for ${listOf(others.map(({ name }) => name))}${lost && `.${lost}`}`
}

/** "40 seconds", "a minute", "2 minutes" */
const howLong = (seconds: number) => (seconds < 60 ? `${seconds} seconds` : seconds < 120 ? 'a minute' : `${Math.floor(seconds / 60)} minutes`)

/** After a while of nothing happening, that somebody is still there and thinking. */
export const decidingNews = ({ name }: Player, seconds: number) => `${name} has been deciding for ${howLong(seconds)}`

/** Whether the wait for somebody who has dropped is over. */
export function isPlayedFor({ missed }: Player, seconds: number | null): boolean {
  const begun = Boolean(missed && (missed.turns > 0 || missed.offers.length > 0 || missed.settled?.length || missed.tax || missed.vat))
  return seconds === null || (begun && seconds <= MOVING_ON)
}

/** What moved their cash most while they were away: "Mostly that was The boiler (-£4,200) and Payday (+£900)." */
const whyIt = (reasons: CashReason[]) =>
  reasons.length === 0 ? '' : ` ${reasons.length === 1 ? 'That was' : 'Mostly that was'} ${listOf(reasons.map(({ change, why }) => `${why} (${signedMoney(change)})`))}.`

/** What a player hears when they are back. */
export function missedNews({ turns, offers, more = 0, settled = [], tax = 0, vat, before, after }: Missed, reasons: CashReason[] = []): string[] {
  const named = more > 0 ? [...offers, `${more} more`] : offers
  return [
    turns > 0 ? `${plural(turns, 'turn was', 'turns were')} taken for you.` : '',
    offers.length > 0 ? `${plural(offers.length + more, 'offer was', 'offers were')} turned down for you: ${listOf(named)}.` : '',
    settled.length > 0 ? `${listOf(settled)} took you to court, and it was settled for you.` : '',
    vat ? 'Your businesses were registered for VAT for you, because it was due.' : '',
    tax > 0 ? `The Ministry was answered for you, for ${money(tax)}.` : '',
    before === after ? 'Your cash has not changed.' : `Your cash went from ${money(before)} to ${money(after)}.${whyIt(reasons)}`,
  ].filter(Boolean)
}
