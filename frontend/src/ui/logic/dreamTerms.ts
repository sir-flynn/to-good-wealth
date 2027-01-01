import { shortMoney } from '../../net/money'
import type { Dream } from '../../net/protocol'

/** What a dream is worth in this game, which says nothing about any real place, and what a player pays for it. */
export function dreamTerms({ value, yearly, price }: Pick<Dream, 'value' | 'yearly' | 'price'>) {
  return yearly
    ? { value: `${shortMoney(value)} a year in this game`, pay: `${shortMoney(price)} set aside` }
    : { value: `Worth ${shortMoney(value)} in this game`, pay: `${shortMoney(price)} deposit` }
}
