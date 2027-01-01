import type { CSSProperties, ReactNode } from 'react'
import { audio } from '../../audio'
import { money } from '../../net/money'
import type { GameState } from '../../net/protocol'
import { priceNow } from '../../net/priceNow'
import { Icon } from '../common/Icon'
import { scoreOf } from '../logic/standings'
import { plural } from '../logic/words'
import { HonourMark } from '../honours/HonourMark'
import { CourseBar } from '../race/CourseBar'
import { type PublicPlayer, wayOf } from '../table/public'
import styles from './PlayerRow.module.css'
import { busyWords, coversWords, dreamOfThem, nameWords, nextWords, placeWords, runsWords, sumsWords, toGoWords } from './them'

interface Props { them: PublicPlayer; state: GameState; me: boolean; open: boolean; onToggle: () => void; /** What can be done from here. */ children?: ReactNode }

/** Somebody at the table, in a list of everybody. It opens to what all may know of them. */
export function PlayerRow({ them, state, me, open, onToggle, children }: Props) {
  const score = scoreOf(state, them.id)
  const inside = them.ring === 'inner'
  const busy = busyWords(them, state, me)
  const playing = state.phase !== 'over' && them.id === state.turnId
  return (
    <li className={`${styles.row} ${playing ? (me ? styles.yours : styles.playing) : ''}`} style={{ '--own': them.colour } as CSSProperties}>
      <button type="button" className={styles.head} aria-expanded={open} onClick={() => { audio.play('ui-click'); onToggle() }}>
        <span className={styles.line}>
          <strong className={styles.name}><bdi>{them.name}</bdi>{me ? ', you' : them.bot && <span className={styles.bot}>, bot</span>}</strong>
          <span className={styles.points}>{inside && !score?.total ? 'The Grind' : <><b>{score?.total ?? 0}</b> {score?.total === 1 ? 'point' : 'points'}</>}</span>
        </span>
        <span className={styles.line}>
          <span className={styles.medal}>{inside ? coversWords(them, me) : plural(them.stamps.length, 'stamp')}<HonourMark player={them} size={18} /></span>
          {!inside && <span className={styles.place}>{placeWords(state, them.id).replace(/ of \d+$/, '')}</span>}
        </span>
        {inside && !wayOf(them, me).more && <span className={styles.line}>Passive income {sumsWords(them)} expenses</span>}
        {busy && <span className={styles.busy}>{busy}</span>}
        {score && <CourseBar state={state} player={them} />}
        <span className={styles.arrow}><Icon name={open ? 'up' : 'down'} size={22} weight={9} /></span>
      </button>
      {open && <div className={styles.more}><Facts them={them} state={state} me={me} />{children}</div>}
    </li>
  )
}

function Facts({ them, state, me }: { them: PublicPlayer; state: GameState; me: boolean }) {
  const dream = dreamOfThem(state, them)
  const toGo = dream && toGoWords(them, dream)
  const pays = scoreOf(state, them.id)?.pays
  const facts: [string, string | null | undefined][] = [
    ['Cash', money(them.cash)],
    ['Dream', dream && `${dream.name}${them.dreamTurn ? ', bought' : ''}`],
    ['Its price', dream && !them.dreamTurn ? `${money(priceNow(dream))} and ${plural(dream.stamps, 'stamp')}` : null],
    ['Still to go', toGo],
    [me ? 'What you run pays' : 'What they run pays', them.ring === 'outer' && pays !== undefined ? `${money(pays)} a payday` : null],
    ['Reputation', nameWords(them)],
    ['For now', them.famous],
    ['Runs', runsWords(state, them)],
  ]
  return (
    <>
      <dl className={styles.facts}>{facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {nextWords(state, them, me).map((line) => <p key={line} className={styles.next}>{line}</p>)}
    </>
  )
}
