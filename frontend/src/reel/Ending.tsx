import { useEffect, useRef, useState } from 'react'
import { invitedRoom } from '../net/invite'
import { knownSessions } from '../net/session'
import { useCover } from '../scene/useCover'
import { Button } from '../ui/common/Button'
import text from '../ui/common/text.module.css'
import { HelpButton } from '../ui/help/HelpButton'
import win from '../ui/over/WinScreen.module.css'
import { wayOut } from './address'
import { closeReel, seatNotYetSought } from './door'
import styles from './Reel.module.css'

/** Stands where the win screen would. */
export function Ending({ onAgain }: { onAgain: () => void }) {
  const [out] = useState(() => wayOut(invitedRoom(), seatNotYetSought() && knownSessions().length > 0))
  const panel = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useCover(panel)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  return (
    <section ref={panel} className={win.screen}>
      <div className={win.detail}>
        <h1 ref={title} tabIndex={-1}>Now try it with your own bad decisions.</h1>
        <p className={text.body}>Free, with no account. Two to six players, or just you and some bots. Works on a phone.</p>
      </div>
      <div className={win.buttons}>
        <Button primary className={styles.out} cue="ui-confirm" onClick={() => closeReel(true)}>{out}</Button>
        <Button onClick={onAgain}>Watch again</Button>
        <HelpButton className="button" />
      </div>
    </section>
  )
}
