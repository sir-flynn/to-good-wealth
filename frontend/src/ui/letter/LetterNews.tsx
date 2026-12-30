import { useState } from 'react'
import type { TaxNews } from '../../net/protocol'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import text from '../common/text.module.css'
import { gistOf, sumsOf } from '../logic/letters'
import { EnvelopeMark } from './EnvelopeMark'
import { Letter } from './Letter'
import styles from './LetterNews.module.css'

/** A letter that wants nothing today: what matters in it, and a way to open it. */
export function LetterNews({ news, to }: { news: TaxNews; to: string }) {
  const [open, setOpen] = useState(false)
  const { title, body, stamp } = news
  return (
    <div className={styles.news}>
      <EnvelopeMark />
      <div className={styles.words}>
        <p className={text.note}>{title}</p>
        <p className={text.body}>{gistOf(body)}</p>
      </div>
      <Button className={styles.open} aria-haspopup="dialog" aria-label={`Open it: ${title}`} onClick={() => setOpen(true)}>Open it</Button>
      {open && <Dialog title="A letter from the Ministry" onClose={() => setOpen(false)}><Letter to={to} title={title} body={body} stamp={stamp} sums={sumsOf(news)} /></Dialog>}
    </div>
  )
}
