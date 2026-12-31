import { useSyncExternalStore } from 'react'

/** The screens on which CardStage.module.css leaves the story of a card out, and that of shares to buy. */
const SHORT = '(max-height: 500px), (orientation: portrait) and (max-height: 700px)'
const LOW = '(max-height: 800px), (orientation: portrait) and (max-width: 767px)'

const subscribe = (onChange: () => void) => {
  const queries = [SHORT, LOW].map((query) => matchMedia(query))
  for (const query of queries) query.addEventListener('change', onChange)
  return () => { for (const query of queries) query.removeEventListener('change', onChange) }
}

/** Whether this screen has too little height for the story, so that there has to be a way to it. */
export function useLeftOut(shares: boolean) {
  const now = () => matchMedia(shares ? LOW : SHORT).matches
  return useSyncExternalStore(subscribe, now, now)
}
