import type { GameState } from '../../net/protocol'
import { HardshipNote } from '../card/HardshipNote'
import { Button } from '../common/Button'
import { Logo } from '../Logo'
import { PaperCard } from '../table/PaperCard'
import styles from './ChooseStage.module.css'
import type { ActionSender } from './useAction'

const DEALS = [
  { size: 'small', name: 'Small deal', detail: 'Costs less and pays a little. Best while cash is tight.' },
  { size: 'big', name: 'Big deal', detail: 'Needs more cash up front and pays more each month.' },
] as const

interface Props extends ActionSender { state: GameState; myId: string }

/** Two cards face down, with the house on the back of each. */
export const ChooseStage = ({ state, myId, act, busy }: Props) => (
  <PaperCard
    form="report" title="An opportunity"
    words={<><HardshipNote state={state} myId={myId} /><p>Pick what to look at. You can still turn it down.</p></>}
    answers={
      <div className={styles.deals}>
        {DEALS.map(({ size, name, detail }) => (
          <Button key={size} className={styles.deal} data-on="dusk" disabled={busy} onClick={() => act({ type: 'choose', size })}>
            <Logo variant="mark" className={styles.back} />
            <span className={styles.name}>{name}</span><span className={styles.detail}>{detail}</span>
          </Button>
        ))}
      </div>
    }
  />
)
