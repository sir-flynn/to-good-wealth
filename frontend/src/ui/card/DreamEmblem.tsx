import { DreamPicture } from '../../lobby/dreams/DreamPicture'
import type { DreamId } from '../../net/protocol'
import styles from './YesOrNo.module.css'

/** A dream is never drawn flat: its picture takes the place of an emblem, with the brass corner that it gets once it is somebody's. */
export const DreamEmblem = ({ dreamId, won }: { dreamId: DreamId; won?: boolean }) => <span className={styles.picture} data-won={won || undefined}><DreamPicture dreamId={dreamId} /></span>
