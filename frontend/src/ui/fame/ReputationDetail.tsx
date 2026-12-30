import styles from './ReputationDetail.module.css'
import { FameProgress, type FameProps } from './FameProgress'
import { ReputationStory } from './ReputationStory'

/** How somebody is thought of now, and the story behind it. */
export const ReputationDetail = (props: FameProps) => (
  <div className={styles.detail}>
    <FameProgress {...props} />
    <ReputationStory fame={props.fame} goodwill={props.me.goodwill} standing={props.me.standing} />
  </div>
)
