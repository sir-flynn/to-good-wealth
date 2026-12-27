import type { ReactNode } from 'react'
import { money } from '../../net/money'
import type { CrazeCard, GameState, Player } from '../../net/protocol'
import { BorrowButton } from '../afford/BorrowButton'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { Explain } from '../common/Explain'
import { askingCost } from '../logic/credit'
import { borrowLimit, shortfall } from '../logic/loans'
import type { ActionSender } from '../turn/useAction'
import styles from './CrazeAnswers.module.css'

interface Props extends ActionSender { face: CrazeCard; state: GameState; me: Player }

const LONG = 80 // letters, past which a line of detail needs more than its share of the width

function refusal(me: Player): string {
  if (me.ring === 'outer') return 'There are no loans in The Good Life.'
  const limit = borrowLimit(me)
  return limit > 0 ? `The bank lends ${money(limit)} at most.` : 'The bank cannot lend you more.'
}

/** Every answer looks alike, with what it pays or costs beneath it. One the player cannot afford keeps its place and says how much is missing. */
export function CrazeAnswers({ face, state, me, act, busy }: Props) {
  const gap = shortfall(Math.max(0, ...face.answers.map(({ cash }) => -cash)), me, state)
  let note: ReactNode = null
  if (gap && !gap.canBorrow) note = refusal(me)
  else if (gap && (me.credit?.cooling ?? 0) > 0) note = <>Asking so soon hurts your credit.<Explain about="the harm in asking again">{askingCost(me)}</Explain></>
  return (
    <ButtonRow note={note}>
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
      {gap?.canBorrow && <BorrowButton amount={gap.borrow} me={me} act={act} busy={busy} />}
    </ButtonRow>
  )
}
