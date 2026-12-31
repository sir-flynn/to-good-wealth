import { Button } from '../../ui/common/Button'
import { useAway, visit } from './away'

/** Offers the flight to where a dream really is, and nothing at all while there is no way there the table waits on this player, or it is being made ready already. */
export function SeeWhere({ placeId, className, onGo }: { placeId: string; className?: string; onGo?: () => void }) {
  const there = useAway(({ destinations, getting, place, needed }) => !place && !needed && getting?.id !== placeId && destinations.some(({ id }) => id === placeId))
  if (!there) return null
  return (
    <Button className={className} onClick={() => {
      onGo?.()
      visit(placeId)
    }}>See where it is</Button>
  )
}
