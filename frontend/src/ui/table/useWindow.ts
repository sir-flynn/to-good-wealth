import { useMemo, useSyncExternalStore } from 'react'
import { type Moment, placesFor } from './places'
import { type Laid, usePlaces } from './usePlaces'

const onResize = (tell: () => void) => { addEventListener('resize', tell); return () => removeEventListener('resize', tell) }

/** As words, so that the same size is the same thing. */
function sizeNow(): string {
  const style = getComputedStyle(document.documentElement)
  const safe = (side: string) => parseFloat(style.getPropertyValue(`--safe-${side}`)) || 0
  return `${innerWidth - safe('left') - safe('right')} ${innerHeight - safe('top') - safe('bottom')}`
}

/** Where everything would stand in the whole window inside its safe edges, for what is opened over it, with or without a table there. */
export function useWindow(moment?: Moment): Laid {
  const laid = usePlaces()
  const size = useSyncExternalStore(onResize, sizeNow, () => `${laid.width} ${laid.height}`)
  const { seats, playing } = moment ?? {}
  return useMemo(() => {
    const [width, height] = size.split(' ').map(Number)
    return { width, height, places: placesFor(width, height, { seats, playing }) }
  }, [size, seats, playing])
}
