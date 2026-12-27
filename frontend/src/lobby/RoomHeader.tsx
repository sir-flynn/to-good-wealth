import { useEffect, useState } from 'react'
import { audio } from '../audio'
import { inviteLink } from '../net/invite'
import { useGame } from '../net/store'
import { HelpButton } from '../ui/help/HelpButton'
import { Logo } from '../ui/Logo'
import styles from './RoomHeader.module.css'
import { copyInvite } from './shareInvite'

const THANKS_MS = 2_500

export function RoomHeader({ code }: { code: string }) {
  const send = useGame((game) => game.send)
  const [copied, setCopied] = useState<boolean | null>(null)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(null), THANKS_MS)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    const done = await copyInvite(code)
    audio.play(done ? 'ui-copy' : 'ui-error')
    setCopied(done)
  }

  return (
    <header className={styles.header}>
      <div className={styles.top}>
        <Logo variant="mark" className={styles.mark} />
        <div>
          <HelpButton className={styles.action} />
          <button type="button" className={styles.action} onClick={() => send({ type: 'leave' })}>Leave</button>
        </div>
      </div>
      <div className={styles.invite}>
        <h1 className={styles.code}>
          <span className={styles.label}>Game code</span> {code}
        </h1>
        <button type="button" className={`button ${styles.copy}`} onClick={copy}>
          <span aria-live="polite">{copied ? 'Link copied' : 'Copy invite link'}</span>
        </button>
      </div>
      {copied === false && (
        <p className={styles.manual}>
          Your browser blocked copying. Select this link instead: <span className={styles.link}>{inviteLink(code)}</span>
        </p>
      )}
    </header>
  )
}
