import { WorldDialog } from './later'
import type { SheetProps } from './props'

export const WorldSheet = ({ state, me, onClose }: SheetProps) => <WorldDialog state={state} me={me} onClose={onClose} />
