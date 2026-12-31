import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import { scoreOf } from '../logic/standings'
import { HonourRule } from '../honours/HonourRule'
import { PointsLine } from '../race/PointsLine'
import { ReputationDetail } from './ReputationDetail'

interface Props { state: GameState; me: Player; onClose: () => void }

export function Reputation({ state, me, onClose }: Props) {
  const score = scoreOf(state, me.id)
  if (!me.fame) return null
  return (
    <Dialog title="Your reputation" onClose={onClose}>
      <ReputationDetail state={state} me={me} fame={me.fame} onShowDream={onClose} />
      <HonourRule state={state} me={me} />
      {score && <Section title="Your points so far"><PointsLine score={score} /></Section>}
    </Dialog>
  )
}
