import { audio } from '../audio'
import { Icon } from '../ui/common/Icon'
import { openReel } from './door'

const fetchAhead = () => { import('./Reel').catch(() => {}) } // pressing it asks again, and says if that fails too

/** The way into the reel, for somebody who has just arrived. */
export function Invitation({ className }: { className: string }) {
  return (
    <button
      type="button"
      className={`button ${className}`}
      onPointerEnter={fetchAhead}
      onFocus={fetchAhead}
      onClick={({ detail }) => {
        if (detail > 1) return // the rest of a double click on whatever stood here before
        audio.play('camera-move')
        openReel()
      }}
    >
      <Icon name="play" size={16} />
      New here? Watch how it works
    </button>
  )
}
