import { TableDialog } from '../../players/TableDialog'
import type { SheetProps } from './props'

export const TableSheet = ({ state, me, onClose }: SheetProps) => <TableDialog state={state} myId={me.id} onClose={onClose} />
