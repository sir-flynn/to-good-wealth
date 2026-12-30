import { money } from '../../net/money'
import type { GameState, HobbyCard, Player } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { listOf, plural } from './words'

export const HOBBY_PAYDAYS = 5

/** What a hobby comes to, beside what there is to pay for it with. */
export function hobbyFacts({ join, monthly, all, gives }: HobbyCard, me: Player | undefined): Fact[] {
  return [
    { label: 'Joining, then five paydays', value: money(all), strong: true, explain: `${money(join)} to join, and ${money(monthly)} each payday. That is part of what you spend, so it can hold you back from The Good Life. You can give it up before any roll.` },
    ...(me ? [{ label: 'You have left each month', value: money(me.finances.cashflow) }] : []),
    { label: 'After five paydays', value: gives },
  ]
}

/** Where somebody has got to with it. */
export function hobbyLine({ hobby, ring }: Player): string | null {
  if (!hobby || ring === 'outer') return null
  const { name, monthly, saves = 0, brings = 0, done, paydays } = hobby
  const net = brings + saves - monthly
  const each = net > 0 ? `it leaves you ${money(net)} up each payday` : `${money(-net)} a payday`
  return done ? `${name}: ${each}.` : `${name}: ${each}. ${paydays} of ${HOBBY_PAYDAYS} paydays so far.`
}

/** What giving it up would bring in today. */
export function giveUpValue({ kit = 0, sells = 0, name }: NonNullable<Player['hobby']>): string {
  const brings = [sells > 0 ? `${money(sells)} for the ${name.toLowerCase()}` : '', kit > 0 ? `${money(Math.floor(kit / 3))} for the kit` : ''].filter(Boolean)
  return brings.length > 0 ? `You would get ${listOf(brings)}.` : 'It costs nothing to stop.'
}

/** The turn after the fifth payday, when it has given all it has to give and still costs something. */
export const hobbyJustDone = ({ hobby, ring }: Player) =>
  ring === 'inner' && Boolean(hobby?.done) && hobby?.paydays === HOBBY_PAYDAYS && hobby.monthly > (hobby.saves ?? 0) + (hobby.brings ?? 0)

export const canGiveUp = (state: GameState, me: Player) => me.ring === 'inner' && Boolean(me.hobby) && state.turnId === me.id && state.phase === 'roll'

export const knows = ({ learnt = [] }: Player, kind: string) => learnt.some((thing) => thing.kind === kind)

/** Everywhere that somebody with wings could fly to, those that earn a stamp first. */
export function flights({ outer }: GameState, { stamps, cash }: Player) {
  const been = (name: string) => stamps.some((stamp) => stamp.name === name)
  return outer
    .flatMap(({ kind, label, price = 0 }, pos) => (kind === 'visit' ? [{ pos, label, been: been(label), detail: `${money(price)} to go in${price > cash ? ', which you do not have' : ''}. ${been(label) ? 'You have this stamp.' : 'A new stamp.'}` }] : []))
    .sort((a, b) => Number(a.been) - Number(b.been))
}

export const missedMonths = ({ missed = 0 }: NonNullable<Player['hobby']>) => (missed > 0 ? ` You have missed ${plural(missed, 'payday')} for want of money.` : '')
