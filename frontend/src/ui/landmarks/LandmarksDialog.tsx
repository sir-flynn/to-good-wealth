import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'

/** What the whole table can build together. Nothing opens this until there is something to build. */
export function LandmarksDialog({ state: { landmarks = [] }, onClose }: { state: GameState; me: Player; onClose: () => void }) {
  return (
    <Dialog title="Landmarks" onClose={onClose}>
      {landmarks.length === 0 && <p className={text.body}>There is nothing to build yet.</p>}
    </Dialog>
  )
}
