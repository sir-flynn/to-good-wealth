import type { CSSProperties } from 'react'
import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { dreamGap, dreamOf } from '../logic/progress'
import { plural } from '../logic/words'
import { DreamWay } from '../money/DreamWay'
import { Opened } from '../table/Opened'
import { usePlaces } from '../table/usePlaces'
import { Mark } from './Mark'
import styles from './Passport.module.css'
import { EmptyFrame, PassportStamp } from './PassportStamp'
import { WhereYouLive } from './WhereYouLive'

interface Props { state: GameState; me: Player; onClose: () => void }

export const Passport = ({ state, me, onClose }: Props) => (
  <Opened title="Passport" closes="Close the passport" look="passport" onClose={onClose}><Pages state={state} me={me} /></Opened>
)

const ABOVE = 182 // the count and what it is for, with the edges of the page
const ROW = 124

/** How many stamps the left page holds beside a right page, and whether they have to be small for it. Elsewhere one page follows the other, and holds them all. */
function pageFor(count: number, high: number): { holds: number; small: boolean } {
  const rows = Math.max(1, Math.floor((high - ABOVE + 12) / ROW))
  return count <= 6 && rows >= 3 ? { holds: 6, small: false } : { holds: rows * 3, small: true }
}

function Pages({ state, me }: Omit<Props, 'onClose'>) {
  const { form, sheet, tabs } = usePlaces().places
  const dream = dreamOf(state, me)
  const count = me.stamps.length
  const bought = hasDream(me)
  const { stamps: missing, cash } = dream && !bought ? dreamGap(me, dream) : { stamps: 0, cash: 0 }
  const { holds, small } = form === 'laptop' ? pageFor(count, sheet[3] - sheet[1] - (tabs === 'top' ? 72 : 0)) : { holds: Infinity, small: true }
  const over = me.stamps.slice(holds)
  const needs = dream && (bought ? `${dream.name} is yours, and took ${plural(dream.stamps, 'stamp')}.`
    : missing > 0 ? `${dream.name} needs ${plural(dream.stamps, 'stamp')}.`
    : `${dream.name} needs ${plural(dream.stamps, 'stamp')}, and you have them.${me.ring === 'outer' && cash > 0 ? ` You still need ${money(cash)} in cash.` : ''}`)
  return (
    <div className={styles.pages} data-form={form} data-stamps={small ? 'small' : undefined}>
      <section className={styles.page} aria-label="Your stamps">
        <div className={styles.head}>
          {count === 0 ? <p className={styles.none}>No stamps yet</p> : (
            <>
              <p className={styles.label}>Your stamps</p>
              <p className={styles.count}>{count}{dream && !bought && <span> {count > dream.stamps ? `and ${dream.stamps} needed` : `of ${dream.stamps}`}</span>}</p>
            </>
          )}
          {needs && <p className={styles.needs}>{needs}</p>}
        </div>
        {count > 0 ? <ul className={styles.stamps} aria-label="Stamps">{me.stamps.slice(0, holds).map((stamp, i) => <PassportStamp key={stamp.name} stamp={stamp} index={i} />)}</ul>
          : <div className={styles.blank}><Mark name="globe" /></div>}
      </section>
      <section className={`${styles.page} ${styles.right}`} aria-label={missing > 0 ? `${missing} to go` : 'What is next'}>
        {over.length > 0 && <ul className={`${styles.stamps} ${styles.over}`} aria-label="More stamps">{over.map((stamp, i) => <PassportStamp key={stamp.name} stamp={stamp} index={holds + i} />)}</ul>}
        {missing > 0 ? (
          <>
            <h2 className={styles.title}>{missing} to go</h2>
            <p>Say yes to dinners, stays and trips to collect more.</p>
            <ul className={styles.empties} aria-hidden="true" data-many={missing > 6 || undefined} style={{ '--rows': Math.ceil(missing / 3) } as CSSProperties}>{Array.from({ length: missing }, (_, i) => <EmptyFrame key={i} index={i} />)}</ul>
          </>
        ) : (
          <>
            <h2 className={styles.title}>None to go</h2>
            {bought || !dream ? <p>You can go on collecting. Every place has one stamp for you.</p>
              : me.ring === 'inner' ? <p>They go with you when you leave The Grind.</p>
              : <DreamWay state={state} me={me} />}
          </>
        )}
        <WhereYouLive state={state} me={me} />
      </section>
    </div>
  )
}
