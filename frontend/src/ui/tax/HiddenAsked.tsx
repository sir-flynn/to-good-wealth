import { money } from '../../net/money'
import type { Hidden } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { Decision } from '../turn/Decision'
import styles from '../turn/Decisions.module.css'
import type { ActionSender } from '../turn/useAction'
import { HiddenFacts } from './HiddenFacts'

/** A private letter: the Ministry has asked about something its reader never mentioned. */
export function HiddenAsked(props: ActionSender) {
  const hidden = useGame((game) => game.mine?.hidden)
  return hidden?.asking ? <AskedAbout hidden={hidden} {...props} /> : null
}

export const AskedAbout = ({ hidden, act, busy }: ActionSender & { hidden: Hidden }) => (
  <ul className={styles.list} aria-label="A letter that only you can see">
    <Decision title="The Ministry has a question" detail={`It would like to know about ${money(hidden.tax)} of tax. Only you can see this.`} sheet="A question from the Ministry">
      <HiddenFacts hidden={hidden} />
      <ButtonRow>
        <Button primary cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'tellMinistry' })}>Tell the Ministry, for {money(hidden.total)}</Button>
      </ButtonRow>
    </Decision>
  </ul>
)
