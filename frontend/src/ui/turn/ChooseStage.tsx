import type { GameState } from '../../net/protocol'
import { HardshipNote } from '../card/HardshipNote'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import styles from './ChooseStage.module.css'
import { Stage } from './Stage'
import type { ActionSender } from './useAction'

const DEALS = [
  { size: 'small', name: 'Small deal', detail: 'Costs less and pays a little. Best while cash is tight.' },
  { size: 'big', name: 'Big deal', detail: 'Needs more cash up front and pays more each month.' },
] as const

interface Props extends ActionSender { state: GameState; myId: string }

export function ChooseStage({ state, myId, act, busy }: Props) {
  return (
    <Stage
      title="An opportunity"
      icon="kind:property"
      actions={<ButtonRow>{DEALS.map(({ size, name, detail }) => (
        <Button key={size} className={styles.deal} disabled={busy} onClick={() => act({ type: 'choose', size })}>
          <span className={styles.name}>{name}</span>
          <span className={styles.detail}>{detail}</span>
        </Button>
      ))}</ButtonRow>}
    >
      <HardshipNote state={state} myId={myId} />
      <p className={text.body}>
        <span className={styles.compare}>Small costs less, big pays more each month. </span>
        Pick what to look at. You can still turn it down.
      </p>
    </Stage>
  )
}
