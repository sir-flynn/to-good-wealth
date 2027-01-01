import { RollStage } from '../../turn/RollStage'
import type { StageProps } from './props'

export const RollMoment = ({ state, me, act, busy, moment }: StageProps) => <RollStage key={moment} me={me} state={state} act={act} busy={busy} />
