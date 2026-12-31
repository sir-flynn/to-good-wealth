import { hasDream } from '../../net/hasDream'
import type { GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { CarNote } from '../affairs/CarNote'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { FameProgress } from '../fame/FameProgress'
import { stampCount } from '../logic/dreamRoute'
import { LettersButton } from '../letter/LettersButton'
import { HobbyNote } from '../hobby/HobbyNote'
import { NewReport } from '../investor/NewReport'
import { useUnread } from '../investor/useUnread'
import type { OpenPanel } from '../panels'
import { RowMoney } from '../rows/RowMoney'
import { HiddenLine } from '../tax/HiddenLine'
import { TaxToCome } from '../tax/TaxToCome'
import { Turnover } from '../vat/Turnover'
import { CashNote } from './CashNote'
import { GoodLifeProgress } from './GoodLifeProgress'
import { GrindProgress } from './GrindProgress'
import styles from './MoneyPanel.module.css'
import { Runway } from './Runway'

interface Props { state: GameState; me: Player; open: OpenPanel }

export function MoneyPanel({ state, me, open }: Props) {
  const unread = useUnread(state)
  return (
    <section className={styles.panel} aria-label="Your money">
      <p className={styles.cash}>
        <span>Cash</span>
        <span className={text.figure}>{money(me.cash)}</span>
        <CashNote me={me} />
      </p>
      <CarNote state={state} me={me} />
      <HobbyNote me={me} />
      <TaxToCome state={state} me={me} />
      <Turnover me={me} />
      <HiddenLine />
      <RowMoney state={state} me={me} />
      <Runway state={state} me={me} />
      {me.ring === 'inner' ? <GrindProgress state={state} me={me} /> : hasDream(me) && me.fame ? <FameProgress state={state} me={me} fame={me.fame} /> : <GoodLifeProgress state={state} me={me} />}
      <div className={styles.buttons}>
        <Button onClick={() => open('statement')}>{me.ring === 'inner' ? 'Money and loans' : 'Money'}</Button>
        <Button cue="passport-page" onClick={() => open('passport')}>Passport ({stampCount(state, me)})</Button>
        <Button onClick={() => open('investor')}>Stock market{unread && <NewReport />}</Button>
        {me.fame && <Button onClick={() => open('reputation')}>Reputation</Button>}
        <LettersButton />
      </div>
    </section>
  )
}
