import type { Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import styles from './HonourMark.module.css'

/** The small medal that stays beside somebody the Palace has honoured, whether or not they use a title. */
export const HonourMark = ({ player, size }: { player: Player; size: number }) => player.honour ? (
  <span className={styles.mark} title="Honoured by the Palace"><Icon name="honour" size={size} weight={9} /><span className={text.hidden}>Honoured by the Palace</span></span>
) : null
