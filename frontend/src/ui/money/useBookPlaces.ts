import { useMemo, useSyncExternalStore } from 'react'
import { useOnTable } from '../table/onTable'
import { placesFor } from '../table/places'
import { type Laid, usePlaces } from '../table/usePlaces'

const subscribe = (onChange: () => void) => {
  addEventListener('resize', onChange)
  return () => removeEventListener('resize', onChange)
}
const sizeNow = () => `${innerWidth}x${innerHeight}`

/** Where an opened thing lies. In the old frame nobody has laid a table to say so, and then it goes by the window. */
export function useBookPlaces(): Laid {
  const onTable = useOnTable()
  const laid = usePlaces()
  const size = useSyncExternalStore(subscribe, sizeNow, () => null)
  return useMemo(() => {
    if (onTable || !size) return laid
    const [width, height] = size.split('x').map(Number)
    return { width, height, places: placesFor(width, height) }
  }, [onTable, laid, size])
}
