import { LandmarksDialog } from '../../landmarks/LandmarksDialog'
import type { SheetProps } from './props'

export const LandmarksSheet = ({ state, me, onClose }: SheetProps) => <LandmarksDialog state={state} me={me} onClose={onClose} />
