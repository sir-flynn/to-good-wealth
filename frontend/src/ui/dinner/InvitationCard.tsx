import { useEffect } from 'react'
import { audio } from '../../audio'
import type { DinnerInvitation } from '../../net/protocol'
import text from '../common/text.module.css'
import styles from './InvitationCard.module.css'

/** The card itself: thick and cream, with a bevelled gold edge. Neither answer under it looks like the right one. */
export function InvitationCard({ invitation: { title, body } }: { invitation: DinnerInvitation }) {
  useEffect(() => audio.play('honour-letter'), [])
  return (
    <>
      <article className={styles.card} data-wide="" data-on="paper" aria-label={`Invitation: ${title}`}>
        <div className={styles.face}>
          <h2 className={styles.title}>{title}</h2>
          <p>{body}</p>
        </div>
      </article>
      <p className={text.body}>It brings no points. Close this, and it waits for you until you roll on your next turn. <strong>Only you can see this.</strong></p>
    </>
  )
}
