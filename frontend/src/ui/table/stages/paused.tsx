import { Paused } from '../../pause/Paused'
import type { StageProps } from './props'

export const PausedMoment = ({ state, me }: StageProps) => state.pause && <Paused state={state} pause={state.pause} myId={me.id} />
