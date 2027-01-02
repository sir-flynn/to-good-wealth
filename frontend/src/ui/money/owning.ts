import { money } from '../../net/money'
import type { GameState, Holding, Player } from '../../net/protocol'
import { balanceSheet, capital } from '../logic/balanceSheet'
import { stageName } from '../logic/companyStage'
import type { PictureName } from './pictures'

export interface Owned { id: string; picture: PictureName; label: string; figure: string; unit?: string; detail?: string }

const PICTURES: Record<string, PictureName> = { home: 'home', aside: 'envelope', pension: 'pot' }

/** Something bought in The Grind, by what counts there: how many shares, or what it pays a month. What it would fetch comes after that. */
function bought({ id, kind, name, price, qty, cashflow, mortgage, stage, worth }: Holding): Owned {
  if (kind === 'shares') {
    const all = `${money((worth || price) * qty)} in all`
    return {
      id, picture: kind, label: name, figure: qty.toLocaleString('en-GB'), unit: qty === 1 ? 'share' : 'shares',
      detail: [worth ? `Bought at ${money(price)}, now ${money(worth)} each` : `Bought at ${money(price)} each`, qty > 1 && all, cashflow > 0 && `pays ${money(cashflow)} a month`].filter(Boolean).join(', '),
    }
  }
  const about = [kind === 'business' && stageName(stage), `worth ${money((worth || price) * qty)}`, mortgage > 0 && `${money(mortgage)} mortgage`]
  return { id, picture: kind, label: name, figure: money(cashflow), unit: 'a month', detail: capital(about.filter(Boolean).join(', ')) }
}

/** Everything somebody in The Grind owns besides their cash, in the order of the balance sheet. */
export const ownedInGrind = (state: GameState, me: Player): Owned[] =>
  balanceSheet(state, me).assets.map(({ id, label, detail, value }) => {
    const holding = me.holdings.find((each) => each.id === id)
    return holding ? bought(holding) : { id, picture: PICTURES[id] ?? 'home', label, figure: money(value), detail }
  })

/** How what came from cards is sold, which nobody does from here. */
export function howSold({ holdings, companies = [] }: { holdings: Holding[]; companies?: GameState['companies'] }): string | null {
  const listed = new Set(companies.map(({ id }) => id))
  const shares = holdings.filter(({ kind }) => kind === 'shares')
  const ways = [
    shares.some(({ class: id }) => !listed.has(id)) && 'shares sell when a card for the same company comes up',
    holdings.some(({ kind }) => kind !== 'shares') && 'property and businesses when a buyer calls',
  ].filter((way): way is string => Boolean(way))
  const market = shares.some(({ class: id }) => listed.has(id)) && 'Companies with reports sell in the stock market.'
  const called = ways.length === 1 && !ways[0].startsWith('shares') ? 'Property and businesses sell when a buyer calls' : capital(ways.join(', '))
  return [called && `${called}.`, market].filter(Boolean).join(' ') || null
}
