import { money } from '../../net/money'
import type { BetKind, CasinoCard } from '../../net/protocol'

type Bet = CasinoCard['bets'][number]
type Spin = NonNullable<CasinoCard['last']>

const NUMBERS = 37 // on the wheel, counting the 0

export const BET_NAMES: Record<BetKind, string> = { even: 'Half', dozen: 'A dozen', number: 'One number' }

const range = (from: number, to: number) => `${from} to ${to}`

/** What a bet covers, as the server counts it: a number, or the first, second or third part of 1 to 36. */
export function covers(kind: BetKind, on: number): string {
  if (kind === 'number') return `${on}`
  const size = kind === 'even' ? 18 : 12
  return range((on - 1) * size + 1, on * size)
}

/** Everything a bet of this kind could be on. */
export const placesFor = (kind: BetKind): number[] =>
  kind === 'number' ? Array.from({ length: NUMBERS }, (_, i) => i) : kind === 'even' ? [1, 2] : [1, 2, 3]

export const oddsOf = (bet: Bet) => `${bet.in} in ${NUMBERS}, pays ${bet.pays} to 1`

/** What a win would really bring, since one evening may only win so much. */
export const winOf = ({ pays }: Bet, stake: number, most = Infinity) => Math.min(stake * pays, most)

/** What £100 brings back on average. The bets are all alike in this, which is the point. */
export const bringsBack = (bet: Bet) => `£${((100 * bet.in * (bet.pays + 1)) / NUMBERS).toFixed(2)}`

/** How the last spin went, in the same few words whether it won or lost. */
export function spinNews({ kind, on, stake, ball, won }: Spin, who = 'You'): string {
  return `The ball stopped on ${ball}. ${who} had ${covers(kind, on)}, and ${won > 0 ? `won ${money(won - stake)}` : `lost ${money(stake)}`}.`
}

/** "£12,000 up", "£3,000 down", "level" */
export const upOrDown = (net: number) => (net === 0 ? 'level' : `${money(Math.abs(net))} ${net > 0 ? 'up' : 'down'}`)
