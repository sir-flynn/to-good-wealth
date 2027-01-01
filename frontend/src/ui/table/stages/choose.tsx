import { ChooseStage } from '../../turn/ChooseStage'
import type { StageProps } from './props'

export const ChooseMoment = ({ state, me, act, busy }: StageProps) => <ChooseStage state={state} myId={me.id} act={act} busy={busy} />
