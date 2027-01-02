import { OpeningStage } from '../../opening/OpeningStage'
import type { StageProps } from './props'

export const OpeningMoment = ({ state, me, onCarryOn }: StageProps) => <OpeningStage state={state} me={me} onCarryOn={onCarryOn} />
