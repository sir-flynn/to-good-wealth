import { Reputation } from '../../fame/Reputation'
import type { SheetProps } from './props'

export const ReputationSheet = ({ state, me, onClose }: SheetProps) => <Reputation state={state} me={me} onClose={onClose} />
