import { Statement } from '../../money/Statement'
import type { SheetProps } from './props'

/** The picture, opened. Until it has a home of its own it is a part of the balance sheet. */
export const DreamSheet = ({ state, me, onClose }: SheetProps) => <Statement state={state} me={me} onClose={onClose} at="Your dream" />
