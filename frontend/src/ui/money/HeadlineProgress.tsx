import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { Explain } from '../common/Explain'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { cashProgress, dreamGap, dreamOf, grindProgress, hasEscaped, stampProgress } from '../logic/progress'
import { scoreOf } from '../logic/standings'
import { listOf, plural } from '../logic/words'
import { DreamButton } from './DreamButton'
import styles from './Headlines.module.css'

interface Props { state: GameState; me: Player; onShowDream: () => void }

/** How close a player is to leaving The Grind, to their dream, or to being well thought of. */
export function HeadlineProgress(props: Props) {
  const { me } = props
  return <div className={styles.progress}>{me.ring === 'inner' ? <ToFreedom me={me} /> : me.fame ? <Known {...props} fame={me.fame} /> : <ToDream {...props} />}</div>
}

function ToFreedom({ me }: { me: Player }) {
  const { passive, expenses } = me.finances
  return (
    <>
      <p>Leaving The Grind<Explain about="leaving The Grind">You are out once your passive income is more than your expenses. The bar shows how much of them it covers.</Explain></p>
      <ProgressBar value={grindProgress(me)} label="Expenses covered by passive income" />
      <p className={hasEscaped(me) ? text.note : styles.togo}>
        {hasEscaped(me) ? 'You leave on your next turn.' : `${money(expenses - passive + 1)} a month to go`}
      </p>
    </>
  )
}

function ToDream({ state, me, onShowDream }: Props) {
  const dream = dreamOf(state, me)
  if (!dream) return null
  const gap = dreamGap(me, dream)
  const needs = [gap.cash > 0 ? shortMoney(gap.cash) : '', gap.stamps > 0 ? plural(gap.stamps, 'stamp') : ''].filter(Boolean)
  return (
    <>
      <DreamButton dream={dream} onShow={onShowDream} />
      <div className={styles.bars}>
        <ProgressBar value={cashProgress(me, dream)} label="Dream price in cash" />
        <ProgressBar value={stampProgress(me, dream)} label="Passport stamps needed" />
      </div>
      <p className={needs.length ? styles.togo : text.note}>{needs.length ? `${listOf(needs)} to go` : 'Yours when you reach it'}</p>
    </>
  )
}

function Known({ state, me, fame, onShowDream }: Props & { fame: NonNullable<Player['fame']> }) {
  const dream = dreamOf(state, me)
  const score = scoreOf(state, me.id)
  return (
    <>
      {dream && <DreamButton dream={dream} onShow={onShowDream} />}
      <ProgressBar value={fame.reputation / 100} label="Reputation" />
      <p className={styles.togo}>Reputation {fame.reputation} of 100{score && `, ${plural(score.total, 'point')} so far`}</p>
    </>
  )
}
