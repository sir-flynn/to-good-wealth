import { Reputation } from '../../fame/Reputation'
import type { SheetProps } from './props'

/** The plate, opened at what moves a name. */
export const PlateSheet = ({ state, me, onClose }: SheetProps) => <Reputation state={state} me={me} onClose={onClose} />
