import { useEffect, useRef } from 'react'
import type { Fame, GameState, Player } from '../../net/protocol'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { CourtRecord } from '../court/CourtRecord'
import { inCourt } from '../court/inCourt'
import { HonourRule } from '../honours/HonourRule'
import { nextPoints } from '../logic/race'
import { plural } from '../logic/words'
import { Page, Pages, Part } from '../table/Pages'
import { Opened } from '../table/Opened'
import { CountingOnYou } from '../relying/CountingOnYou'
import styles from './Reputation.module.css'
import { ReputationStory } from './ReputationStory'

interface Props { state: GameState; me: Player; onClose: () => void; at?: 'counting' | 'court' }

const COUNTING = 'who-counts-on-you'

/** The plate, opened: what people think of this player and what moves it, who counts on them, and their cases. */
export function Reputation({ state, me, onClose, at }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  // whoever asked for it has it in view, where it is not beside the rest
  useEffect(() => { if (at === 'counting') ref.current?.querySelector(`#${COUNTING}`)?.scrollIntoView({ block: 'start' }) }, [at])
  const relying = Boolean(me.relying?.length)
  const name = (
    <div ref={ref} className={styles.whole}>
      <Pages>
        {me.fame && <Page><HowKnown state={state} me={me} fame={me.fame} /></Page>}
        <Page>
          {relying && <Part title="Who counts on you" id={COUNTING}><CountingOnYou state={state} me={me} /></Part>}
          {me.fame && <HonourRule state={state} me={me} />}
          {!me.fame && !relying && <p>Nobody has heard of you yet.</p>}
        </Page>
      </Pages>
    </div>
  )
  const court = inCourt(state, me) ? [{ name: 'In court', content: <Pages><Page><div className={styles.court}><CourtRecord state={state} me={me} /></div></Page></Pages> }] : []
  const known = { name: me.fame ? 'Reputation' : 'Who counts on you', content: name }
  const tabs = me.fame || relying || court.length === 0 ? [known, ...court] : court
  return <Opened title={me.fame ? 'Your reputation' : tabs[0].name} look="plate" onClose={onClose} tabs={{ label: 'Parts of the plate', list: tabs, start: at === 'court' && court.length > 0 ? 'In court' : undefined }} />
}

function HowKnown({ state, me, fame }: { state: GameState; me: Player; fame: Fame }) {
  const next = nextPoints(state, me).find(({ id }) => id === 'reputation')
  return (
    <>
      <div>
        <p className={text.quiet}>Reputation</p>
        <p className={styles.figure}><b>{fame.reputation}</b> of 100</p>
        <ProgressBar value={fame.reputation / 100} label="Reputation" />
        {next && <p className={styles.next}>{plural(next.points, 'point')}. {next.words}</p>}
      </div>
      <ReputationStory fame={fame} goodwill={me.goodwill} standing={me.standing} />
    </>
  )
}
