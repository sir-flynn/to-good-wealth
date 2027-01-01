import type { DreamLife } from '../../net/protocol'
import text from '../common/text.module.css'
import { deedGain, soonWords } from '../logic/dreamLife'
import styles from './Deeds.module.css'

const List = ({ lines }: { lines: { text: string; more: string }[] }) => (
  <ul className={styles.list}>{lines.map(({ text: words, more }, i) => <li key={`${words}-${i}`}>{words}{more && <span className={styles.gain}>{more}</span>}</li>)}</ul>
)

/** The last few things a dream did, newest first. */
export const Done = ({ life }: { life: DreamLife }) => life.did.length > 0
  ? <List lines={life.did.toReversed().map((deed) => ({ text: deed.text, more: deedGain(deed) }))} />
  : <p className={text.quiet}>Nothing yet. Give it a payday or two.</p>

export const ToCome = ({ life }: { life: DreamLife }) => life.soon.length > 0
  ? <List lines={life.soon.map((soon) => ({ text: soon.text, more: soonWords(soon) }))} />
  : <p className={text.quiet}>It has nothing more up its sleeve. It is still yours.</p>
