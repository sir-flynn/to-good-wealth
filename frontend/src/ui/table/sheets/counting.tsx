import { Statement } from '../../money/Statement'
import type { SheetProps } from './props'

/** The plate at who counts on you. Until then a part of the balance sheet. */
export const CountingSheet = ({ state, me, onClose }: SheetProps) => <Statement state={state} me={me} onClose={onClose} at="Counting on you" />
