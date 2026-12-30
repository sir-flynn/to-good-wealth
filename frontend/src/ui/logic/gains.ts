import { money } from '../../net/money'
import type { Holding, SaleTax, Taxes } from '../../net/protocol'

export const GAINS_EXPLAINED = 'You pay tax on what a thing has gained while it was yours, over what you paid for it or, if it came with you, over what it was worth on the day you left The Grind. What you spent on making it better counts too. The first £3,000 of gains in a year is free, and a year is four paydays.'

/** What a sale brings after tax, as a sentence to read before choosing. */
export function saleLine({ gain, tax, net, away }: SaleTax): string {
  if (away) return `You live abroad, so there is no tax. If you come home too soon, there is ${money(away)}.`
  if (tax > 0) return `You get ${money(net)} after ${money(tax)} tax.`
  if (gain < 0) return `It has lost ${money(-gain)} since it was yours, so there is no tax. The loss comes off what you gain later.`
  return gain === 0 ? 'It has gained nothing since it was yours, so there is no tax.' : 'There is no tax, because what it has gained is within what is free.'
}

/**
 * What selling some of these shares at once comes to. The server sends the figures for all of them, and this mirrors saleTax in gains.go
 * for any number. Shares never have the lower rate.
 */
export function shareSale({ quick = 0, quickTax = 0, base = 0, qty }: Holding, count: number, { free, losses = 0, rate, abroad }: Taxes): SaleTax {
  const paid = Math.floor(((quick + quickTax) * count) / qty)
  const gain = paid - Math.floor((base * count) / qty)
  const spared = Math.min(Math.max(0, gain), free + losses)
  const tax = gain > 0 ? Math.min(paid, Math.floor(((gain - spared) * rate) / 100)) : 0
  return abroad ? { gain, free: spared, tax: 0, net: paid, away: tax } : { gain, free: spared, tax, net: paid - tax }
}

/** The same for anything a player owns: all of it, or some of their shares. */
export function quickSale(holding: Holding, count: number, taxes?: Taxes): SaleTax {
  const { quick = 0, quickTax = 0, base = 0, qty, mortgage } = holding
  if (taxes && count < qty) return shareSale(holding, count, taxes)
  const net = Math.floor((quick * count) / qty)
  const gain = base ? quick + quickTax + mortgage - base : 0
  // Only what is sold abroad has gained more than is free and is not taxed.
  const away = taxes?.abroad && quickTax === 0 ? Math.floor((Math.max(0, gain - taxes.free - (taxes.losses ?? 0)) * taxes.rate) / 100) : 0
  return { gain, free: 0, tax: quickTax, net, ...(away > 0 && { away }) }
}
