import { type CSSProperties, useId, useState } from 'react'
import { audio } from '../../audio'
import type { Score } from '../../net/protocol'
import { Icon } from '../common/Icon'
import type { Finisher } from '../logic/finale'
import { madeWords, momentWords } from '../logic/moments'
import { sourcesOf } from '../logic/points'
import { SHADES } from './shades'
import styles from './Story.module.css'

interface Props {
  finisher: Finisher
  mine: boolean
  /** The most points that anybody has, which is as wide as the bars get. */
  most: number
  /** Their part in the landmarks and the quarters. */
  empire?: string[]
  colour?: string
  /** What sort of public figure they became, and why. */
  figure?: string | null
  /** What made the difference stands above it already. */
  told?: boolean
  /** Points and best moments alone, with the rest a press away. */
  short?: boolean
}

/** One player's game: where their points came from, the best of it, and how they are ten years on. */
export function Story({ finisher: { placing, score, epilogue }, mine, most, colour, told, empire = [], figure, short }: Props) {
  const [open, setOpen] = useState(!short)
  const id = useId()
  const { by, moments = [] } = placing
  const made = score.total > 0 && !told && <p className={styles.made}>{madeWords(by, mine)}</p>
  const later = epilogue && epilogue.lines.length > 0
  const more = Boolean(made || figure || empire.length || later)
  return (
    <div className={styles.story} style={colour ? { '--own': colour } as CSSProperties : undefined}>
      {!short && made}
      <Points score={score} most={most} />
      {(moments.length > 0 || (short && more)) && (
        <div className={styles.best}>
          <p className={styles.heading}>
            <b>{moments.length > 0 && 'Best moments'}</b>
            {short && more && (
              <button type="button" className={styles.more} aria-expanded={open} aria-controls={id} onClick={() => { audio.play('ui-click'); setOpen(!open) }}>{open ? 'Less of the story' : 'The whole story'}<Icon name="down" size={14} weight={11} /></button>
            )}
          </p>
          {moments.length > 0 && !open && <p>{moments.map((moment) => `${momentWords(moment)}.`).join(' ')}</p>}
          {moments.length > 0 && open && (
            <ul className={styles.moments} aria-label="Best moments">
              {moments.map((moment) => <li key={`${moment.kind}-${moment.what}-${moment.round}`}><span>Round {moment.round}</span> <span>{momentWords(moment)}</span></li>)}
            </ul>
          )}
        </div>
      )}
      {more && (
        <div id={id} className={styles.rest} hidden={!open}>
          {short && made}
          {figure && <p>{figure}</p>}
          {empire.map((line) => <p key={line}>{line}.</p>)}
          {later && (
            <div className={styles.later}>
              <p>Ten years on</p>
              {epilogue.lines.map((line) => <p key={line}>{line}</p>)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Where the points came from: one bar for the eye, and every part with its figure. A bad name has no part of the bar, as it took some away. */
function Points({ score, most }: { score: Score; most: number }) {
  const sources = sourcesOf(score)
  if (sources.length === 0) return <p className={styles.none}>No points yet.</p>
  return (
    <div>
      <span className={styles.bar} aria-hidden="true">{sources.map(({ id, points }) => points > 0 && <i key={id} style={{ width: `${(points / most) * 100}%`, background: SHADES[id] }} />)}</span>
      <ul className={styles.parts}>
        {sources.map(({ id, name, points }) => <li key={id}><i style={{ background: points > 0 ? SHADES[id] : undefined }} aria-hidden="true" />{name} <b>{points}</b></li>)}
      </ul>
    </div>
  )
}
