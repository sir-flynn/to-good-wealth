import { LandmarksDialog } from './later'
import type { SheetProps } from './props'

export const LandmarksSheet = ({ state, me, onClose }: SheetProps) => <LandmarksDialog state={state} me={me} onClose={onClose} />
