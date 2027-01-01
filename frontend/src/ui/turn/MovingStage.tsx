import { useEffect, useState } from 'react'
import type { GameState, Roll } from '../../net/protocol'
import { DICE_MS } from '../../scene/timing'
import { rolled, usedExtra } from '../logic/dice'
import { Dice } from './Dice'
import { SmallCard } from './SmallCard'
import styles from './MovingStage.module.css'

interface Props { state: GameState; roll: Roll; myId: string }

/** Says nothing about the result until the dice on the board have landed. */
export function MovingStage({ state, roll, myId }: Props) {
  const [landed, setLanded] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLanded(true), DICE_MS)
    return () => clearTimeout(timer)
  }, [])

  const mine = roll.playerId === myId
  const player = state.players.find((p) => p.id === roll.playerId)
  const name = player?.name ?? 'Somebody'
  const colour = mine ? undefined : player?.colour
  if (!landed) return <SmallCard title="Rolling" colour={colour}><p>{mine ? 'Good luck.' : `${name} is rolling.`}</p></SmallCard>
  const place = state[roll.ring][roll.to]
  return (
    <SmallCard title={`${mine ? 'You' : name} rolled ${rolled(roll)}`} colour={colour}>
      <div className={styles.dice}><Dice values={roll.dice} /></div>
      {usedExtra(roll) && <p>Extra dice, for giving to a good cause.</p>}
      {place && <p>Heading for {place.place?.name ?? place.label}</p>}
    </SmallCard>
  )
}
