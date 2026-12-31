import { audio } from '../../audio'
import { useAway } from '../../scene/world/away'
import { lookBack, lookWide, useBoard } from '../../scene/store'
import styles from './BayButton.module.css'
import { Icon } from './Icon'

/** Always in view: the whole bay with its dreams, and back to the board as it is played from there or from whatever they have gone to look at. */
export function BayButton() {
  const out = useBoard((board) => board.wide || board.looking)
  const away = useAway(({ place }) => place !== null)
  if (away) return null
  return (
    <button
      type="button"
      className={styles.button}
      onClick={() => {
        audio.play('ui-click')
        if (out) lookBack()
        lookWide(!out)
      }}
    >
      <Icon name={out ? 'near' : 'wide'} size={20} weight={7} />
      {out ? 'Back to the board' : 'See the whole bay'}
    </button>
  )
}
