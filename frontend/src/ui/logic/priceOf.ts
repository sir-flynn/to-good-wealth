import { money } from '../../net/money'

/** What an answer costs and, where they can pay for it, what that leaves them. */
export const priceOf = (cost: number, cash: number) => (cost <= 0 ? 'Free' : cost > cash ? money(cost) : `${money(cost)}, leaves you ${money(cash - cost)}`)
