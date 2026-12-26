import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { stageName } from './companyStage'
import { plural } from './words'

export interface SheetLine { id: string; label: string; detail?: string; value: number }
export interface BalanceSheet { assets: SheetLine[]; debts: SheetLine[]; owned: number; owed: number; netWorth: number }

const total = (lines: SheetLine[]) => lines.reduce((sum, { value }) => sum + value, 0)
const monthly = (amount: number) => (amount === 0 ? 'No income' : `${money(amount)} a month`)

/** What a player owns and owes, with shares at the price paid and the rest at what similar ones sell for. */
export function balanceSheet(state: GameState, me: Player): BalanceSheet {
  const assets: SheetLine[] = [{ id: 'cash', label: 'Cash', value: me.cash }]
  const debts: SheetLine[] = []
  if (me.ring === 'outer') {
    // Everything from The Grind was left behind at the gate.
    state.outer.forEach((space, i) => {
      if (space.ownerId === me.id) assets.push({ id: `stake-${i}`, label: space.label, detail: `Adds ${money(space.income ?? 0)} each payday`, value: space.price ?? 0 })
    })
  } else {
    if (me.pension?.pot) assets.push({ id: 'pension', label: 'Pension pot', detail: 'Locked until you leave The Grind', value: me.pension.pot })
    if (me.home) assets.push({ id: 'home', label: 'Your home', detail: 'You live here, so it pays you nothing', value: me.home })
    for (const { id, kind, name, price, qty, cashflow, mortgage, stage, worth } of me.holdings) {
      const about = kind === 'shares' ? `${plural(qty, 'share')} at ${money(price)}` : kind === 'business' ? stageName(stage) : ''
      assets.push({ id, label: name, detail: [about, monthly(cashflow)].filter(Boolean).join(', '), value: (worth || price) * qty })
      if (mortgage > 0) debts.push({ id: `mortgage-${id}`, label: 'Mortgage', detail: name, value: mortgage })
    }
    for (const { id, name, balance, payment } of me.loans) debts.push({ id, label: id === 'home' ? 'Mortgage on your home' : name, detail: monthly(payment), value: balance })
  }
  const [owned, owed] = [total(assets), total(debts)]
  return { assets, debts, owned, owed, netWorth: owned - owed }
}
