import type { PlaceCategory, Stamp } from '../../net/protocol'
import { Icon } from '../common/Icon'
import styles from './PassportStamp.module.css'

/** Frames in a 100 x 100 box, stretched to fit the stamp. Each kind of place has its own shape, as real ones do. */
const RECT = 'M2 3H98V97H2Z M6 9H94V91H6Z'
const OVAL = 'M2 50A48 47 0 1 1 98 50A48 47 0 1 1 2 50Z M6 50A44 41 0 1 1 94 50A44 41 0 1 1 6 50Z'
const OCTAGON = 'M14 3H86L98 24V76L86 97H14L2 76V24Z'
const TICKET = 'M2 3H98V38A7 12 0 0 0 98 62V97H2V62A7 12 0 0 0 2 38Z'

const FRAMES: Record<PlaceCategory, string> = {
  restaurant: OVAL,
  hotel: RECT,
  bar: OCTAGON,
  club: TICKET,
  harbour: OVAL,
  airfield: OCTAGON,
  store: TICKET,
  landmark: RECT,
}

const TILTS = [-3, 2, -1, 3, -2, 1]

export function PassportStamp({ stamp, index }: { stamp: Stamp; index: number }) {
  const { category, name } = stamp
  return (
    <li className={styles.stamp} data-ink={index % 3} style={{ rotate: `${TILTS[index % TILTS.length]}deg` }}>
      <svg aria-hidden="true" className={styles.frame} viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d={category ? FRAMES[category] : RECT} vectorEffect="non-scaling-stroke" />
      </svg>
      <Icon name={category ? `place:${category}` : 'kind:giving'} size={24} />
      <span>{name}</span>
    </li>
  )
}
