import { useContext, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { lookRound } from '../common/BayButton'
import { newsSince } from '../logic/call'
import { CallContext } from './CallContext'
import { MOVE_PANEL } from './movePanel'
import styles from './TurnBar.module.css'
import { useCountdown } from './useCountdown'

/**
 * Along the edge of an open sheet: tells a player that the game has started waiting for them. What it was already waiting for
 * when they opened the sheet is something they know about.
 */
export function TurnBar({ onClose, roof }: { onClose: () => void; /** It stands on a sheet that is only as tall as what is in it. */ roof?: boolean }) {
  const call = useContext(CallContext)
  const [known] = useState(call?.key)
  const news = newsSince(known, call)
  const seconds = useCountdown(news?.deadline ?? 0)

  // Closing hands the focus back to whatever opened the sheet, so the move has to take it after that.
  const go = () => {
    flushSync(onClose)
    lookRound(true) // or the dice would roll while the camera is away in the bay
    document.getElementById(MOVE_PANEL)?.focus({ preventScroll: true })
  }

  return (
    <>
      <p role="status" className={text.hidden}>{news && `${news.words}.`}</p>
      {news && (
        <div className={styles.bar} data-roof={roof}>
          <p className={styles.words}>
            <strong aria-hidden="true">{news.words}</strong>
            {seconds !== null && <span className={styles.time} role="timer">{seconds}s left</span>}
          </p>
          <Button className={styles.go} onClick={go}>{news.action}</Button>
        </div>
      )}
    </>
  )
}
