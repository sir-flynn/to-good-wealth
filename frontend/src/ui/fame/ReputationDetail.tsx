import text from '../common/text.module.css'
import { FactList } from '../common/FactList'
import { signed } from '../logic/fame'
import { FameProgress, type FameProps } from './FameProgress'
import styles from './ReputationDetail.module.css'

/** What sort of public figure somebody is, what moves their reputation, and how they have done so far. */
export function ReputationDetail(props: FameProps) {
  const { about, why, past } = props.fame
  return (
    <div className={styles.detail}>
      <FameProgress {...props} />
      <p className={text.body}>{why}</p>
      <p className={text.body}>{about}</p>
      <p className={text.quiet}>
        Mistakes cost more after other mistakes. The same sort of answer three times running looks like an act. Having given something back
        softens a bad day, and so does a steady partner. Anything you hide may come out later, and costs more when it does.
      </p>
      {past.length > 0 && <FactList facts={[...past].reverse().map(({ title, change, lesson }) => ({ label: title, value: signed(change), explain: lesson }))} />}
    </div>
  )
}
