import { money } from '../../net/money'
import type { Sleeping } from '../../net/protocol'
import { plural } from './words'

/** Where things stand, for the only person who may know. */
export function sleepingLine({ inCar, left, help = 0, home }: Sleeping): string | null {
  if (inCar) return `You are sleeping in the car. ${left === 1 ? 'Your next payday is the last of it.' : `It lasts ${plural(left, 'more payday')} at most.`}`
  return help > 0 ? `Your home costs half for ${plural(help, 'more payday')}. That is ${money(home / 2)} back each time.` : null
}

export function sleepingSoFar({ paydays, saved, cost }: Sleeping): string {
  if (paydays === 0) return 'Nothing has been saved yet. That comes with your next payday.'
  return `Over ${plural(paydays, 'payday')} it has saved you ${money(saved)}, and ${cost > 0 ? `what went wrong has cost ${money(cost)}` : 'nothing has gone wrong so far'}.`
}
