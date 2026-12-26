import type { Player, Roll } from '../../net/protocol'

/** Numbers of dice the player may roll this turn, usual choice first. */
export function diceChoices(player: Player): number[] {
  const boosted = player.boostTurns > 0
  if (player.ring === 'inner') return boosted ? [1, 2] : [1]
  return boosted ? [2, 1, 3] : [2]
}

export const rolled = (roll: Roll) => roll.dice.reduce((sum, die) => sum + die, 0)
