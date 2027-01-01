import { Passport } from '../../passport/Passport'
import type { SheetProps } from './props'

export const PassportSheet = ({ state, me, onClose }: SheetProps) => <Passport state={state} me={me} onClose={onClose} />
