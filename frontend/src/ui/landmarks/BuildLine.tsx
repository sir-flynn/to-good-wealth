import type { GameState, Player } from '../../net/protocol'
import { shortMoney } from '../../net/money'
import { Button } from '../common/Button'
import { isLastRound } from '../logic/closing'
import { canBuild, nextPart, offeredWords } from '../logic/landmarks'
import { useOpenPanel } from '../panels'
import { Mark } from '../table/Slip'
import { useSettled } from '../turn/settled'
import styles from '../turn/Decision.module.css'

export const seenKey = ({ code, turnNo }: Pick<GameState, 'code' | 'turnNo'>) => `${code}-${turnNo}`

/** Before a roll, that somebody has the money for a part of a landmark, until they have looked at them. On a last turn it is among all that cash can still do. */
export function BuildLine({ state, me }: { state: GameState; me: Player }) {
  const open = useOpenPanel()
  const seen = useSettled((settled) => settled.landmarks)
  const part = nextPart(state, me)
  if (!part || !canBuild(state, me) || isLastRound(state) || seen === seenKey(state)) return null
  return (
    <Button className={styles.decision} aria-haspopup="dialog" onClick={() => open('landmarks')}>
      <span className={styles.mark}><Mark /></span>
      <span className={styles.told}><span className={styles.title}>Build a part of a landmark, {shortMoney(part.cost)}</span>
      <span className={styles.detail}>{state.race?.worth.part ?? 0} points for good. On offer: {offeredWords(state)}.</span></span>
    </Button>
  )
}
