import { WorldDialog } from '../../world/WorldDialog'
import type { SheetProps } from './props'

export const WorldSheet = ({ state, me, onClose }: SheetProps) => <WorldDialog state={state} me={me} onClose={onClose} />
