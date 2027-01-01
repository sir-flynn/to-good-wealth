import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { figureStory } from '../logic/fame'
import type { Finisher } from '../logic/finale'
import { empireStory } from '../logic/landmarkNews'
import { ordinal } from '../logic/moments'
import { capital } from '../logic/relying'
import { decidedBy, headline } from '../logic/verdict'
import { plural } from '../logic/words'
import styles from './PlacePage.module.css'
import { Story } from './Story'
import { Tag } from './Tag'

interface Props { finisher: Finisher; known: string[]; state: GameState; myId: string }

/** One place, from the last to the first, with whoever has it and the story of their game. Their step comes up beside it. */
export function PlacePage({ finisher, known, state, myId }: Props) {
  const { placing: { place, playerId }, score } = finisher
  const player = state.players.find(({ id }) => id === playerId)
  const mine = playerId === myId
  const shared = state.result?.places?.some((other) => other.place === place && other.playerId !== playerId)
  const settled = known.includes(state.result?.places?.[0]?.playerId ?? '') // whoever shares the first place may not be known yet
  const decided = settled && decidedBy(state)
  return (
    <>
      <p className={text.note}>{capital(ordinal(place))}{shared ? ', and not alone' : ''}, with {plural(score.total, 'point')}</p>
      <h1 className={styles.name}>{player && <Tag colour={player.colour} />}<span>{settled ? headline(state, myId) : mine ? 'You' : score.name}</span>{player?.bot && <small className={`${text.quiet} ${text.whole}`}>bot</small>}</h1>
      {decided && <p>{decided}</p>}
      <Story finisher={finisher} mine={mine} most={Math.max(1, ...(state.result?.scores ?? []).map(({ total }) => total))} empire={empireStory(state, score, mine)} figure={figureStory(score, state.players, myId)} colour={player?.colour} told={Boolean(decided)} />
    </>
  )
}
