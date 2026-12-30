import { useEffect } from 'react'
import type { Letters, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { LetterList } from './LetterList'

const RETRY_MS = 3000

/** Every letter a player has been sent. They come from the server when this opens, and again whenever one is added or changes. */
export function LettersPanel({ me, onClose }: { me: Player; onClose: () => void }) {
  const send = useGame((game) => game.send)
  const changes = useGame(({ mine }) => mine?.letters ?? 0)
  const online = useGame(({ status }) => status === 'open')
  const letters = useGame((game) => game.letters)
  const waiting = letters === null
  useEffect(() => {
    if (online) send({ type: 'letters' })
  }, [send, changes, online])
  useEffect(() => { // the first try may have been refused for coming too soon after others
    if (!online || !waiting) return
    const again = setInterval(() => send({ type: 'letters' }), RETRY_MS)
    return () => clearInterval(again)
  }, [send, online, waiting])
  return <Dialog title="Letters from the Ministry" onClose={onClose}><AllLetters letters={letters} me={me} /></Dialog>
}

export function AllLetters({ letters, me }: { letters: Letters | null; me: Player }) {
  if (!letters) return <p className={text.body} role="status">Looking in the drawer.</p>
  if (letters.letters.length === 0) return <p className={text.body}>The Ministry has not written to you yet.</p>
  return (
    <>
      <p className={text.quiet}>Only you can open this list. The newest comes first.</p>
      <LetterList letters={letters.letters} me={me} />
      {Boolean(letters.older) && <p className={text.quiet}>The drawer holds {letters.letters.length}. {letters.older === 1 ? 'One older letter has' : `${letters.older} older letters have`} gone.</p>}
    </>
  )
}
