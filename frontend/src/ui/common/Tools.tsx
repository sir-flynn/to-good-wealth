import { MuteButton } from '../../settings/MuteButton'
import { SettingsButton } from '../../settings/SettingsButton'
import type { OpenPanel } from '../panels'
import { IconButton } from './IconButton'
import styles from './Tools.module.css'

export function Tools({ open }: { open: OpenPanel }) {
  return (
    <div className={styles.tools}>
      <IconButton icon="help" label="How to play" onClick={() => open('help')} />
      <MuteButton />
      <SettingsButton inGame />
    </div>
  )
}
