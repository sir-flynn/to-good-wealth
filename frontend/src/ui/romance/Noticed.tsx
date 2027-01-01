import type { Partner } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import styles from './Noticed.module.css'

const READING =
  'Everybody is careful with money or not, discreet or not, and fond of company or not. Most of what you notice is typical of them, but anybody can have an odd day, so it pays to see somebody a few times. Being good with money helps your monthly costs in The Grind. Being discreet matters most once you are well known.'

/** What has been noticed about somebody, in the order it was, so that each keeps its number. */
export function Noticed({ partner: { clues }, watching }: { partner: Partner; /** Whoever has met them, when it is not this player. */ watching?: string }) {
  return (
    <>
      <p className={text.quiet}>{watching ? `What ${watching} has noticed` : <>What you have noticed<Explain about="reading people">{READING}</Explain></>}</p>
      <ol className={styles.clues}>
        {clues.map((clue, i) => <li key={i} className={text.body}>{clue}{clues.length > 1 && i === clues.length - 1 && <span className={text.note}> New</span>}</li>)}
      </ol>
    </>
  )
}
