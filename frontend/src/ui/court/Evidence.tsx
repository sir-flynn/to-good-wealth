import { useGame } from '../../net/store'
import type { GameState, Player } from '../../net/protocol'
import { witness } from '../logic/court'
import styles from './Court.module.css'

interface Props { state: GameState; me: Player; /** Of the grounds or the case. */ id: string; seen: string; otherId: string; other: string }

/** The facts that this player knows, and that there is one they do not. Which side each helps is for them to read. */
export function Evidence({ state, me, id, seen, otherId, other }: Props) {
  const kept = useGame((game) => game.mine?.evidence?.[id])
  const speaks = witness(state, me, otherId)
  return (
    <div>
      <h3 className={styles.heading}>What the court will hear</h3>
      <dl className={styles.facts}>
        <div><dt>Everybody knows</dt><dd>{seen}</dd></div>
        {kept && <div><dt>Only you know</dt><dd>{kept}</dd></div>}
        <div><dt>Only {other} knows</dt><dd className={styles.unknown}>Something you will not see until the hearing.</dd></div>
        {speaks && <div><dt>Names count</dt><dd>{speaks}</dd></div>}
      </dl>
      <p className={styles.how}>Each fact helps one side. The more that help you, the better your chance, but it is never certain.</p>
    </div>
  )
}
