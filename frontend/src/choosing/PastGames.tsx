import { useEffect, useRef, useState } from 'react'
import { audio } from '../audio'
import { Button } from '../ui/common/Button'
import { Opened } from '../ui/table/Opened'
import { besidePicture } from '../ui/table/besidePicture'
import text from '../ui/common/text.module.css'
import { ordinal } from '../ui/logic/moments'
import { capital } from '../ui/logic/relying'
import { plural } from '../ui/logic/words'
import { choosingBetter, deletePastGames, pastGames, type PastGame } from './keptGames'
import styles from './PastGames.module.css'

/** The way to the games kept on this device, for somebody who has any. */
export function PastGamesButton({ className }: { className: string }) {
  const [any] = useState(() => pastGames().length > 0) // it stays until the page goes, or closing the sheet after deleting them would lose the focus
  const [open, setOpen] = useState(false)
  if (!any) return null
  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          audio.play('ui-click')
          setOpen(true)
        }}
      >
        Games on this device
      </button>
      {open && <PastGames onClose={() => setOpen(false)} />}
    </>
  )
}

function PastGames({ onClose }: { onClose: () => void }) {
  const [games, setGames] = useState(pastGames)
  const [refused, setRefused] = useState(false)
  const onDelete = () => {
    const gone = deletePastGames()
    setRefused(!gone)
    if (gone) setGames([])
  }
  return (
    <Opened title="Games on this device" at={besidePicture} onClose={onClose}>
      <PastGamesList games={games} refused={refused} onDelete={onDelete} />
    </Opened>
  )
}

const dateOf = (date: string) => new Date(`${date}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function PastGamesList({ games, refused = false, onDelete }: { games: PastGame[]; /** The browser would not delete them. */ refused?: boolean; onDelete: () => void }) {
  if (games.length === 0) return <Gone />
  return (
    <div className={styles.past}>
      {choosingBetter(games) && <p className={text.note}>You are choosing better.</p>}
      <p className={text.body}>How well you chose is out of 100, apart from how lucky you were.</p>
      <table className={styles.games}>
        <thead><tr><th scope="col">Date</th><th scope="col">Length</th><th scope="col">Place</th><th scope="col">Choices</th><th scope="col">Score</th></tr></thead>
        <tbody>
          {games.map(({ id, date, length, place, judged, score }) => (
            <tr key={id}>
              <td>{dateOf(date)}</td>
              <td>{length && capital(length)}</td>
              <td>{place && capital(ordinal(place))}</td>
              <td>{judged}</td>
              <td>{score === undefined ? <span className={text.quiet}>Too few</span> : <span className={text.figure}>{score}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Deleting count={games.length} onDelete={onDelete} />
      <div role="status">{refused && <p className={text.body}>Your browser would not delete {games.length === 1 ? 'it' : 'them'}. Clearing this site’s data in its settings will.</p>}</div>
      <p className={text.quiet}>They are kept on this device only, with no names. After 50, the oldest goes.</p>
    </div>
  )
}

/** Holds the focus, which was on the button that has gone, and so is read out. */
function Gone() {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return <p ref={ref} tabIndex={-1} className={styles.gone}>No past games are kept on this device.</p>
}

/** It asks first, as nothing can bring them back. */
function Deleting({ count, onDelete }: { count: number; onDelete: () => void }) {
  const [asking, setAsking] = useState(false)
  const no = useRef<HTMLButtonElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const asked = useRef(false)
  useEffect(() => {
    if (asking) no.current?.focus()
    else if (asked.current) first.current?.focus()
    asked.current = asking
  }, [asking])

  if (!asking) return <Button ref={first} onClick={() => setAsking(true)}>{count === 1 ? 'Delete it' : 'Delete them all'}</Button>
  return (
    <div className={styles.asked} role="group" aria-label="Delete past games">
      <p><strong>Delete {plural(count, 'game')} from this device?</strong> Nothing can bring {count === 1 ? 'it' : 'them'} back.</p>
      <Button cue="ui-confirm" onClick={() => { setAsking(false); onDelete() }}>Delete</Button>
      <Button ref={no} cue="ui-cancel" onClick={() => setAsking(false)}>Keep {count === 1 ? 'it' : 'them'}</Button>
    </div>
  )
}
