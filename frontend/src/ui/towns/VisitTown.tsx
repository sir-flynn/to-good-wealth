import type { Player } from '../../net/protocol'
import { useGuide, useRefusal, visitTown } from '../../scene/town/guide'
import { Button } from '../common/Button'
import text from '../common/text.module.css'

const WHY = 'visits-refused'

/** Goes to look at a player's town. It is not there while there are no towns. When the table wants this player first, `WhyNoVisits` says so. */
export function VisitTown({ player: { id, name }, mine, onVisit }: { player: Player; mine: boolean; onVisit?: () => void }) {
  const { open, toCome } = useGuide()
  const refused = useRefusal()
  if (!open && !toCome) return null
  return (
    <Button aria-disabled={refused !== null || undefined} aria-describedby={refused === null ? undefined : WHY} onClick={() => { if (visitTown(id)) onVisit?.() }}>
      {mine ? 'Visit your town' : `Visit ${name}'s town`}
    </Button>
  )
}

/** Said once for all the buttons in a list of players. */
export function WhyNoVisits() {
  const { open, toCome } = useGuide()
  const refused = useRefusal()
  return (open || toCome) && refused !== null && <p id={WHY} role="status" className={text.note}>No town can be visited just now. {refused}</p>
}
