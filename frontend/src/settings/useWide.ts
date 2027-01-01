import { useSyncExternalStore } from 'react'

const wide = matchMedia('(min-width: 1280px) and (min-height: 560px) and (orientation: landscape)')
const subscribe = (onChange: () => void) => {
  wide.addEventListener('change', onChange)
  return () => wide.removeEventListener('change', onChange)
}
const isWide = () => wide.matches

/** Whether everything on the table has its usual size, as in ui/table/places.ts. */
export const useWide = () => useSyncExternalStore(subscribe, isWide, isWide)
