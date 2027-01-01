import { MuteButton } from '../settings/MuteButton'
import { IconButton } from '../ui/common/IconButton'
import styles from './Reel.module.css'

interface Props {
  paused: boolean
  /** It goes on by itself, so there is something to pause. Otherwise the way on and back is always in view, and not only for a keyboard. */
  playing: boolean
  over: boolean
  onPause: () => void
  onBack: () => void
  onNext: () => void
  onClose: () => void
}

export function Controls({ paused, playing, over, onPause, onBack, onNext, onClose }: Props) {
  return (
    <div className={styles.controls}>
      {!over && (
        <div className={playing ? styles.quiet : styles.pace}>
          <button type="button" className="button" onClick={onBack}>Back</button>
          <button type="button" className="button" onClick={onNext}>Next</button>
        </div>
      )}
      <div className={styles.tools}>
        {playing && !over && <IconButton icon={paused ? 'play' : 'pause'} label={paused ? 'Carry on' : 'Pause'} onClick={onPause} />}
        <MuteButton />
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
    </div>
  )
}
