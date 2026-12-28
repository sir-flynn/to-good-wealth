import { money } from '../../net/money'
import type { CrazeCard, GameState, Player } from '../../net/protocol'
import { BorrowRest } from '../afford/BorrowRest'
import { GapNote } from '../afford/GapNote'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { shortfall } from '../logic/borrowing'
import type { ActionSender } from '../turn/useAction'
import styles from './CrazeAnswers.module.css'

interface Props extends ActionSender { face: CrazeCard; state: GameState; me: Player }

const LONG = 80 // letters, past which a line of detail needs more than its share of the width

/** Every answer looks alike, with what it pays or costs beneath it. One the player cannot afford keeps its place and says how much is missing. */
export function CrazeAnswers({ face, state, me, act, busy }: Props) {
  const price = Math.max(0, ...face.answers.map(({ cash }) => -cash))
  const gap = shortfall(price, me, state)
  return (
    <ButtonRow note={gap && <GapNote gap={gap} me={me} price={price} />}>
      {face.answers.map(({ label, detail, cash }, option) => {
        const short = -cash - me.cash
        const lacking = cash < 0 && short > 0
        return (
          <Button
            key={label}
            className={`${styles.answer} ${detail.length > LONG ? styles.long : ''}`}
            disabled={!lacking && busy}
            aria-disabled={lacking || undefined}
            onClick={() => act({ type: 'answer', option })}
          >
            <span className={styles.label}>{label}<span className={styles.pause}>. </span></span>
            <span className={styles.detail}>{detail}{lacking && <strong>, {money(short)} short</strong>}</span>
          </Button>
        )
      })}
      {gap && <BorrowRest gap={gap} state={state} me={me} act={act} busy={busy} />}
    </ButtonRow>
  )
}
