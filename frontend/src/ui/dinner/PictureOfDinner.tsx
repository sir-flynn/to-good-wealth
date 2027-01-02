import { useEffect } from 'react'
import { useMe } from '../../net/store'
import { DINNER_STILLS } from '../../scene/skyDinner/stills'
import { Answers } from '../table/Answers'
import { Opened } from '../table/Opened'
import { useAction } from '../turn/useAction'
import { CameOf } from './CameOf'
import { Chairs } from './Chairs'
import { useOuting } from './outing'
import styles from './PictureOfDinner.module.css'
import { useSeated } from './useSeated'
import { seatsOf, shortOf } from './words'

const close = () => useOuting.setState({ picture: null, broken: false })

/** The same evening as a sheet with a picture on it, for somebody for whom nothing is to move or nothing can. */
export function PictureOfDinner({ id }: { id: string }) {
  const { table, reply, title } = useSeated(id)
  const broken = useOuting((outing) => outing.broken)
  const cash = useMe()?.cash ?? 0
  const { act, busy } = useAction()
  const gone = !table && !reply
  useEffect(() => { if (gone) close() }, [gone])
  if (gone) return null
  const { address, alt } = DINNER_STILLS[reply ? 'city' : 'table']
  return (
    <Opened title={title} onClose={close}>
      <div className={styles.evening}>
        {broken && <p role="status">The lift is out of order, so here is a picture.</p>}
        {address && <img src={address} alt={alt} width={1280} height={720} />}
        <div className={styles.beside}>
          {table && <Chairs table={table} />}
          {table && <Answers stacked busy={busy} note={shortOf(table, cash)} answers={seatsOf(table, cash, act)} />}
          {reply && <CameOf reply={reply} />}
        </div>
      </div>
    </Opened>
  )
}
