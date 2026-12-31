import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { GameState } from '../../net/protocol'
import { Button } from '../common/Button'
import { useMoreBelow } from '../common/useMoreBelow'
import { finalePages } from '../logic/finale'
import styles from './Finale.module.css'
import { FinaleContent } from './FinaleContent'
import { usePages } from './usePages'
import screen from './WinScreen.module.css'

interface Props { state: GameState; myId: string; onDone: () => void }

/** The end of the game, a page at a time: the last day, the count, what was kept quiet, and then the podium from the last place to the first. It can be skipped at any point. */
export function Finale({ state, myId, onDone }: Props) {
  // Settled once, since every message from the server is a new state, and new times would start the page's time again.
  const [pages] = useState(() => finalePages(state))
  const [times] = useState(() => pages.map(({ ms }) => ms))
  const { at, last, waits, still, next, back } = usePages(times, onDone)
  const ref = useRef<HTMLElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const more = useMoreBelow(content)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])

  const turn = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') next()
    else if (event.key === 'ArrowLeft' && at > 0) back()
    else if (event.key === 'Escape') onDone()
  }

  const page = pages[at]
  if (!page) return null
  return (
    <section ref={ref} className={`${screen.screen} ${page.kind === 'place' ? screen.wide : ''} ${styles.finale}`} tabIndex={-1} aria-label="How it ended" onKeyDown={turn}>
      <div key={at} ref={content} data-more={more || undefined} className={`${screen.detail} ${styles.page} ${still ? '' : styles.moving}`} aria-live="polite">
        <FinaleContent page={page} state={state} myId={myId} still={still} />
      </div>
      <div className={styles.progress} aria-hidden="true">
        {pages.map(({ ms }, i) => <i key={i} className={i < at || (i === at && waits) ? styles.done : i === at ? styles.now : ''} style={{ flexGrow: ms, animationDuration: `${ms}ms` }} />)}
      </div>
      <div className={screen.buttons}>
        <Button primary cue="ui-confirm" onClick={next}>{last ? 'See the results' : 'Next'}</Button>
        <Button aria-disabled={at === 0 || undefined} onClick={back}>Back</Button>
        {!last && <Button cue="ui-cancel" onClick={onDone}>Skip to the results</Button>}
      </div>
    </section>
  )
}
