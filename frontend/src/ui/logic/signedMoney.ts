import { money } from '../../net/money'

/** '+£300', '-£300', for a change */
export const signedMoney = (n: number) => `${n > 0 ? '+' : ''}${money(n)}`
