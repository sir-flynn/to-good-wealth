import { useState } from 'react'
import type { GameState, Letters, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import text from '../common/text.module.css'
import { Log } from '../players/Log'
import { Opened } from '../table/Opened'
import { Page, Pages } from '../table/Pages'
import { LetterList } from './LetterList'
import styles from './LettersPanel.module.css'
import { useLetters, useUnreadLetters } from './useLetters'

const LOG = 'What has happened'
const LETTERS = 'Your letters'

/** The post: what has happened, which everybody may read, and every letter this player has been sent. */
export function LettersPanel({ state, me, onClose }: { state: GameState; me: Player; onClose: () => void }) {
  const changes = useGame(({ mine }) => mine?.letters ?? 0)
  const letters = useLetters()
  const unread = useUnreadLetters()
  const [start] = useState(changes > 0 ? LETTERS : LOG)
  const [page, setPage] = useState(start)
  return (
    <Opened
      title="Your post" look="post" onClose={onClose}
      tabs={{
        label: 'Parts of the post', start, onTurn: setPage,
        list: [{ name: LOG, content: <div className={styles.post}><Pages><Page><div className={styles.log}><Log state={state} /></div></Page></Pages></div> }, { name: LETTERS, note: unread ? `${unread} unread` : undefined, content: <div className={styles.post}><AllLetters letters={letters} state={state} me={me} away={page !== LETTERS} /></div> }],
      }}
    />
  )
}

/** `away` while the other page is open, when nobody reads what lies open here. */
export function AllLetters({ letters, state, me, away }: { letters: Letters | null; state: GameState; me: Player; away?: boolean }) {
  if (!letters) return <Pages><Page><p role="status">Looking in the drawer.</p></Page></Pages>
  if (letters.letters.length === 0) return <Pages><Page><p>The Ministry has not written to you yet.</p></Page></Pages>
  return (
    <LetterList letters={letters.letters} state={state} me={me} away={away}>
      <div><p className={text.quiet}>Only you can open this list. The newest comes first.</p>
      {Boolean(letters.older) && <p className={text.quiet}>The drawer holds {letters.letters.length}. {letters.older === 1 ? 'One older letter has' : `${letters.older} older letters have`} gone.</p>}</div>
    </LetterList>
  )
}
