import type { GameState, Loan, Player } from '../../net/protocol'
import { creditMargin, markedDown } from './credit'

export const LOAN_STEP = 1000
const MAX_LOAN = 1_000_000
const OPENING_RATE = 40 // rates are in tenths of a percent
const BANK_MARGIN = 60
const HOME_MARGIN = 20
export const LOWEST_RATE = 20
export const TOP_RATE = 60

/** What this much from the bank costs a player each month. The only place that prices it; mirrors bankPayment in rates.go. */
export function monthlyPayment(player: Pick<Player, 'rate' | 'credit'> | undefined, amount: number, rate = player?.rate ?? OPENING_RATE): number {
  const margin = BANK_MARGIN + creditMargin(player)
  return Math.floor((amount * (margin + rate)) / 1000)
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

/** Most of this loan the player can clear now. The bank loan goes in thousands, the others only in full. */
export function repayLimit(loan: Loan, cash: number): number {
  if (loan.id === 'bank') return Math.floor(Math.max(0, Math.min(loan.balance, cash)) / LOAN_STEP) * LOAN_STEP
  return cash >= loan.balance ? loan.balance : 0
}

export interface Shortfall { short: number; borrow: number; canBorrow: boolean }

/** How far a price is out of reach, and whether a loan would close the gap. */
export function shortfall(price: number, player: Player, state: GameState): Shortfall | null {
  const short = price - player.cash
  if (short <= 0) return null
  const borrow = Math.ceil(short / LOAN_STEP) * LOAN_STEP
  return { short, borrow, canBorrow: bankOpen(state, player) && borrow <= borrowLimit(player) }
}
