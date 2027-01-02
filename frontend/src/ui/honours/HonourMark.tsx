import type { Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import styles from './HonourMark.module.css'

/** The small medal that stays beside somebody who has been honoured, whether or not they use a title. */
export const HonourMark = ({ player, size }: { player: Pick<Player, 'honour'>; size: number }) => player.honour ? (
  <span className={styles.mark} title="On the honours list"><Icon name="honour" size={size} weight={9} /><span className={text.hidden}>On the honours list</span></span>
) : null
