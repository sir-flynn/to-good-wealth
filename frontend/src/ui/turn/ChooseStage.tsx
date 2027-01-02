import { money } from '../../net/money'
import type { GameState } from '../../net/protocol'
import { HardshipNote } from '../card/HardshipNote'
import { Button } from '../common/Button'
import { Logo } from '../Logo'
import { borrowLimit } from '../logic/loans'
import { PaperCard } from '../table/PaperCard'
import styles from './ChooseStage.module.css'
import type { ActionSender } from './useAction'

/** What the deposits in each pack run from and to. A test holds them to the cards. */
export const DEPOSITS = { small: [1200, 6000], big: [16_500, 92_500] } as const

const range = (size: keyof typeof DEPOSITS) => `${money(DEPOSITS[size][0])} to ${money(DEPOSITS[size][1])}`

const DEALS = [
  { size: 'small', name: 'Small deal', detail: `${range('small')} up front. Pays more for every pound.` },
  { size: 'big', name: 'Big deal', detail: `${range('big')} up front. Pays more in all.` },
] as const

interface Props extends ActionSender { state: GameState; myId: string }

/** Two cards face down, with the house on the back of each. */
export function ChooseStage({ state, myId, act, busy }: Props) {
  const me = state.players.find(({ id }) => id === myId)
  const bank = me && !state.closing ? borrowLimit(me) : 0
  return (
    <PaperCard
      form="report" title="An opportunity"
      words={<>
        <HardshipNote state={state} myId={myId} />
        {me && <p>You have {money(me.cash)}{bank > 0 && `, and the bank would lend you ${money(bank)}`}.</p>}
        <p>Pick what to look at. You can still turn it down.</p>
      </>}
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
}
