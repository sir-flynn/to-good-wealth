import { DreamNews } from '../../closing/DreamNews'
import { FromNowOn } from '../../dream/FromNowOn'
import type { StageProps } from './props'

export const DreamMoment = ({ state, me, buyer, busy, onCarryOn }: StageProps) => buyer && (
  <>
    {buyer === me && <FromNowOn state={state} me={me} />}
    <DreamNews state={state} me={me} buyer={buyer} busy={busy} onCarryOn={onCarryOn} />
  </>
)
