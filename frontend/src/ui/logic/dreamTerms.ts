import { shortMoney } from '../../net/money'
import type { Dream } from '../../net/protocol'

/** What a dream is said to be worth, which is invented, and what a player pays for it. */
export function dreamTerms({ value, yearly, price }: Pick<Dream, 'value' | 'yearly' | 'price'>) {
  return yearly
    ? { value: `About ${shortMoney(value)} a year`, pay: `${shortMoney(price)} set aside` }
    : { value: `Worth about ${shortMoney(value)}`, pay: `${shortMoney(price)} deposit` }
}
