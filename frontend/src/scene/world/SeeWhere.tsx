import { Button } from '../../ui/common/Button'
import { useAway } from './away'
import { setOff } from './setOff'

interface Props { placeId: string; className?: string; /** Beside the results, once the game is over. */ over?: boolean; onGo?: () => void }

/** Offers the flight to where a dream really is, and nothing at all while there is no way there. */
export function SeeWhere({ placeId, className, over, onGo }: Props) {
  const there = useAway(({ destinations, place }) => !place && destinations.some(({ id }) => id === placeId))
  if (!there) return null
  return (
    <Button className={className} data-over={over || undefined} onClick={() => {
      onGo?.()
      void setOff(placeId)
    }}>See where it is</Button>
  )
}
