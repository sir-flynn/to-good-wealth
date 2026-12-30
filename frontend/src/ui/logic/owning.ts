import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
import type { GameState, Holding, Player, Way } from '../../net/protocol'
import { stageName } from './companyStage'
import { dreamGap, dreamOf } from './progress'
import { plural } from './words'

const ORDER: Holding['kind'][] = ['property', 'business', 'hotel', 'shares']

/** What a player owns in The Good Life, like with like. A stake that only the board knows of counts too. */
export function ownedOutHere({ outer }: GameState, me: Player): Holding[] {
  const listed = me.holdings.filter(({ kind }) => kind === 'hotel').map(({ space }) => space)
  const stakes = outer.flatMap(({ ownerId, label, income = 0, price = 0 }, space): Holding[] =>
    ownerId === me.id && !listed.includes(space)
      ? [{ id: `stake-${space}`, kind: 'hotel', class: 'hotel', name: label, price, mortgage: 0, cashflow: income, qty: 1, space }] : [])
  const all = [...me.holdings, ...stakes]
  return ORDER.flatMap((kind) => all.filter((holding) => holding.kind === kind))
}

/** What one of these goes for today: for shares from a card, the price on the ticker. */
const priceToday = ({ tickers = [] }: Pick<GameState, 'tickers'>, { kind, class: symbol, worth, price }: Holding) =>
  (kind === 'shares' && tickers.find((ticker) => ticker.class === symbol)?.price) || worth || price

export const worthToday = (state: Pick<GameState, 'tickers'>, holding: Holding) => priceToday(state, holding) * holding.qty

/** What it is and what it brings in, on one line. */
export function aboutOwned(state: Pick<GameState, 'tickers'>, holding: Holding): string {
  const { kind, qty, stage, level, cashflow, mortgage } = holding
  const pays = cashflow > 0 ? `pays ${money(cashflow)} each payday` : cashflow < 0 ? `costs ${money(-cashflow)} each payday` : 'pays nothing'
  const words = [
    kind === 'shares' && `${qty.toLocaleString('en-GB')} ${qty === 1 ? 'share' : 'shares'} at ${money(priceToday(state, holding))}`,
    kind === 'business' && stageName(stage),
    level && (kind === 'business' ? (level === 1 ? 'grown once' : 'grown twice') : level === 1 ? 'done up' : 'extended'),
    pays,
    mortgage > 0 && `${money(mortgage)} mortgage`,
  ].filter(Boolean).join(', ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** What is going on with it that its owner should know. */
export function conditionOf({ kind, level = 0, works, runDown, snag }: Holding): string[] {
  const doing = kind === 'business' ? 'Being built up' : works?.level === level ? 'Being put right' : works?.level === 2 ? 'Being extended' : 'Being done up'
  return [
    works?.stopped ? `The work has stopped half finished, and needs ${money(works.cost ?? 0)} more.`
      : works && `${doing}. It should be finished ${works.left > 1 ? `in ${plural(works.left, 'payday')}` : 'on your next payday'}.`,
    runDown && 'Run down, so it pays less until it is put right or done up.',
    snag,
  ].filter((line): line is string => Boolean(line))
}

/** Doing things up and selling belong to the start of a player's own turn. */
export const canManage = (state: GameState, me: Player) => me.ring === 'outer' && state.phase === 'roll' && state.turnId === me.id

/** Why nothing can be done with any of it now, or null while it can. */
export function manageShut(state: GameState, me: Player): string | null {
  if (canManage(state, me)) return null
  if (state.turnId === me.id) return 'You have rolled. You can do things up or sell them at the start of your next turn.'
  const name = state.players.find(({ id }) => id === state.turnId)?.name
  return `${name ? `It is ${name}'s turn. ` : ''}You can do things up or sell them on yours, before you roll.`
}

/** The job that keeps any other from being started, if there is one. */
export const underWay = (holdings: Holding[]) => holdings.find(({ works }) => works && !works.stopped)

/** As big as it can be, so that all there is to do is to put it back as it was. */
const isFull = ({ level = 0 }: Holding) => level >= 2

const canImprove = ({ ways }: Holding) => Boolean(ways?.length)
const canSell = ({ quick = 0 }: Holding) => quick > 0

/** What would make it bigger or better, as a button says it. */
export function improveName(holding: Holding): string {
  const { kind, level, works } = holding
  if (works?.stopped) return 'Finish the work'
  if (isFull(holding)) return 'Put it right'
  return kind === 'business' ? 'Grow it' : level === 1 ? 'Extend it' : 'Do it up'
}

/** The button that opens what can be done with it, or null if that is nothing. */
export function manageName(holding: Holding): string | null {
  if (!canImprove(holding)) return canSell(holding) ? 'Sell it' : null
  return `${improveName(holding)}${canSell(holding) ? ' or sell' : ''}`
}

/** Why it has no quick sale, where a player might look for one. */
export const saleShut = (holding: Holding): string | null =>
  holding.mortgage > 0 && !canSell(holding) && !holding.works ? 'A quick sale would not clear the mortgage.' : null

/** One way of doing it, by the order the server lists them in. */
export function wayName(holding: Holding, { harms }: Way, option: number, { players }: GameState): string {
  const { kind, works } = holding
  if (works?.stopped) return 'Finish the work'
  if (isFull(holding)) return 'Put it right'
  if (kind !== 'business') return option === 0 ? 'Do it properly' : 'Do it for less'
  const rival = players.find(({ id }) => id === harms?.playerId)
  return option === 0 ? 'Take on people of your own' : `Hire ${rival ? `${rival.name}'s` : "a rival's"} people`
}

/** Who else a way of doing it hurts, and what they may do about it. */
export function harmOf({ harms }: Way, { players }: GameState): string | null {
  if (!harms) return null
  const name = players.find(({ id }) => id === harms.playerId)?.name ?? 'They'
  return `${harms.what} ${name} could take you to court over it.`
}

/** What a way of doing it would lead to, for its owner. Who else it touches is said apart, because that is what the choice turns on. */
export function wayFacts(holding: Holding, { cost, adds, risk }: Way, me: Player): string[] {
  const building = holding.kind !== 'business'
  const safe = me.builder ? 'You were sent a builder, so it cannot overrun.' : 'It cannot overrun.'
  return [
    adds > 0 && `Adds ${money(adds)} to each payday${building ? ' once it is finished' : ''}. That makes up for the cost in ${plural(Math.ceil(cost / adds), 'payday')}.`,
    risk > 0 ? `${risk}% chance of overrunning, which costs half as much again.` : building && !holding.works?.stopped && safe,
  ].filter((line): line is string => Boolean(line))
}

/** What a quick sale of this many brings in. */
export const saleOf = ({ quick = 0, qty }: Holding, count = qty) => Math.floor((quick * count) / qty)

/** Whether a buyer may turn up for it. Shares are sold at the day's price, and nobody ever calls about a hotel. */
export const mayFindBuyer = ({ kind }: Holding) => kind === 'property' || kind === 'business'

/** What selling would do, to weigh against the money. */
export function saleFacts(state: GameState, me: Player, holding: Holding, count = holding.qty): string[] {
  const { kind, mortgage, qty, cashflow, works } = holding
  const several = kind === 'shares' && count > 1
  const brings = saleOf(holding, count)
  const worth = Math.floor((worthToday(state, holding) * count) / qty)
  // Shares may go at today's price in full.
  const terms = brings + mortgage < worth ? 'A quick sale pays less' : 'A quick sale pays all of that'
  const pays = Math.floor((cashflow * count) / qty)
  const waits = pays > 0 ? Math.max(1, Math.round(brings / pays)) : 0
  const dream = hasDream(me) ? undefined : dreamOf(state, me)
  const short = dream ? dreamGap(me, dream).cash : 0
  return [
    `${several ? 'They are' : 'It is'} worth ${money(worth)}. ${terms}${mortgage > 0 ? `, and the ${money(mortgage)} mortgage comes out of it` : ''}.`,
    pays > 0 && `Each payday would be ${money(pays)} smaller. Keep ${several ? 'them' : 'it'} and you have as much in about ${plural(waits, 'payday')}.`,
    pays < 0 && `Each payday would be ${money(-pays)} bigger.`,
    works && 'What the work on it has cost would be lost.',
    dream && short > 0 && brings >= short && `That would be all the money ${dream.name} still needs.`,
  ].filter((line): line is string => Boolean(line))
}

/** Something a player has asked to do, with what they asked it of as it then was. */
export interface Asked { turnNo: number; before: Holding; /** What it costs, or brings in. */ sum: number; /** How many to sell, or none for work. */ sold?: number }

/** Says that it is done. It goes by what they own now, not by what was pressed, since a press can be ignored or refused. */
export function askedNews({ turnNo, before, sum, sold }: Asked, state: GameState, me: Player): string | null {
  if (turnNo !== state.turnNo) return null
  const now = me.holdings.find(({ id }) => id === before.id)
  const { name, qty, kind } = before
  if (sold !== undefined) {
    if ((now?.qty ?? 0) !== qty - sold) return null
    return `You sold ${kind === 'shares' ? `${sold.toLocaleString('en-GB')} ${sold === 1 ? 'share' : 'shares'} in ` : ''}${name} for ${money(sum)}.`
  }
  if (!now) return null
  const started = now.works && !now.works.stopped && (!before.works || before.works.stopped)
  if (started) return `Work has started on ${name}, for ${money(sum)}.`
  return now.cashflow > before.cashflow ? `${name} now pays you ${money(now.cashflow)} each payday, for ${money(sum)}.` : null
}
