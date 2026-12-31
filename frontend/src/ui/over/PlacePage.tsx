import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { figureStory } from '../logic/fame'
import type { Finisher } from '../logic/finale'
import { empireStory } from '../logic/landmarkNews'
import { ordinal } from '../logic/moments'
import { capital } from '../logic/relying'
import { decidedBy, headline } from '../logic/verdict'
import { plural } from '../logic/words'
import { Swatch } from '../players/Swatch'
import styles from './PlacePage.module.css'
import { Podium } from './Podium'
import { Story } from './Story'
import screen from './WinScreen.module.css'

interface Props { finisher: Finisher; known: string[]; state: GameState; myId: string }

const PAPERS = 26 // pieces of it, spread evenly but not in step

/** One place, from the last to the first, with whoever has it and the story of their game. */
export function PlacePage({ finisher, known, state, myId }: Props) {
  const { placing: { place, playerId }, score } = finisher
  const player = state.players.find(({ id }) => id === playerId)
  const mine = playerId === myId
  const shared = state.result?.places?.some((other) => other.place === place && other.playerId !== playerId)
  const first = place === 1
  const settled = known.includes(state.result?.places?.[0]?.playerId ?? '') // whoever shares the first place may not be known yet
  const decided = settled && decidedBy(state)
  return (
    <div className={screen.split}>
      <Podium state={state} myId={myId} known={known} rising={playerId} />
      <div className={screen.told}>
        <p className={text.note}>{capital(ordinal(place))}{shared ? ', and not alone' : ''}, with {plural(score.total, 'point')}</p>
        <h1 className={styles.name}>{player && <Swatch colour={player.colour} />}<span>{settled ? headline(state, myId) : mine ? 'You' : score.name}</span>{player?.bot && <small className={`${text.quiet} ${text.whole}`}>bot</small>}</h1>
        {decided && <p className={text.body}>{decided}</p>}
        <Story finisher={finisher} mine={mine} empire={empireStory(state, score, mine)} figure={figureStory(score, state.players, myId)} colour={player?.colour} told={Boolean(decided)} />
      </div>
      {first && (
        <div className={styles.confetti} aria-hidden="true">
          {Array.from({ length: PAPERS }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${900 + ((i * 173) % 1400)}ms`, background: i % 3 === 0 ? 'var(--lamplight)' : i % 3 === 1 ? 'var(--plaster)' : player?.colour }} />
          ))}
        </div>
      )}
    </div>
  )
}
