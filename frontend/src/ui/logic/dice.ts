import type { Player, Roll } from '../../net/protocol'
import { plural } from './words'

/** Numbers of dice the player may roll this turn, usual choice first. */
export function diceChoices(player: Player): number[] {
  const boosted = player.boostTurns > 0
  if (player.ring === 'inner') return boosted ? [1, 2] : [1]
  return boosted ? [2, 1, 3] : [2]
}

const usual = (ring: Player['ring']) => (ring === 'inner' ? 1 : 2)

/** Why a player may roll more dice than usual, and for how long. */
export function extraDice({ boostTurns }: Player): string {
  const after = boostTurns - 1
  return `Extra dice for giving to a good cause: ${after > 0 ? `this turn and ${plural(after, 'more turn')}` : 'this turn is the last'}.`
}

export const usedExtra = (roll: Roll) => roll.dice.length > usual(roll.ring)

export const rolled = (roll: Roll) => roll.dice.reduce((sum, die) => sum + die, 0)
