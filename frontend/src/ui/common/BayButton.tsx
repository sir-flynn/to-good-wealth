import { audio } from '../../audio'
import { useAway } from '../../scene/world/away'
import { lookBack, lookWide, useBoard } from '../../scene/store'
import styles from './BayButton.module.css'
import { Icon } from './Icon'

/** Back to the board as it is played, from the whole bay or from whatever they have gone to look at, or else the whole bay. */
export function lookRound(out: boolean) {
  if (out) lookBack()
  lookWide(!out)
}

/** In view wherever there is a picture to look round in: the whole bay with its dreams, and back to the board as it is played from there or from whatever they have gone to look at. It is a square with no words on it until it leads back. */
export function BayButton() {
  const out = useBoard((board) => board.wide || board.looking)
  const blind = useBoard((board) => board.picture === 'failed')
  const away = useAway(({ place }) => place !== null)
  if (away || blind) return null
  const words = out ? 'Back to the board' : 'See the whole bay'
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={out ? undefined : words}
      title={out ? undefined : words}
      onClick={() => {
        audio.play('ui-click')
        lookRound(out)
      }}
    >
      <Icon name={out ? 'near' : 'wide'} size={20} weight={7} />
      {out && words}
    </button>
  )
}
