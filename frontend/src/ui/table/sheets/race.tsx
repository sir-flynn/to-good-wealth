import { RaceDialog } from '../../race/RaceDialog'
import type { SheetProps } from './props'

export const RaceSheet = ({ state, me, onClose }: SheetProps) => <RaceDialog state={state} me={me} onClose={onClose} />
