import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { isLastQuestion } from '../logic/backing'
import { aloneAtLast, isLastRound, lastRoundWords, lastTurn, standingNow } from '../logic/closing'
import { nextPoints } from '../logic/race'
import { scoreOf } from '../logic/standings'
import { headline } from '../logic/verdict'
import { plural } from '../logic/words'
import type { OpenPanel } from '../panels'
import styles from './RaceLine.module.css'

interface Props { state: GameState; me: Player; open: OpenPanel; /** Everybody's points stand elsewhere on the screen, so there is room for this player's in words. */ mineOnly?: boolean }

/** What this player does about it: the nearest points there are, or how long there is once the last lap has been called. */
export function secondLine(state: GameState, me: Player): string {
  if (state.encore) return 'The result is safe. See the podium.'
  if (isLastQuestion(state)) return 'One last question for everybody, and then the count.'
  const [next] = nextPoints(state, me)
  if (state.closing) return [lastTurn(state, me)?.replace('Last round. ', '') ?? (aloneAtLast(state) ? `After this round ${lastRoundWords(state, me)}.` : 'One more turn each after this round.'), next && `Next ${next.points}: ${next.short}`].filter(Boolean).join(' ')
  return next ? `Next ${next.points}: ${next.short}` : 'You have every point there is.'
}

/** What stands in place of the flag's number once the last lap has been called. */
export const lastWords = (state: GameState): string | null => (state.closing ? (isLastRound(state) ? isLastQuestion(state) ? 'Last question' : 'Last turns' : 'Last lap') : null)

/** From the first turn to the last, always in view: everybody's points, the flag, and what this player's next points need. Tapping it shows where they all came from. */
export function RaceLine({ state, me, open, mineOnly }: Props) {
  const { race, encore, scores = [], players } = state
  const mine = scoreOf(state, me.id)
  if (!race || (!mine && !encore)) return null
  const inHand = mine?.inHand ?? 0
  const colourOf = (id: string) => players.find((player) => player.id === id)?.colour
  return (
    <button
      type="button"
      className={`${styles.line} ${isLastRound(state) ? styles.last : ''}`}
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        open('race')
      }}
    >
      <span className={styles.top}>
        {encore ? <strong>{headline({ ...state, scores: state.result?.scores, winnerId: state.result?.winnerIds[0] ?? '' }, me.id)}</strong> : mineOnly || !mine ? (
          <strong>{plural(mine?.total ?? 0, 'point')}, {standingNow(state, me.id)}{inHand > 0 && <span className={styles.hand}> +{inHand} in hand</span>}</strong>
        ) : (
          <>
            <span className={text.hidden}>You have {plural(mine.total, 'point')}, {standingNow(state, me.id)}. </span>
            <ul className={styles.scores} aria-label="Everybody's points">
              {scores.map(({ playerId, name, total }) => (
                <li key={playerId} className={playerId === me.id ? styles.mine : undefined}>
                  <i style={{ background: colourOf(playerId) }} aria-hidden="true" /><span className={text.hidden}>{name} </span>{total}{playerId === me.id && inHand > 0 && <span className={styles.hand}>+{inHand}<span className={scores.length > 4 ? text.hidden : undefined}> in hand</span></span>}
                </li>
              ))}
            </ul>
          </>
        )}
        {!encore && (
          <span className={styles.flag}>
            {lastWords(state) ?? <><Icon name="flag" size={17} weight={9} /><span className={text.hidden}>The flag is at </span>{race.flag}</>}
          </span>
        )}
      </span>
      <span className={styles.next}>{secondLine(state, me)}</span>
    </button>
  )
}
