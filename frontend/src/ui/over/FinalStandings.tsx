import type { GameState } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { figureStory } from '../logic/fame'
import { finishersOf } from '../logic/finale'
import { empireStory } from '../logic/landmarkNews'
import styles from './FinalStandings.module.css'
import { keepInView } from './keepInView'
import { Story } from './Story'
import { Tag } from './Tag'

interface Props { state: GameState; myId: string; /** This player's own row is open from the start, where there is room for it. */ mineOpen?: boolean }

/** Everybody who finished, best first, on paper wherever it lies. Each opens to the story of their game. */
export function FinalStandings({ state, myId, mineOpen }: Props) {
  const finishers = finishersOf(state)
  const most = Math.max(1, ...finishers.map(({ score }) => score.total))
  return (
    <ol className={styles.standings} data-on="paper" aria-label="Final standings">
      {finishers.map((finisher) => {
        const { placing: { place, playerId }, score } = finisher
        const { colour, bot = false } = state.players.find(({ id }) => id === playerId) ?? {} // nothing for somebody who has left since
        const mine = playerId === myId
        return (
          <li key={playerId}>
            <details className={styles.finisher} open={mine && mineOpen}>
              <summary onClick={keepInView}>
                <span className={styles.place}>{place}</span>
                <Tag colour={colour} />
                <strong>{score.name}{mine && ' (you)'}{bot && <> <span className={text.whole}>(bot)</span></>}</strong>
                <span className={text.figure}>{score.total}</span>
                <Icon name="down" size={16} weight={10} />
              </summary>
              <div><Story finisher={finisher} short mine={mine} most={most} figure={figureStory(score, state.players, myId)} colour={colour} empire={empireStory(state, score, mine)} /></div>
            </details>
          </li>
        )
      })}
    </ol>
  )
}
