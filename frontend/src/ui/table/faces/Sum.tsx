import { money, shortMoney } from '../../../net/money'
import type { ThingName } from '../../logic/things'
import { usePlaces } from '../usePlaces'
import styles from './Faces.module.css'

const LEAST = 14
/** How wide a digit is for its height, in Krona and in Albert. */
const [WIDE, NARROW] = [0.84, 0.6]

/** The size at which a sum fits: smaller until it does, and never under 14, where it changes to the narrower letters. */
export function fitting(letters: number, room: number, most: number): { fontSize: number; fontFamily?: string; fontWeight?: number } {
  const size = Math.floor(Math.min(most, room / (letters * WIDE)))
  return size >= LEAST ? { fontSize: size } : { fontSize: Math.max(LEAST, Math.floor(Math.min(17, room / (letters * NARROW)))), fontFamily: 'var(--albert)', fontWeight: 700 }
}

/** A sum on the face of a thing, as large as there is room for. */
export function Sum({ amount, on, beside = 0 }: { amount: number; on: ThingName; /** What stands beside it on the same line, in pixels, edges and all. */ beside?: number }) {
  const { at, form } = usePlaces().places
  const box = at[on]
  const room = box ? box[2] - box[0] - beside : Infinity
  const whole = money(amount)
  const words = whole.length * NARROW * LEAST > room ? shortMoney(amount) : whole // the name of the thing has every digit
  return <span data-figure className={styles.figure} style={box && fitting(words.length, room, form === 'laptop' ? 26 : 17)}>{words}</span>
}
