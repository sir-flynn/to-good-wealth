import { Button } from '../../ui/common/Button'
import { useAway, visit } from './away'
import { WAY_IN } from './focus'

interface Props { placeId: string; className?: string; /** Beside the results, once the game is over. */ over?: boolean; onGo?: () => void; words?: string; /** Its name as a way in, where two could be on the page. */ way?: string }

/** Offers the flight to where a dream really is, and nothing at all while there is no way there, this player is needed at the table, or it is being made ready already. */
export function SeeWhere({ placeId, className, over, onGo, words = 'See where it is', way = 'where' }: Props) {
  const there = useAway(({ destinations, getting, place, needed }) => !place && !needed && getting?.id !== placeId && destinations.some(({ id }) => id === placeId))
  if (!there) return null
  return (
    <Button className={className} data-over={over || undefined} {...{ [WAY_IN]: way }} onClick={() => {
      onGo?.()
      visit(placeId)
    }}>{words}</Button>
  )
}
