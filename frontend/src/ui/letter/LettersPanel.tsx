import { useEffect, useState } from 'react'
import type { GameState, Letters, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import text from '../common/text.module.css'
import { useAt } from '../players/at'
import { Log } from '../players/Log'
import { Opened } from '../table/Opened'
import { Page, Pages } from '../table/Pages'
import { LetterList } from './LetterList'
import styles from './LettersPanel.module.css'

const RETRY_MS = 3000
const LOG = 'What has happened'
const LETTERS = 'Your letters'

/** The post: what has happened, which everybody may read, and every letter this player has been sent. Those come from the server when this opens, and again whenever one is added or changes. */
export function LettersPanel({ state, me, onClose }: { state: GameState; me: Player; onClose: () => void }) {
  const send = useGame((game) => game.send)
  const changes = useGame(({ mine }) => mine?.letters ?? 0)
  const online = useGame(({ status }) => status === 'open')
  const letters = useGame((game) => game.letters)
  const waiting = letters === null
  const [asked] = useState(() => useAt.getState().post)
  useEffect(() => useAt.setState({ post: null }), [])
  useEffect(() => {
    if (online) send({ type: 'letters' })
  }, [send, changes, online])
  useEffect(() => { // the first try may have been refused for coming too soon after others
    if (!online || !waiting) return
    const again = setInterval(() => send({ type: 'letters' }), RETRY_MS)
    return () => clearInterval(again)
  }, [send, online, waiting])
  return (
    <Opened
      title="Your post" look="post" onClose={onClose}
      tabs={{
        label: 'Parts of the post', start: (asked ?? (changes > 0 ? 'letters' : 'log')) === 'log' ? LOG : LETTERS,
        list: [{ name: LOG, content: <Pages><Page><div className={styles.log}><Log state={state} /></div></Page></Pages> }, { name: LETTERS, content: <AllLetters letters={letters} me={me} /> }],
      }}
    />
  )
}

export function AllLetters({ letters, me }: { letters: Letters | null; me: Player }) {
  if (!letters) return <Pages><Page><p role="status">Looking in the drawer.</p></Page></Pages>
  if (letters.letters.length === 0) return <Pages><Page><p>The Ministry has not written to you yet.</p></Page></Pages>
  return (
    <LetterList letters={letters.letters} me={me}>
      <div><p className={text.quiet}>Only you can open this list. The newest comes first.</p>
      {Boolean(letters.older) && <p className={text.quiet}>The drawer holds {letters.letters.length}. {letters.older === 1 ? 'One older letter has' : `${letters.older} older letters have`} gone.</p>}</div>
    </LetterList>
  )
}
