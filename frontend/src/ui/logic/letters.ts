import { money } from '../../net/money'
import type { Card, Figures, Letter, LetterStamp } from '../../net/protocol'
import type { Fact } from '../common/FactList'
import { MINISTRY, TAX_EXPLAINED, taxLeft } from './tax'

export const SEALS_COPIED = 'The seal looked right, because a seal can be copied. So can a letterhead. The words are what gave it away.'

const FIGURES: [keyof Figures, string][] = [['tax', 'Tax'], ['vat', 'VAT'], ['fines', 'Fines'], ['interest', 'Interest'], ['penalty', 'Penalty'], ['total', 'In all']]

/** The figures of a letter, line by line, with what they come to in the last. */
export function sumsOf({ return: due, figures = {}, cost, gain }: Pick<Letter, 'return' | 'figures' | 'cost' | 'gain'>): Fact[] {
  if (due) {
    const { untaxed, free, rate, tax, pot } = due
    return [
      { label: 'Paid to you untaxed', value: money(untaxed), explain: TAX_EXPLAINED },
      { label: 'Free of tax', value: money(free) },
      { label: `Tax, ${rate}% of the rest`, value: money(tax), strong: pot === 0 },
      ...(pot > 0 ? [{ label: 'Set aside', value: money(pot) }, { label: 'Left to pay', value: money(taxLeft(tax, pot)), strong: true }] : []),
    ]
  }
  if (cost) return [{ label: 'Paid', value: money(cost), strong: true }]
  if (gain) return [{ label: 'Paid back to you', value: money(gain), strong: true }]
  return FIGURES.flatMap(([key, label]) => (figures[key] ? [{ label, value: money(figures[key]), strong: key === 'total' }] : []))
}

/** "MBE/7/K": looks like filing. The same title always has the same one, on the table and in the list, and it says nothing else. */
export function referenceOf(title: string): string {
  const sum = [...title].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) % 9973, 7)
  return `MBE/${1 + (sum % 97)}/${String.fromCharCode(65 + (sum % 26))}`
}

const SHORT = 240 // letters, up to which a letter is its own summary

/** What nobody should have to open a letter to learn: all of a short one and, of a longer one, every sentence with a figure or a date in it. */
export function gistOf(body: string): string {
  if (body.length <= SHORT) return body
  const sentences = body.split(/(?:\. )(?=[A-Z“£])/).map((words, i, all) => (i < all.length - 1 ? `${words}.` : words))
  const exact = sentences.filter((words) => /\d/.test(words))
  return (exact.length > 0 ? exact : sentences.slice(0, 1)).join(' ')
}

export const STAMPED: Record<LetterStamp, string> = { paid: 'Paid', late: 'Late' }

/** All that anybody but its reader ever learns of one, true or false. The server says the same in the log. */
export const letterCame = (name: string) => `A letter from the ${MINISTRY} came for ${name}.`

/** Found out as a false one, once its reader has answered. */
export const isFoundOut = ({ approach }: Card) => Boolean(approach?.reveal)
