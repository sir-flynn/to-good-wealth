import { LetterStage } from '../../letter/LetterStage'
import type { StageProps } from './props'

/** From the Ministry, or so it says. */
export const LetterMoment = ({ state, me, act, busy, moment }: StageProps) => state.card && <LetterStage key={moment} card={state.card} state={state} me={me} act={act} busy={busy} />
