import { MuteButton } from '../settings/MuteButton'
import { IconButton } from '../ui/common/IconButton'
import styles from './Reel.module.css'

interface Props {
  paused: boolean
  /** It moves on by itself, so there is something to pause. */
  playing: boolean
  onPause: () => void
  onClose: () => void
}

export function Controls({ paused, playing, onPause, onClose }: Props) {
  return (
    <div className={styles.controls}>
      {playing && <IconButton icon={paused ? 'play' : 'pause'} label={paused ? 'Carry on' : 'Pause'} onClick={onPause} />}
      <MuteButton />
      <IconButton icon="close" label="Close" onClick={onClose} />
    </div>
  )
}
