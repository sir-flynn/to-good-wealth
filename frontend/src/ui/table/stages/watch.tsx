import { WatchStage } from '../../turn/WatchStage'
import type { StageProps } from './props'

/** Somebody else is about to roll, or to choose between two cards. */
export const WatchMoment = ({ state, me }: StageProps) => <WatchStage state={state} me={me} />
