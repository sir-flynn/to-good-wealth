import type { CSSProperties, ReactNode } from 'react'
import { money } from '../../net/money'
import type { GameState } from '../../net/protocol'
import { priceNow } from '../../net/priceNow'
import { HonourMark } from '../honours/HonourMark'
import { sourcesOf } from '../logic/points'
import { scoreOf } from '../logic/standings'
import { plural } from '../logic/words'
import type { PublicPlayer } from '../table/public'
import styles from './PlaceCard.module.css'
import { busyWords, coversWords, dreamOfThem, nameWords, nextWords, placeWords, runsWords, towards } from './them'

interface Props { them: PublicPlayer; state: GameState; me: boolean; /** What can be done from here. */ children?: ReactNode }

/** A place card, opened: where somebody stands, their dream, and what everybody may know of their money. */
export function PlaceCard({ them, state, me, children }: Props) {
  const score = scoreOf(state, them.id)
  const sources = score ? sourcesOf(score) : []
  const [name, runs] = [nameWords(them), runsWords(state, them)]
  const busy = busyWords(them, state, me)
  return (
    <div className={styles.card} style={{ '--own': them.colour } as CSSProperties}>
      <p className={styles.top}>
        <strong>{placeWords(state, them.id)}</strong>
        <HonourMark player={them} size={18} />
        {them.bot && <span>A bot</span>}
        {busy && <span>{busy}</span>}
        {them.famous && <span>{them.famous}</span>}
      </p>
      <div className={styles.halves}>
        <TheirDream them={them} state={state} />
        <div className={styles.facts}>
          <p><span>Cash</span><b>{money(them.cash)}</b></p>
          {them.ring === 'outer' && score?.pays !== undefined && <p><span>{me ? 'What you run pays' : 'What they run pays'}</span><b>{money(score.pays)}</b><span>each payday</span></p>}
          {them.ring === 'inner' && <p className={styles.covers}>{coversWords(them, me)}.</p>}
          <dl>{sources.length > 0 ? sources.map(({ id, name: from, points }) => <div key={id}><dt>{from}</dt><dd>{points}</dd></div>) : <div><dt>No points yet</dt></div>}</dl>
          {(name || runs) && (
            <dl>
              {name && <div><dt>Reputation</dt><dd>{name}</dd></div>}
              {runs && <div><dt>Runs</dt><dd>{runs}</dd></div>}
            </dl>
          )}
        </div>
      </div>
      <div className={styles.foot}>
        {nextWords(state, them, me).map((line) => <p key={line}>{line}</p>)}
        {children}
      </div>
    </div>
  )
}

function TheirDream({ them, state }: { them: PublicPlayer; state: GameState }) {
  const dream = dreamOfThem(state, them)
  if (!dream) return null
  return (
    <div className={styles.dream} data-on="paper">
      <img src={`/dreams/${dream.id}.webp`} alt="" decoding="async" />
      <h2>{dream.name}</h2>
      {them.dreamTurn ? <p>Bought</p> : <p>{money(priceNow(dream))}<br />{them.stamps.length} of {plural(dream.stamps, 'stamp')}</p>}
      <span className={styles.way}><i style={{ width: `${towards(them, dream) * 100}%` }} /></span>
    </div>
  )
}
