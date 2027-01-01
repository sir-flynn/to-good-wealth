import { money } from '../../net/money'
import type { GameState } from '../../net/protocol'
import { HardshipNote } from '../card/HardshipNote'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { borrowLimit } from '../logic/loans'
import styles from './ChooseStage.module.css'
import { Stage } from './Stage'
import type { ActionSender } from './useAction'

/** What the deposits in each pack run from and to. A test holds them to the cards. */
export const DEPOSITS = { small: [1200, 6000], big: [16_000, 90_000] } as const

const range = (size: keyof typeof DEPOSITS) => `${money(DEPOSITS[size][0])} to ${money(DEPOSITS[size][1])}`

const DEALS = [
  { size: 'small', name: 'Small deal', detail: `${range('small')} up front. Pays more for every pound.` },
  { size: 'big', name: 'Big deal', detail: `${range('big')} up front. Pays more in all.` },
] as const

interface Props extends ActionSender { state: GameState; myId: string }

export function ChooseStage({ state, myId, act, busy }: Props) {
  const me = state.players.find(({ id }) => id === myId)
  const bank = me && !state.closing ? borrowLimit(me) : 0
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
      {me && <p className={text.note}>You have {money(me.cash)}{bank > 0 && `, and the bank would lend you ${money(bank)}`}.</p>}
      <p className={text.body}>
        <span className={styles.compare}>Small: {range('small')} up front, and pays more for every pound. Big: {range('big')}, and pays more in all. </span>
        Pick what to look at. You can still turn it down.
      </p>
    </Stage>
  )
}
