import { useSyncExternalStore } from 'react'

export type Layout = 'laptop' | 'portrait' | 'landscape'

const portrait = matchMedia('(orientation: portrait)')
const wide = matchMedia('(min-width: 768px)')
const roomy = matchMedia('(min-width: 960px) and (min-height: 560px)')

function currentLayout(): Layout {
  if (portrait.matches) return 'portrait'
  return roomy.matches ? 'laptop' : 'landscape'
}

function subscribe(onChange: () => void) {
  portrait.addEventListener('change', onChange)
  roomy.addEventListener('change', onChange)
  wide.addEventListener('change', onChange)
  return () => {
    portrait.removeEventListener('change', onChange)
    roomy.removeEventListener('change', onChange)
    wide.removeEventListener('change', onChange)
  }
}

/** Which of the real layouts fits this window. Tablets take whichever fits. */
export const useLayout = () => useSyncExternalStore(subscribe, currentLayout, currentLayout)

/** Whether the lobby's panels leave the scene in view: they do on laptops and upright tablets, and cover it on phones. */
export const useSceneInView = () => useSyncExternalStore(subscribe, () => roomy.matches || (portrait.matches && wide.matches))
