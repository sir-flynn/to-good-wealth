import { useSettings } from './store'

/** Tells the styles of the page whether anything may move. The system's wish is only what the setting begins with, so nothing else asks the system. */
export function tellStyles() {
  const tell = ({ reducedMotion }: { reducedMotion: boolean }) => { document.documentElement.toggleAttribute('data-calm', reducedMotion) }
  tell(useSettings.getState())
  return useSettings.subscribe(tell)
}
