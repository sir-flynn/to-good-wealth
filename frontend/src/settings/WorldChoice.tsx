import { lazy, Suspense, useState } from 'react'
import { HAS_WORLD } from '../scene/world/useWay'
import { Button } from '../ui/common/Button'
import { useSettings } from './store'
import { Switch } from './Switch'
import styles from './Settings.module.css'

// the list of maps is long, and nobody waits for it
const MapCredits = lazy(() => import('../scene/world/MapCredits').then((module) => ({ default: module.MapCredits })))

/** Whether the real world may be flown to and fetched, and who made its maps. Nothing at all in a build without maps. */
export function WorldChoice({ there = HAS_WORLD }: { there?: boolean }) {
  const { journeys, world, reducedMotion, set } = useSettings()
  const [reading, setReading] = useState(false)
  if (!there) return null
  return (
    <fieldset className={styles.group}>
      <legend>The real world</legend>
      <Switch
        label={reducedMotion ? 'Show places by themselves' : 'Fly to places by itself'}
        note={reducedMotion ? 'A picture now and then, when something of yours is at a real place.' : 'Now and then, when something of yours is at a real place. It never sets off on your turn.'}
        checked={journeys && world}
        disabled={!world}
        onChange={(on) => set({ journeys: on })}
      />
      <Switch
        label="Fetch maps of the world"
        note={world ? 'Several megabytes, a few at a time.' : 'Nothing is fetched, so there is nowhere to fly to.'}
        checked={world}
        onChange={(on) => set({ world: on })}
      />
      <Button className={styles.whose} onClick={() => setReading(true)}>Who made the maps</Button>
      {reading && <Suspense><MapCredits onClose={() => setReading(false)} /></Suspense>}
    </fieldset>
  )
}
