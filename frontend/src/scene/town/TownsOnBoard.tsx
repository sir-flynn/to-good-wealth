import { useEffect, useState } from 'react'
import { PartBoundary } from '../../PartBoundary'
import { drawsInSoftware } from '../../settings/device'
import { useLayout } from '../../ui/useLayout'
import { useBoard } from '../store'
import { useWanted } from './onDemand'
import { useFetched } from './useFetched'

const fetchTowns = () => import('./Towns').then(({ Towns }) => Towns)

/** The board has just appeared, and the pieces and the dreams are still being made. */
const FIRST_MS = 1000

/**
 * The players' towns, once the board has been drawn. Until then nothing of theirs is asked for. There are none in the reel, whose pictures were
 * composed without them, nor where there is no graphics card. Their shaders are made ready in the lobby, where nothing moves. A window held upright
 * does not show them, so there all of it waits until they are wanted.
 * If they cannot be fetched or drawn, the game goes on without them, and says so to whoever asks for one.
 */
export function TownsOnBoard({ playing }: { playing: boolean }) {
  const mayCome = useBoard((s) => s.picture === 'drawn' && s.shot === null)
  const [due, setDue] = useState(false)
  useEffect(() => {
    if (!mayCome) return
    const timer = setTimeout(() => setDue(true), FIRST_MS)
    return () => clearTimeout(timer)
  }, [mayCome])
  const upright = useLayout() === 'portrait'
  const possible = mayCome && due && !drawsInSoftware()
  const wanted = useWanted(possible, playing, upright)
  const Towns = useFetched(fetchTowns, possible && wanted)
  return possible && wanted && Towns && <PartBoundary><Towns playing={playing} /></PartBoundary>
}
