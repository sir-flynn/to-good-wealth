import { useEffect, useState } from 'react'
import type { GameState, Letters, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Tabs } from '../common/Tabs'
import text from '../common/text.module.css'
import { useAt } from '../players/at'
import { Log } from '../players/Log'
import { Sheet } from '../players/Sheet'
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
    <Sheet title="Your post" look="post" onClose={onClose}>
      <Tabs
        label="Parts of the post"
        start={(asked ?? (changes > 0 ? 'letters' : 'log')) === 'log' ? LOG : LETTERS}
        tabs={[{ name: LOG, content: <div className={styles.log}><Log state={state} /></div> }, { name: LETTERS, content: <AllLetters letters={letters} me={me} /> }]}
      />
    </Sheet>
  )
}

export function AllLetters({ letters, me }: { letters: Letters | null; me: Player }) {
  if (!letters) return <p className={styles.none} role="status">Looking in the drawer.</p>
  if (letters.letters.length === 0) return <p className={styles.none}>The Ministry has not written to you yet.</p>
  return (
    <LetterList letters={letters.letters} me={me}>
      <div><p className={text.quiet}>Only you can open this list. The newest comes first.</p>
      {Boolean(letters.older) && <p className={text.quiet}>The drawer holds {letters.letters.length}. {letters.older === 1 ? 'One older letter has' : `${letters.older} older letters have`} gone.</p>}</div>
    </LetterList>
  )
}
