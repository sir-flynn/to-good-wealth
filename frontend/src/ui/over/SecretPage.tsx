import type { GameState, Result } from '../../net/protocol'
import text from '../common/text.module.css'
import { signed } from '../logic/fame'
import type { Standing } from '../logic/finale'
import { listOf, plural } from '../logic/words'
import { Swatch } from '../players/Swatch'
import styles from './SecretPage.module.css'

interface Props { end: Result['loose'][number]; after: Standing[]; state: GameState; myId: string }

/** Something that was kept quiet until the last day: what it was, what it cost, and where that leaves everybody. */
export function SecretPage({ end, after, state, myId }: Props) {
  const who = after.find(({ playerId }) => playerId === end.playerId)?.name ?? 'Somebody'
  const mine = end.playerId === myId
  const cost = end.points ?? 0
  const [leader] = after
  const level = after.filter(({ total }) => total === leader?.total)
  return (
    <>
      <h1>{mine ? 'You kept something quiet' : `${who} kept something quiet`}</h1>
      <p className={text.body}>{mine ? end.text : `${who} was told: “${end.text}”`}</p>
      <p><strong>Reputation {signed(end.change ?? 0)}. {cost < 0 ? `That costs ${plural(-cost, 'point')}.` : 'It costs no points.'}</strong></p>
      {end.order && leader && <p className={text.note}>That changes the order. {level.length > 1 ? `${listOf(level.map(({ playerId, name }) => (playerId === myId ? 'you' : name)))} are level at the front.`.replace(/^you/, 'You') : `${leader.playerId === myId ? 'You are' : `${leader.name} is`} in front.`}</p>}
      <ol className={styles.order}>
        {after.map(({ playerId, name, total }, i) => (
          <li key={playerId} className={playerId === end.playerId ? styles.told : undefined}>
            <span>{i + 1}</span><Swatch colour={state.players.find(({ id }) => id === playerId)?.colour ?? 'var(--mauve)'} /><span>{name}{playerId === myId && ' (you)'}</span><span className={text.figure}>{total}</span>
          </li>
        ))}
      </ol>
    </>
  )
}
