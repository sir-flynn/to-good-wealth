import { RowDialog } from '../../rows/RowDialog'
import type { SheetProps } from './props'

export const RowSheet = ({ state, onClose }: SheetProps) => <RowDialog state={state} onClose={onClose} />
