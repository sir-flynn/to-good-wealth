import type { GameState, Player } from '../../net/protocol'
import type { OpenPanel } from '../panels'

export interface LayoutProps { state: GameState; me: Player; moving: boolean; open: OpenPanel }
