import { audio } from '../../audio'
import type { GameState } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import type { OpenPanel } from '../panels'
import styles from './MarketButton.module.css'
import { NewReport } from './NewReport'
import { useUnread } from './useUnread'

/** The stock market beside the money, where that is only a line. It is always there, since shares change hands on anybody's turn. */
export function MarketButton({ state, open }: { state: GameState; open: OpenPanel }) {
  const unread = useUnread(state)
  if (!state.companies?.length) return null
  return (
    <button
      type="button"
      className={styles.button}
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        open('investor')
      }}
    >
      <Icon name="kind:shares" size={20} />
      <span aria-hidden="true">Shares</span>
      <span className={text.hidden}>Stock market</span>
      {unread && <span className={styles.new}><NewReport /></span>}
    </button>
  )
}
