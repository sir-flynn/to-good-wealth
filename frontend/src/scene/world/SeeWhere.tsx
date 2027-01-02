import { type Away, stayHere, useAway, visit } from './away'
import { Fly, type FlyState } from './Fly'
import { WAY_IN } from './focus'

interface Props { placeId: string; className?: string; onGo?: () => void; /** Its name as a way in, where two could be on the page. */ way?: string }

const SAYS: Record<Exclude<FlyState, 'shut'>, { does?: string; words: string }> = {
  open: { words: 'See the real place' },
  making: { does: 'Getting it ready', words: 'Press to stay here' },
  ready: { does: 'Ready to fly', words: 'Press to stay here' },
}
const WHY_NOT = { table: 'Not now: the table needs you', 'cut off': 'Not now: no connection' }

/** How the way to a place is just now, or null where there is none, as for somebody who is away already. */
export function wayTo(placeId: string, { destinations, getting, ready, place, needed }: Pick<Away, 'destinations' | 'getting' | 'ready' | 'place' | 'needed'>): FlyState | null {
  if (place || !destinations.some(({ id }) => id === placeId)) return null
  if (needed) return 'shut'
  return getting?.id !== placeId ? 'open' : ready === placeId ? 'ready' : 'making'
}

/** Offers the flight to where a dream really is, and says how far it has got. It stays where it is meanwhile, so that whoever pressed it can take it back. */
export function SeeWhere({ placeId, className, onGo, way = 'where' }: Props) {
  const state = useAway((away) => wayTo(placeId, away))
  const needed = useAway((away) => away.needed)
  if (!state) return null
  const says = state === 'shut' ? { words: WHY_NOT[needed ?? 'table'] } : SAYS[state]
  return (
    <Fly className={className} state={state} {...says} {...{ [WAY_IN]: way }} onClick={() => {
      if (state !== 'open') return stayHere()
      onGo?.()
      visit(placeId)
    }} />
  )
}
