import type { DinnerTable, Player } from '../../net/protocol'
import { wayToDinner } from '../../scene/skyDinner/evening'
import { Button } from '../common/Button'
import { Icon } from '../common/Icon'
import { Answers } from '../table/Answers'
import { Decision } from '../turn/Decision'
import type { ActionSender } from '../turn/useAction'
import { Chairs } from './Chairs'
import styles from './Slip.module.css'
import { goUp, seePicture } from './outing'
import { seatsOf, shortOf } from './words'

/** The three chairs, for whoever has accepted and is not there. Nobody has to go up to answer. */
export function TableSlip({ table, me, act, busy }: ActionSender & { table: DinnerTable; me: Player }) {
  const still = wayToDinner() === 'still'
  return (
    <Decision
      name="dinner" title={table.title} detail="Take a seat before you roll, or dinner goes on without you." sheet={table.title}
      mark={<span className={styles.mark}><Icon name="place:restaurant" size={20} /></span>}
      answers={<Answers stacked busy={busy} note={shortOf(table, me.cash)} answers={seatsOf(table, me.cash, act)} />}
    >
      {(close) => (
        <>
          <Chairs table={table} />
          <Button onClick={() => { close(); if (still) seePicture(table.id); else goUp(table.id) }}>{still ? 'See a picture' : 'Go up to the table'}</Button>
        </>
      )}
    </Decision>
  )
}
