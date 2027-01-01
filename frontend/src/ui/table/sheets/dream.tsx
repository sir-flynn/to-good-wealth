import { DreamOpened } from '../../dream/DreamOpened'
import type { SheetProps } from './props'

export const DreamSheet = ({ state, me, onClose }: SheetProps) => <DreamOpened state={state} me={me} onClose={onClose} />
