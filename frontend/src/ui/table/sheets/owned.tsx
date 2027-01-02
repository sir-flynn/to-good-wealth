import { Statement } from '../../money/Statement'
import type { SheetProps } from './props'

/** The book at what you own. */
export const OwnedSheet = ({ state, me, onClose }: SheetProps) => <Statement state={state} me={me} onClose={onClose} at="What you own" />
