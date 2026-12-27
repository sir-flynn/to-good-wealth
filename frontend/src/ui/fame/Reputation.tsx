import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { closingNews } from '../logic/fame'
import { ReputationDetail } from './ReputationDetail'
import { ScoreList } from './ScoreList'

interface Props { state: GameState; me: Player; onClose: () => void }

export function Reputation({ state, me, onClose }: Props) {
  if (!me.fame) return null
  return (
    <Dialog title="Your reputation" onClose={onClose}>
      <ReputationDetail state={state} me={me} fame={me.fame} onShowDream={onClose} />
      <Section title="Points so far"><p className={text.quiet}>{closingNews(state)}</p><ScoreList state={state} /></Section>
    </Dialog>
  )
}
