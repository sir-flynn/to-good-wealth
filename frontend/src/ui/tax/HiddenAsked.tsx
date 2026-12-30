import { money } from '../../net/money'
import type { Hidden } from '../../net/protocol'
import { useGame, useMe } from '../../net/store'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { EnvelopeMark } from '../letter/EnvelopeMark'
import { Letter } from '../letter/Letter'
import { hiddenFacts } from '../logic/hidden'
import { Decision } from '../turn/Decision'
import styles from '../turn/Decisions.module.css'
import type { ActionSender } from '../turn/useAction'
import { HiddenWords } from './HiddenFacts'

/** A private letter: the Ministry has asked about something its reader never mentioned. */
export function HiddenAsked(props: ActionSender) {
  const hidden = useGame((game) => game.mine?.hidden)
  const me = useMe()
  return hidden?.asking ? <AskedAbout hidden={hidden} to={me?.name} {...props} /> : null
}

/** The words are those of `asked` in advice.json, where the same letter is kept. */
export function AskedAbout({ hidden, to = 'You', act, busy }: ActionSender & { hidden: Hidden; to?: string }) {
  const title = 'The Ministry has a question'
  const body = `It would like to know about ${money(hidden.tax)} of tax. Only you can see this.`
  return (
    <ul className={styles.list} aria-label="A letter that only you can see">
      <Decision title={title} detail={body} mark={<EnvelopeMark />} sheet="A question from the Ministry">
        <Letter to={to} title={title} body={body} sums={hiddenFacts(hidden)} />
        <HiddenWords hidden={hidden} />
        <ButtonRow>
          <Button primary cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'tellMinistry' })}>Tell the Ministry, for {money(hidden.total)}</Button>
        </ButtonRow>
      </Decision>
    </ul>
  )
}
