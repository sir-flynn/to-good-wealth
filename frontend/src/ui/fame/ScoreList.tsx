import type { GameState } from '../../net/protocol'
import { FactList } from '../common/FactList'
import { scoreLine } from '../logic/fame'

/** Everybody's points, best first, with where they came from a press away. */
export const ScoreList = ({ state }: { state: GameState }) =>
  <FactList facts={(state.scores ?? []).map((score) => ({ label: score.name, value: `${score.total}`, explain: `${scoreLine(score, state)}.` }))} />
