import type { CSSProperties } from 'react'
import text from '../common/text.module.css'
import type { Finisher } from '../logic/finale'
import { madeWords, momentWords } from '../logic/moments'
import { PointsLine } from '../race/PointsLine'
import styles from './Story.module.css'

/** One player's game: where their points came from, the best of it, and how they are ten years on. */
export function Story({ finisher: { placing, score, epilogue }, mine, colour, told, empire = [], figure }: { finisher: Finisher; mine: boolean; /** Their part in the landmarks and the quarters. */ empire?: string[]; colour?: string; /** What sort of public figure they became, and why. */ figure?: string | null; /** What made the difference stands above it already. */ told?: boolean }) {
  const { by, moments = [] } = placing
  return (
    <div className={styles.story} style={colour ? { '--own': colour } as CSSProperties : undefined}>
      {score.total > 0 && !told && <p className={styles.made}>{madeWords(by, mine)}</p>}
      <PointsLine score={score} settled />
      {moments.length > 0 && (
        <ul className={styles.moments} aria-label="Best moments">
          {moments.map((moment) => <li key={`${moment.kind}-${moment.what}-${moment.round}`}><span>Round {moment.round}</span><span>{momentWords(moment)}</span></li>)}
        </ul>
      )}
      {figure && <p className={styles.empire}>{figure}</p>}
      {empire.map((line) => <p key={line} className={styles.empire}>{line}.</p>)}
      {epilogue && epilogue.lines.length > 0 && (
        <div className={styles.later}>
          <p className={text.quiet}>Ten years on</p>
          {epilogue.lines.map((line) => <p key={line}>{line}</p>)}
        </div>
      )}
    </div>
  )
}
