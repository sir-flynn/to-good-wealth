import { inviteLink } from '../net/invite'
import { useCopyInvite } from './useCopyInvite'
import styles from './Invite.module.css'

/** The code of the room, and the link to send to somebody. */
export function Invite({ code }: { code: string }) {
  const { copied, copy } = useCopyInvite(code)
  return (
    <div className={styles.invite}>
      <h1 className={styles.code}><span className={styles.label}>Game code</span> {code}</h1>
      <button type="button" className={`button ${styles.copy}`} onClick={copy}>
        <span aria-live="polite">{copied ? 'Copied' : <>Copy<span className={styles.rest}> invite link</span></>}</span>
      </button>
      {copied === false && (
        <p className={styles.manual}>Your browser blocked copying. Select this link instead: <span className={styles.link}>{inviteLink(code)}</span></p>
      )}
    </div>
  )
}
