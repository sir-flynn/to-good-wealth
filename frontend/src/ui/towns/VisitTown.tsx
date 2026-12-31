import type { Player } from '../../net/protocol'
import { useGuide, visitTown } from '../../scene/town/guide'
import { Button } from '../common/Button'

/** Goes to look at a player's town. It is not there while there are no towns, and stays put if the table wants this player first. */
export function VisitTown({ player: { id, name }, mine, onVisit }: { player: Player; mine: boolean; onVisit?: () => void }) {
  const open = useGuide((guide) => guide.open || guide.toCome)
  return open && <Button onClick={() => { if (visitTown(id)) onVisit?.() }}>{mine ? 'Visit your town' : `Visit ${name}'s town`}</Button>
}
