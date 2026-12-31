import type { GameState } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { figureStory } from '../logic/fame'
import { finishersOf } from '../logic/finale'
import { empireStory } from '../logic/landmarkNews'
import { Swatch } from '../players/Swatch'
import styles from './FinalStandings.module.css'
import { Story } from './Story'

/** Everybody who finished, best first. Each opens to the story of their game. */
export function FinalStandings({ state, myId }: { state: GameState; myId: string }) {
  return (
    <ol className={styles.standings} aria-label="Final standings">
      {finishersOf(state).map((finisher) => {
        const { placing: { place, playerId }, score } = finisher
        const { colour, bot = false } = state.players.find(({ id }) => id === playerId) ?? {} // nothing for somebody who has left since
        return (
          <li key={playerId}>
            <details className={styles.finisher}>
              <summary>
                <span className={styles.place}>{place}</span>
                <Swatch colour={colour ?? 'var(--mauve)'} />
                <strong>{score.name}{playerId === myId && ' (you)'}{bot && <> <span className={text.whole}>(bot)</span></>}</strong>
                <span className={text.figure}>{score.total}</span>
                <Icon name="down" size={16} weight={10} />
              </summary>
              <div><Story finisher={finisher} mine={playerId === myId} figure={figureStory(score, state.players, myId)} colour={colour} empire={empireStory(state, score, playerId === myId)} /></div>
            </details>
          </li>
        )
      })}
    </ol>
  )
}
