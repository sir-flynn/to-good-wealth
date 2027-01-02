import type { Landmark } from '../../net/protocol'
import { partsSoFar } from '../logic/landmarks'
import text from '../common/text.module.css'
import styles from './LandmarkParts.module.css'

/** Its parts side by side, each in the colour and with the name of whoever paid for it, who may have left since. */
export function LandmarkParts({ landmark, myId }: { landmark: Landmark; myId: string }) {
  const { parts, of } = landmark
  return (
    <>
      <p className={text.hidden}>{partsSoFar(landmark)}.</p>
      <ol className={styles.parts}>
        {Array.from({ length: of }, (_, i) => {
          const part = parts[i]
          return (
            <li key={i} className={part ? undefined : styles.free}>
              <i style={part && { background: part.colour }} aria-hidden="true" />
              <span>{part ? (part.playerId === myId ? 'You' : part.name) : 'Free'}</span>
            </li>
          )
        })}
      </ol>
    </>
  )
}
