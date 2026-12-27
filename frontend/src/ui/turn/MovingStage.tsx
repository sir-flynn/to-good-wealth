import { useEffect, useState } from 'react'
import type { GameState, Roll } from '../../net/protocol'
import { DICE_MS } from '../../scene/timing'
import text from '../common/text.module.css'
import { rolled, usedExtra } from '../logic/dice'
import { Dice } from './Dice'
import { Stage } from './Stage'

interface Props { state: GameState; roll: Roll; myId: string }

/** Says nothing about the result until the dice on the board have landed. */
export function MovingStage({ state, roll, myId }: Props) {
  const [landed, setLanded] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLanded(true), DICE_MS)
    return () => clearTimeout(timer)
  }, [])

  const mine = roll.playerId === myId
  const name = state.players.find((p) => p.id === roll.playerId)?.name
  if (!landed) return <Stage title="Rolling"><p className={text.body}>{mine ? 'Good luck.' : `${name} is rolling.`}</p></Stage>
  const place = state[roll.ring][roll.to]
  return (
    <Stage title={`${mine ? 'You' : name} rolled ${rolled(roll)}`}>
      <Dice values={roll.dice} />
      {usedExtra(roll) && <p className={text.quiet}>Extra dice, for giving to a good cause.</p>}
      {place && <p className={text.body}>Heading for {place.place?.name ?? place.label}</p>}
    </Stage>
  )
}
