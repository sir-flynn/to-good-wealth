import { ClockNews } from '../../closing/ClockNews'
import type { StageProps } from './props'

export const ClockMoment = ({ state, me, onCarryOn }: StageProps) => <ClockNews state={state} me={me} onCarryOn={onCarryOn} />
