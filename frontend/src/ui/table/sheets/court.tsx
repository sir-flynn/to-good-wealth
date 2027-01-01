import { Statement } from '../../money/Statement'
import type { SheetProps } from './props'

/** The plate at the court. Until then a part of the balance sheet. */
export const CourtSheet = ({ state, me, onClose }: SheetProps) => <Statement state={state} me={me} onClose={onClose} at="In court" />
