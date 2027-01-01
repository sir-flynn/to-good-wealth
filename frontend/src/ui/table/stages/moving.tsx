import { MovingStage } from '../../turn/MovingStage'
import type { StageProps } from './props'

export const MovingMoment = ({ state, me }: StageProps) => state.lastRoll && <MovingStage key={state.lastRoll.seq} state={state} roll={state.lastRoll} myId={me.id} />
