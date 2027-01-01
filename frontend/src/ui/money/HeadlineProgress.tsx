import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import { Explain } from '../common/Explain'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { stampWords } from '../logic/dreamRoute'
import { cashProgress, dreamOf, grindProgress, hasEscaped, stampProgress, towardsDream } from '../logic/progress'
import { scoreOf } from '../logic/standings'
import { plural } from '../logic/words'
import { DreamButton } from './DreamButton'
import { DreamWay } from './DreamWay'
import styles from './Headlines.module.css'

interface Props { state: GameState; me: Player; onShowDream: () => void }

/** How close a player is to leaving The Grind, to their dream, or to being well thought of. */
export function HeadlineProgress(props: Props) {
  const { me } = props
  return <div className={styles.progress}>{me.ring === 'inner' ? <ToFreedom {...props} /> : hasDream(me) && me.fame ? <Known {...props} fame={me.fame} /> : <ToDream {...props} />}</div>
}

function ToFreedom({ state, me, onShowDream }: Props) {
  const { passive, expenses } = me.finances
  const dream = dreamOf(state, me)
  const covered = grindProgress(me)
  return (
    <>
      <h3 className={styles.title}>To leave The Grind<Explain about="leaving The Grind">You are out once your passive income is more than your expenses. The bar shows how much of them it covers.</Explain></h3>
      <p className={hasEscaped(me) ? text.note : undefined}>{hasEscaped(me) ? 'You leave at the start of your next turn.' : 'Passive income has to be more than your expenses.'}</p>
      <span className={styles.covered} role="img" aria-label={`Expenses covered by passive income: ${Math.floor(covered * 100)}%`}><span style={{ width: `${covered * 100}%` }} /></span>
      <p className={styles.ends}><span><b>{money(passive)}</b> passive</span> {!hasEscaped(me) && <span>{money(expenses - passive + 1)} to go</span>} <span><b>{money(expenses)}</b> expenses</span></p>
      {dream && <DreamButton dream={dream} onShow={onShowDream} />}
    </>
  )
}

function ToDream({ state, me, onShowDream }: Props) {
  const dream = dreamOf(state, me)
  if (!dream) return null
  const cash = cashProgress(me, dream)
  const stamps = stampProgress(me, dream)
  return (
    <>
      <DreamButton dream={dream} onShow={onShowDream} />
      <div className={styles.bars}>
        <div>
          <ProgressBar value={cash} label="Dream price in cash" />
          <p className={styles.togo}>{shortMoney(towardsDream(me))} of {shortMoney(priceNow(dream))}</p>
        </div>
        <div>
          <ProgressBar value={stamps} label="Passport stamps needed" />
          <p className={styles.togo}>{stampWords(state, me)}</p>
        </div>
      </div>
      <DreamWay state={state} me={me} />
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
