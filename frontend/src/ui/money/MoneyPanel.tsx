import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import type { OpenPanel } from '../panels'
import { GoodLifeProgress } from './GoodLifeProgress'
import { GrindProgress } from './GrindProgress'
import styles from './MoneyPanel.module.css'

interface Props { state: GameState; me: Player; open: OpenPanel }

export function MoneyPanel({ state, me, open }: Props) {
  return (
    <section className={styles.panel} aria-label="Your money">
      <p className={styles.cash}>
        <span>Cash</span>
        <span className={text.figure}>{money(me.cash)}</span>
      </p>
      {me.ring === 'inner' ? <GrindProgress me={me} /> : <GoodLifeProgress state={state} me={me} />}
      <div className={styles.buttons}>
        <Button onClick={() => open('statement')}>Money and loans</Button>
        <Button cue="passport-page" onClick={() => open('passport')}>Passport ({me.stamps.length})</Button>
        {me.ring === 'inner' && <Button onClick={() => open('investor')}>Investor reports</Button>}
      </div>
    </section>
  )
}
