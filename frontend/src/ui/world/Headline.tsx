import { type ReactNode, useState } from 'react'
import { audio } from '../../audio'
import styles from './Headline.module.css'

/** Storage throws in some private windows, where the worst that can happen is a mark that comes back. */
function lastRead(paper: string): string | null {
  try { return sessionStorage.getItem(paper) } catch { return null }
}
function noteRead(paper: string, news: string) {
  try { sessionStorage.setItem(paper, news) } catch { /* see lastRead */ }
}

interface Props {
  title: string
  clock: string
  /** It is happening now, and not only on its way. */
  on: boolean
  /** Which paper this is, and what is in it: other news in the same paper is marked until it has been opened. */
  paper: 'world' | 'row'
  news: string
  /** Before the title. */
  sign?: ReactNode
  /** Left out where it is only to be seen, as in the introduction. */
  onOpen?: () => void
}

/** One headline of the newspaper, for as long as it lasts. A press opens the paper. */
export function Headline({ title, clock, on, paper, news, sign, onOpen }: Props) {
  const key = `tgw-paper-${paper}`
  const [read, setRead] = useState(() => lastRead(key))
  const inside = (
    <>
      {read !== news && <i className={styles.mark} role="img" aria-label="New" />}
      {sign}
      <strong className={styles.title}>{title}</strong>
      <span className={`${styles.clock} ${on ? styles.on : ''}`}>{clock}</span>
    </>
  )
  if (!onOpen) return <p className={styles.line} data-on="paper">{inside}</p>
  return (
    <button
      type="button"
      className={styles.line}
      data-on="paper"
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        noteRead(key, news)
        setRead(news)
        onOpen()
      }}
    >
      {inside}
    </button>
  )
}
