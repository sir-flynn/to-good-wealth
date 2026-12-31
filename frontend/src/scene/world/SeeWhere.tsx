import { Button } from '../../ui/common/Button'
import { director } from '../camera/director'
import { useAway } from './away'

/** Offers the flight to where a dream really is, and nothing at all while there is no way there. */
export function SeeWhere({ placeId, className, onGo }: { placeId: string; className?: string; onGo?: () => void }) {
  const there = useAway(({ destinations, place }) => !place && destinations.some(({ id }) => id === placeId))
  if (!there) return null
  return (
    <Button className={className} onClick={() => {
      onGo?.()
      director.ask({ kind: 'place', placeId }, 'asked')
    }}>See where it is</Button>
  )
}
