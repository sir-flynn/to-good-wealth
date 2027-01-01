import type { GameState, Player } from '../../../net/protocol'

export interface SheetProps { state: GameState; me: Player; onClose: () => void }
