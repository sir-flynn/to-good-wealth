import { MapCreditsButton } from '../scene/world/MapCreditsButton'
import { HAS_WORLD } from '../scene/world/useWay'
import { useSettings } from './store'
import { Switch } from './Switch'
import styles from './Settings.module.css'

/** Whether the real world may be flown to and fetched, and who made its maps. Nothing at all in a build without maps. */
export function WorldChoice({ there = HAS_WORLD }: { there?: boolean }) {
  const { journeys, world, reducedMotion, set } = useSettings()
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
      <MapCreditsButton className={`button ${styles.whose}`} there />
    </fieldset>
  )
}
