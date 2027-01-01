import { LettersPanel } from '../../letter/LettersPanel'
import type { SheetProps } from './props'

export const LettersSheet = ({ me, onClose }: SheetProps) => <LettersPanel me={me} onClose={onClose} />
