import { useId } from 'react'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { stayLine } from '../logic/abroad'
import { monthNews, stayHindsight, stayToDate } from '../logic/residency'
import { useAction } from '../turn/useAction'
import styles from './Passport.module.css'

/** The hotel they live in, what it comes to and the way out of it, or how the last one went. */
export function WhereYouLive({ state, me }: { state: GameState; me: Player }) {
  const { act, busy } = useAction()
  const when = useId()
  const { residency: stay, pastStay: past } = me
  const abroad = me.taxes?.abroad
  const now = state.turnId === me.id && state.phase === 'roll'
  return (
    <section className={styles.home}>
      <h2>Where you live</h2>
      {stay ? (
        <>
          <div className={styles.hotel}>
            <p><b>{stay.place.name}</b><br />{money(stay.cost)} a month</p>
            <Button cue="ui-cancel" disabled={now && busy} aria-disabled={!now || undefined} aria-describedby={when} onClick={() => act({ type: 'checkout' })}>Check out</Button>
          </div>
          <p id={when} className={styles.quiet}>{now ? 'Check out now, and there is nothing more to pay.' : 'You can check out on your own turn, before you roll.'}</p>
          <p>{monthNews(stay)}</p>
          {stay.months.length > 0 && <p className={styles.quiet}>{stayToDate(stay)}</p>}
          {abroad?.suite && <p>Each payday here uses {abroad.suite} of your days in Britain. {stayLine(abroad, abroad.suite)}</p>}
        </>
      ) : (
        <>
          <p>No hotel now.</p>
          {past && <p className={styles.quiet}>{stayHindsight(past)}{past.lesson ? ` ${past.lesson}` : ''}</p>}
        </>
      )}
    </section>
  )
}
