import type { GameState, Loan, Player } from '../../net/protocol'
import { creditMargin, markedDown } from './credit'

export const LOAN_STEP = 1000
const MAX_LOAN = 1_000_000
export const OPENING_RATE = 40 // rates are in tenths of a percent
const BANK_MARGIN = 60
export const HOME_MARGIN = 20 // what the lender adds to the bank's rate, over a year
export const LOWEST_RATE = 20
export const TOP_RATE = 60

/** What the bank adds to its own rate for this player, every month. */
export const bankMargin = (player: Pick<Player, 'credit'> | undefined) => BANK_MARGIN + creditMargin(player)

/** What this much from the bank costs a player each month. The only place that prices it; mirrors bankPayment in rates.go. */
export function monthlyPayment(player: Pick<Player, 'rate' | 'credit'> | undefined, amount: number, rate = player?.rate ?? OPENING_RATE): number {
  return Math.floor((amount * (bankMargin(player) + rate)) / 1000)
}

/** What a player's mortgage and bank loan would cost each month at a rate. Other loans never change. */
export const ratedPayments = (player: Player, rate: number) =>
  player.loans.reduce((sum, { id, balance }) =>
    sum + (id === 'bank' ? monthlyPayment(player, balance, rate) : id === 'home' ? Math.floor((balance * (HOME_MARGIN + rate)) / 12_000) : 0), 0)

/** Most the bank will lend: whole thousands that the player could still pay for with rates at their highest and a lower credit score. */
export function borrowLimit(player: Player): number {
  if (player.ring !== 'inner') return 0
  const rate = player.rate ?? OPENING_RATE
  const worst = player.rate === undefined ? rate : Math.max(rate, TOP_RATE) // an older server does not look ahead
  const marked = markedDown(player)
  const spare = player.finances.cashflow + ratedPayments(player, rate) - ratedPayments(marked, worst)
  const steps = Math.max(0, Math.floor(spare / monthlyPayment(marked, LOAN_STEP, worst)))
  return Math.min(MAX_LOAN, steps * LOAN_STEP)
}

/** The bank only deals with whoever's turn it is, before they roll or while they still have a card to answer. */
export function bankOpen(state: GameState, player: Player): boolean {
  return player.ring === 'inner' && state.turnId === player.id && (state.phase === 'roll' || state.waiting.includes(player.id))
}

/** Whether anybody would lend this player more, which nobody does once the last lap has been called. Repaying goes on. */
export const lendersOpen = (state: GameState, player: Player): boolean => bankOpen(state, player) && !state.closing

/** Why a player cannot borrow now, or null while they can. */
export const lendersShut = (state: GameState, me: Player): string | null =>
  state.closing ? 'Nobody lends anything now that the last lap has been called. You can still repay.' : bankShut(state, me, 'borrow')

/** Why a player cannot do this at the bank now, said where they would otherwise do it. Null while it is open. */
export function bankShut(state: GameState, me: Player, what: string): string | null {
  if (bankOpen(state, me)) return null
  if (state.turnId !== me.id) {
    const name = state.players.find(({ id }) => id === state.turnId)?.name
    return `${name ? `It is ${name}'s turn. ` : ''}You can ${what} on yours.`
  }
  return state.phase === 'choose' ? `Choose a deal first. Then you can ${what}.` : `You can ${what} on your next turn.`
}

/** Loans taken out in play are repaid in steps. The ones that came with the job go only in full. */
export const inSteps = ({ id }: Loan) => id === 'bank' || id === 'dear'

/** The dearer lender has to be cleared before anybody else. */
export const mustWait = ({ id }: Loan, me: Player) => id !== 'dear' && me.loans.some((loan) => loan.id === 'dear')

/** Whether spending this much less each month would take a player out of The Grind who is not on the way out already. */
export const setsFree = ({ finances: { passive, expenses } }: Player, saves: number) => passive <= expenses && passive > expenses - Math.floor(saves)

/** Most of this loan the player can clear now. */
export function repayLimit(loan: Loan, me: Player): number {
  const { cash } = me
  if (mustWait(loan, me)) return 0
  if (inSteps(loan)) return Math.floor(Math.max(0, Math.min(loan.balance, cash)) / LOAN_STEP) * LOAN_STEP
  return cash >= loan.balance ? loan.balance : 0
}
