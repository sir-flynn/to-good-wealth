import { audio } from '../../audio'
import { useAway } from '../../scene/world/away'
import { lookBack, lookWide, useBoard } from '../../scene/store'
import { useOnTable } from '../table/onTable'
import styles from './BayButton.module.css'
import { Icon } from './Icon'

/** Back to the board as it is played, from the whole bay or from whatever they have gone to look at, or else the whole bay. */
export function lookRound(out: boolean) {
  if (out) lookBack()
  lookWide(!out)
}

/** Always in view: the whole bay with its dreams, and back to the board as it is played from there or from whatever they have gone to look at. On the table it is a square with no words on it until it leads back. */
export function BayButton() {
  const out = useBoard((board) => board.wide || board.looking)
  const away = useAway(({ place }) => place !== null)
  const onTable = useOnTable()
  if (away) return null
  const words = out ? 'Back to the board' : 'See the whole bay'
  const bare = onTable && !out
  return (
    <button
      type="button"
      className={`${styles.button} ${bare ? styles.bare : ''}`}
      aria-label={bare ? words : undefined}
      title={bare ? words : undefined}
      onClick={() => {
        audio.play('ui-click')
        lookRound(out)
      }}
    >
      <Icon name={out ? 'near' : 'wide'} size={20} weight={7} />
      {!bare && words}
    </button>
  )
}
