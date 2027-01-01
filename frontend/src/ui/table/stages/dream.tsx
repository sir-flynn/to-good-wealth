import { DreamNews } from '../../closing/DreamNews'
import type { StageProps } from './props'

export const DreamMoment = ({ state, me, buyer, busy, onCarryOn }: StageProps) => buyer && <DreamNews state={state} me={me} buyer={buyer} busy={busy} onCarryOn={onCarryOn} />
