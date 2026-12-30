import text from '../common/text.module.css'
import styles from './ForReal.module.css'
import { WHO_TO_ASK } from './words'

/** The one part of the help that is not about the game. */
export function ForReal() {
  return (
    <div className={styles.page}>
      <p className={text.body}>Sleeping in a car happens to people with jobs. If it is happening to you, or might, ask now. In England, somebody with only a car to sleep in counts as homeless. The council must help if you are homeless, or will be within eight weeks, though how much depends on your circumstances.</p>
      <ul>
        {WHO_TO_ASK.map(({ where, who, phone, site }) => (
          <li key={where}>
            <strong>{where}:</strong> {who}{phone && <>, <a href={`tel:${phone.replaceAll(' ', '')}`}>{phone}</a></>}{site && <>, <a href={`https://www.${site}`} target="_blank" rel="noreferrer">{site}</a></>}
          </li>
        ))}
        <li>You can register with a doctor using the surgery's own address.</li>
      </ul>
    </div>
  )
}
