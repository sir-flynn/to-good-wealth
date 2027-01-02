import type { HonourNews } from '../../net/protocol'
import { useMe } from '../../net/store'
import { Icon } from '../common/Icon'
import { Decision } from '../turn/Decision'
import type { ActionSender } from '../turn/useAction'
import { OfferLetter } from './OfferLetter'
import styles from './HonourLetter.module.css'

/** A letter from the Cabinet Office, as a turn begins. Nobody else at the table is told of it. */
export function HonourLetter({ letter, act, busy }: ActionSender & { letter: NonNullable<HonourNews['letter']> }) {
  const me = useMe()
  return (
    <Decision name="honour" title={letter.title} detail="Only you can see this. Open it, and take your time." mark={<span className={styles.mark}><Icon name="kind:letter" size={20} /></span>} sheet="A letter in confidence">
      <OfferLetter letter={letter} to={me?.name ?? 'you'} act={act} busy={busy} />
    </Decision>
  )
}
