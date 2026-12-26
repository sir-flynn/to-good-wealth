import { useLayout } from '../ui/useLayout'
import { MuteButton } from './MuteButton'
import { NowPlaying } from './NowPlaying'
import { SettingsButton } from './SettingsButton'
import styles from './CornerTools.module.css'

/** Sound and settings for the screens outside a game. Phones find the track name inside Settings. */
export function CornerTools() {
  const layout = useLayout()
  return (
    <div className={styles.tools}>
      {layout === 'laptop' && <NowPlaying />}
      <MuteButton />
      <SettingsButton />
    </div>
  )
}
